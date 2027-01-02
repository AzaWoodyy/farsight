import { resolve } from "node:path";
import { SITE } from "../src/app/brand/site";
import { type BingSection, fetchBingSection } from "./seo/bing";
import { runTechnicalChecks, type TechnicalChecks } from "./seo/checks";
import { dateWindows, fetchGscSection, type GscSection } from "./seo/gsc";
import {
  checkReportDir,
  defaultSeoDir,
  defaultSeoEnvFiles,
  type FetchLike,
  loadEnv,
  optionValue,
  pickReportFiles,
  writePrivateReport,
} from "./seo/io";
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

export type SeoReportDeps = {
  now?: Date;
  fetchImpl?: FetchLike;
  envFiles?: readonly string[];
  baseEnv?: Partial<NodeJS.ProcessEnv>;
  stdout?: (line: string) => void;
  stderr?: (line: string) => void;
};

export async function runSeoReport(args: readonly string[], deps: SeoReportDeps = {}): Promise<number> {
  const stdout = deps.stdout ?? console.log;
  const stderr = deps.stderr ?? console.error;
  const fetchImpl = deps.fetchImpl ?? fetch;
  const days = Number(optionValue(args, "days") ?? 28);
  const lagDays = Number(optionValue(args, "lag") ?? 3);
  const checksOnly = args.includes("--checks-only");
  const noChecks = args.includes("--no-checks");

  if (!Number.isInteger(days) || days <= 0) {
    stderr("--days must be a positive integer");

    return 1;
  }

  if (!Number.isInteger(lagDays) || lagDays < 0) {
    stderr("--lag must be a non-negative integer");

    return 1;
  }

  const now = deps.now ?? new Date();
  const generatedAt = now.toISOString();
  const day = generatedAt.slice(0, 10);
  const outDir = resolve(optionValue(args, "out") ?? defaultSeoDir());
  const files = pickReportFiles(outDir, "report", day);

  try {
    checkReportDir(outDir, [files.json, files.md]);
  } catch (err) {
    stderr(err instanceof Error ? err.message : String(err));

    return 1;
  }

  const env = loadEnv(SEO_ENV_KEYS, deps.envFiles ?? defaultSeoEnvFiles(), deps.baseEnv ?? process.env);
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
        fetchImpl,
      ),
      fetchBingSection(siteUrl, readEnv("BING_WEBMASTER_API_KEY"), windows, fetchImpl),
    ]);
  }

  const checks: TechnicalChecks | { status: "skipped"; reason: string } = noChecks
    ? { status: "skipped", reason: "--no-checks requested" }
    : await runTechnicalChecks(siteUrl, fetchImpl);

  const payload: SeoReportPayload = { generatedAt, siteUrl, windows, gsc, bing, checks };
  const markdown = formatSeoReportMarkdown(payload);
  const written = writePrivateReport(outDir, files, JSON.stringify(payload, null, 2), markdown);

  const checksSummary =
    "status" in checks
      ? { status: "skipped" }
      : {
          status: checks.allOk ? "ok" : "fail",
          robots: checks.robots.status,
          sitemap: checks.sitemap.status,
          sitemapUrls: checks.sitemap.urlCount,
          foreignUrls: checks.sitemap.foreignUrls,
          llms: checks.llms.status,
          urlsOk: checks.urls.filter((u) => u.ok).length,
          urlsTotal: checks.urls.length,
        };

  const summary = {
    generatedAt,
    siteUrl,
    windows: { current: windows.current, previous: windows.previous },
    gsc:
      gsc.status === "ok"
        ? {
            status: "ok",
            overallPages: gsc.breakdowns.overall.page.length,
            overallQueries: gsc.breakdowns.overall.query.length,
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
    checks: checksSummary,
    report: written.mdPath,
  };

  stdout(JSON.stringify(summary, null, 2));

  if (gsc.status === "skipped" && !checksOnly) stderr(`hint (gsc): ${gsc.hint}`);

  const checksFailed = !("status" in checks) && !checks.allOk;

  if (gsc.status === "error" || bing.status === "error" || checksFailed) return 1;

  return 0;
}

if (import.meta.main) {
  const code = await runSeoReport(process.argv.slice(2));

  if (code !== 0) process.exit(code);
}
