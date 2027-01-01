import { resolve } from "node:path";
import { SITE } from "../src/app/brand/site";
import { type BingSection, fetchBingSection } from "./seo/bing";
import { runTechnicalChecks, type TechnicalChecks } from "./seo/checks";
import { dateWindows, fetchGscSection, type GscSection } from "./seo/gsc";
import { checkReportDir, defaultSeoDir, defaultSeoEnvFiles, loadEnv, optionValue, pickReportFiles, writePrivateReport } from "./seo/io";
import { formatSeoReportMarkdown, type SeoReportPayload } from "./seo/report-markdown";

const SEO_ENV_KEYS = [
  "SITE_URL",
  "GSC_SITE_URL",
  "GSC_ACCESS_TOKEN",
  "GSC_CLIENT_ID",
  "GSC_CLIENT_SECRET",
  "GSC_REFRESH_TOKEN",
  "BING_WEBMASTER_API_KEY",
] as const;

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const days = Number(optionValue(args, "days") ?? 28);
  const lagDays = Number(optionValue(args, "lag") ?? 3);
  const checksOnly = args.includes("--checks-only");
  const noChecks = args.includes("--no-checks");

  if (!Number.isInteger(days) || days <= 0) {
    console.error("--days must be a positive integer");
    process.exit(1);
  }

  if (!Number.isInteger(lagDays) || lagDays < 0) {
    console.error("--lag must be a non-negative integer");
    process.exit(1);
  }

  const now = new Date();
  const generatedAt = now.toISOString();
  const day = generatedAt.slice(0, 10);
  const outDir = resolve(optionValue(args, "out") ?? defaultSeoDir());
  const files = pickReportFiles(outDir, "report", day);

  try {
    checkReportDir(outDir, [files.json, files.md]);
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  }

  const env = loadEnv(SEO_ENV_KEYS, defaultSeoEnvFiles());
  const readEnv = (key: (typeof SEO_ENV_KEYS)[number]) => env.get(key) ?? "";
  const siteUrl = (optionValue(args, "site") ?? (readEnv("SITE_URL") || SITE.url)).replace(/\/+$/, "");
  const windows = dateWindows(now, days, lagDays);

  let gsc: GscSection;
  let bing: BingSection;

  if (checksOnly) {
    gsc = { status: "skipped", reason: "--checks-only requested", hint: "Omit --checks-only to query Google Search Console." };
    bing = { status: "skipped", reason: "--checks-only requested", hint: "Omit --checks-only to query Bing Webmaster Tools." };
  } else {
    [gsc, bing] = await Promise.all([
      fetchGscSection(
        {
          siteUrl: readEnv("GSC_SITE_URL"),
          accessToken: readEnv("GSC_ACCESS_TOKEN"),
          clientId: readEnv("GSC_CLIENT_ID"),
          clientSecret: readEnv("GSC_CLIENT_SECRET"),
          refreshToken: readEnv("GSC_REFRESH_TOKEN"),
        },
        windows,
      ),
      fetchBingSection(siteUrl, readEnv("BING_WEBMASTER_API_KEY"), windows),
    ]);
  }

  const checks: TechnicalChecks | { status: "skipped"; reason: string } = noChecks
    ? { status: "skipped", reason: "--no-checks requested" }
    : await runTechnicalChecks(siteUrl);

  const payload: SeoReportPayload = { generatedAt, siteUrl, windows, gsc, bing, checks };
  const markdown = formatSeoReportMarkdown(payload);
  const written = writePrivateReport(outDir, files, JSON.stringify(payload, null, 2), markdown);

  const summary = {
    generatedAt,
    siteUrl,
    windows: { current: windows.current, previous: windows.previous },
    gsc:
      gsc.status === "ok"
        ? {
            status: "ok",
            overallPages: gsc.breakdowns.overall.page.length,
            generativeAiEmpty: gsc.generativeAi.empty,
            generativeAiPages: gsc.breakdowns.generativeAi.page.length,
          }
        : gsc.status === "skipped"
          ? { status: "skipped", reason: gsc.reason }
          : { status: "error", error: gsc.error },
    bing:
      bing.status === "ok"
        ? { status: "ok", pages: bing.pages.items.length, queries: bing.queries.items.length }
        : bing.status === "skipped"
          ? { status: "skipped", reason: bing.reason }
          : { status: "error", error: bing.error },
    checks:
      "status" in checks
        ? { status: "skipped" }
        : {
            status: checks.allOk ? "ok" : "warn",
            robots: checks.robots.status,
            sitemap: checks.sitemap.status,
            sitemapUrls: checks.sitemap.urlCount,
            llms: checks.llms.status,
            urlsOk: checks.urls.filter((u) => u.ok).length,
            urlsTotal: checks.urls.length,
          },
    report: written.mdPath,
  };

  console.log(JSON.stringify(summary, null, 2));

  if (gsc.status === "skipped" && !checksOnly) console.error(`hint (gsc): ${gsc.hint}`);

  if (gsc.status === "error" || bing.status === "error") process.exit(1);
}

if (import.meta.main) await main();
