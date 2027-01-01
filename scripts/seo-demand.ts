import { resolve } from "node:path";
import {
  aggregateDemand,
  DEMAND_DIMENSIONS,
  formatDemandMarkdown,
  RootObservationSchema,
  UnderstandObservationSchema,
} from "./seo/demand";
import { checkReportDir, defaultSeoDir, optionValue, pickReportFiles, writePrivateReport } from "./seo/io";
import { fetchLangfusePages, loadLangfuseCredentials } from "./seo/langfuse";

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const days = Number(optionValue(args, "days") ?? 30);
  const minCount = Number(optionValue(args, "min") ?? 2);
  const environment = optionValue(args, "env") ?? "production";

  if (!Number.isInteger(days) || days <= 0) {
    console.error("--days must be a positive integer");
    process.exit(1);
  }

  if (!Number.isInteger(minCount) || minCount <= 0) {
    console.error("--min must be a positive integer");
    process.exit(1);
  }

  const now = new Date();
  const generatedAt = now.toISOString();
  const day = generatedAt.slice(0, 10);
  const outDir = resolve(optionValue(args, "out") ?? defaultSeoDir());
  const files = pickReportFiles(outDir, "demand", day);

  try {
    checkReportDir(outDir, [files.json, files.md]);
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  }

  const credentials = loadLangfuseCredentials();

  if (!credentials) {
    console.error(
      "LANGFUSE_PUBLIC_KEY, LANGFUSE_SECRET_KEY, and LANGFUSE_BASE_URL are required (.env, .env.local, ~/.farsight/langfuse.env, or ~/.farsight/seo.env).",
    );
    process.exit(1);
  }

  const since = new Date(now.getTime() - days * 86_400_000).toISOString();

  const [roots, understands] = await Promise.all([
    fetchLangfusePages(
      credentials,
      "/api/public/v2/observations",
      [
        ["name", "answer-question"],
        ["environment", environment],
        ["fromStartTime", since],
        ["fields", "core,basic,io,metadata"],
        ["expandMetadata", "question"],
        ["limit", "1000"],
      ],
      RootObservationSchema,
    ),
    fetchLangfusePages(
      credentials,
      "/api/public/v2/observations",
      [
        ["name", "understand-question"],
        ["environment", environment],
        ["fromStartTime", since],
        ["fields", "core,basic,io"],
        ["limit", "1000"],
      ],
      UnderstandObservationSchema,
    ),
  ]);

  const report = aggregateDemand(roots, understands, { generatedAt, environment, since, days, minCount });
  const markdown = formatDemandMarkdown(report);
  const written = writePrivateReport(outDir, files, JSON.stringify(report, null, 2), markdown);

  const bucketsKept = Object.fromEntries(DEMAND_DIMENSIONS.map((d) => [d, report.dimensions[d].buckets.length]));

  console.log(
    JSON.stringify(
      {
        generatedAt,
        environment,
        since,
        minCount,
        totals: report.totals,
        bucketsKept,
        report: written.mdPath,
      },
      null,
      2,
    ),
  );
}

if (import.meta.main) await main();
