import type { BingDatasetSummary, BingSection } from "./bing";
import type { TechnicalChecks } from "./checks";
import type { ComparisonWindows, GscDailyRow, GscDimensionRow, GscPeriodComparison, GscSection } from "./gsc";

export type SeoReportPayload = {
  generatedAt: string;
  siteUrl: string;
  windows: ComparisonWindows;
  gsc: GscSection;
  bing: BingSection;
  checks: TechnicalChecks | { status: "skipped"; reason: string };
};

const cell = (value: string) => value.replaceAll("|", "\\|").replaceAll("\n", " ");

function fmtInt(n: number): string {
  return Math.round(n).toLocaleString("en-US");
}

function fmtCtr(ctr: number): string {
  return `${(ctr * 100).toFixed(2)}%`;
}

function fmtPos(position: number | null): string {
  return position === null ? "-" : position.toFixed(1);
}

function fmtSignedInt(n: number): string {
  const rounded = Math.round(n);

  return `${rounded > 0 ? "+" : ""}${rounded.toLocaleString("en-US")}`;
}

function fmtSignedPct(value: number | null): string {
  if (value === null) return "-";

  return `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
}

function fmtPp(pp: number): string {
  return `${pp > 0 ? "+" : ""}${pp.toFixed(2)} pp`;
}

function fmtShare(pct: number | null): string {
  return pct === null ? "-" : `${pct.toFixed(1)}%`;
}

function metricsRow(label: string, comp: GscPeriodComparison): string {
  const posDelta = comp.delta.position === null ? "-" : `${comp.delta.position > 0 ? "+" : ""}${comp.delta.position.toFixed(1)}`;

  return `| ${label} | ${fmtInt(comp.current.clicks)} (${fmtSignedInt(comp.delta.clicks)}, ${fmtSignedPct(comp.delta.clicksPct)}) | ${fmtInt(comp.current.impressions)} (${fmtSignedInt(comp.delta.impressions)}, ${fmtSignedPct(comp.delta.impressionsPct)}) | ${fmtCtr(comp.current.ctr)} (${fmtPp(comp.delta.ctrPp)}) | ${fmtPos(comp.current.position)} (${posDelta}) |`;
}

function dimensionTable(title: string, rows: readonly GscDimensionRow[], limit: number, includePosition: boolean): string[] {
  if (rows.length === 0) return [];
  const shown = rows.slice(0, limit);

  const header = includePosition
    ? "| Key | Clicks (delta) | Impressions (delta) | CTR | Position |"
    : "| Key | Clicks (delta) | Impressions (delta) | CTR |";

  const sep = includePosition ? "|---|---|---|---|---|" : "|---|---|---|---|";

  const lines = shown.map((row) => {
    const base = `| ${cell(row.key)} | ${fmtInt(row.current.clicks)} (${fmtSignedInt(row.delta.clicks)}) | ${fmtInt(row.current.impressions)} (${fmtSignedInt(row.delta.impressions)}) | ${fmtCtr(row.current.ctr)} |`;

    return includePosition ? `${base} ${fmtPos(row.current.position)} |` : base;
  });

  return [`### ${title}`, "", header, sep, ...lines, ""];
}

function dailyTable(title: string, rows: readonly GscDailyRow[], limit: number, includePosition: boolean): string[] {
  if (rows.length === 0) return [];
  const shown = rows.slice(-limit);

  const header = includePosition
    ? "| Date | Clicks | Impressions | CTR | Position |"
    : "| Date | Clicks | Impressions | CTR |";

  const sep = includePosition ? "|---|---|---|---|---|" : "|---|---|---|---|";

  const lines = shown.map((row) => {
    const base = `| ${cell(row.date)} | ${fmtInt(row.clicks)} | ${fmtInt(row.impressions)} | ${fmtCtr(row.ctr)} |`;

    return includePosition ? `${base} ${fmtPos(row.position)} |` : base;
  });

  return [`### ${title}`, "", header, sep, ...lines, ""];
}

function bingTable(title: string, dataset: BingDatasetSummary, limit: number): string[] {
  const lines: string[] = [
    `### ${title}`,
    "",
    `Current: ${fmtInt(dataset.current.clicks)} clicks (${fmtSignedInt(dataset.delta.clicks)}, ${fmtSignedPct(dataset.delta.clicksPct)}), ${fmtInt(dataset.current.impressions)} impressions (${fmtSignedInt(dataset.delta.impressions)}, ${fmtSignedPct(dataset.delta.impressionsPct)}), CTR ${fmtCtr(dataset.current.ctr)} (${fmtPp(dataset.delta.ctrPp)}).`,
    "",
  ];

  if (dataset.items.length === 0) {
    lines.push("No rows in the current or previous window.", "");

    return lines;
  }

  lines.push("| Item | Clicks (delta) | Impressions (delta) | CTR |", "|---|---|---|---|");

  for (const item of dataset.items.slice(0, limit)) {
    lines.push(
      `| ${cell(item.key)} | ${fmtInt(item.current.clicks)} (${fmtSignedInt(item.delta.clicks)}) | ${fmtInt(item.current.impressions)} (${fmtSignedInt(item.delta.impressions)}) | ${fmtCtr(item.current.ctr)} |`,
    );
  }

  lines.push("");

  return lines;
}

function gscMarkdown(gsc: GscSection): string[] {
  const lines: string[] = ["## Google Search Console", ""];

  if (gsc.status === "skipped") {
    lines.push(`Skipped: ${gsc.reason}.`, "", `Setup: ${gsc.hint}`, "");

    return lines;
  }

  if (gsc.status === "error") {
    lines.push(`Error: ${gsc.error}`, "");

    return lines;
  }

  lines.push(
    `Property: \`${gsc.siteUrl}\``,
    "",
    "Note: `overall` already includes `generativeAi`. Never sum them. Regular search is derived as `overall - generativeAi`.",
    "",
    "| Segment | Clicks (vs prev) | Impressions (vs prev) | CTR (vs prev) | Avg position (vs prev) |",
    "|---|---|---|---|---|",
    metricsRow("Overall (`scope=overall`)", gsc.overall),
    metricsRow("Generative AI (`scope=generativeAi`)", gsc.generativeAi),
    metricsRow("Regular (derived: overall - AI)", gsc.regularDerived),
    "",
    `AI share of overall: clicks ${fmtShare(gsc.aiShare.currentClicksPct)} (prev ${fmtShare(gsc.aiShare.previousClicksPct)}), impressions ${fmtShare(gsc.aiShare.currentImpressionsPct)} (prev ${fmtShare(gsc.aiShare.previousImpressionsPct)}).`,
    "",
  );

  if (gsc.generativeAi.empty) {
    lines.push("No `generativeAi` rows were returned (impressions are likely below Google's reporting threshold).", "");
  }

  const pageTwoQueries = gsc.breakdowns.overall.query
    .filter((row) => row.current.impressions > 0 && row.current.position !== null && row.current.position >= 10 && row.current.position <= 20)
    .sort((a, b) => b.current.impressions - a.current.impressions || (a.current.position ?? 99) - (b.current.position ?? 99));

  lines.push(
    ...dimensionTable("Overall top pages", gsc.breakdowns.overall.page, 20, true),
    ...dimensionTable("Overall top queries", gsc.breakdowns.overall.query, 30, true),
    ...dimensionTable("Overall page-2 queries (position 10-20)", pageTwoQueries, 20, true),
    ...dimensionTable("Overall top countries", gsc.breakdowns.overall.country, 10, true),
    ...dimensionTable("Overall by device", gsc.breakdowns.overall.device, 10, true),
    ...dailyTable("Overall daily series (latest 14 days)", gsc.breakdowns.overall.date, 14, true),
  );

  if (!gsc.generativeAi.empty) {
    lines.push(
      ...dimensionTable("Generative AI top pages", gsc.breakdowns.generativeAi.page, 20, false),
      ...dimensionTable("Generative AI top countries", gsc.breakdowns.generativeAi.country, 10, false),
      ...dimensionTable("Generative AI by device", gsc.breakdowns.generativeAi.device, 10, false),
      ...dailyTable("Generative AI daily series (latest 14 days)", gsc.breakdowns.generativeAi.date, 14, false),
    );
  }

  return lines;
}

function bingMarkdown(bing: BingSection): string[] {
  const lines: string[] = ["## Bing Webmaster Tools", ""];

  if (bing.status === "skipped") {
    lines.push(`Skipped: ${bing.reason}.`, "", `Setup: ${bing.hint}`, "");

    return lines;
  }

  if (bing.status === "error") {
    lines.push(`Error: ${bing.error}`, "");

    return lines;
  }

  lines.push(`Site: \`${bing.siteUrl}\``, "", ...bingTable("Pages (GetPageStats)", bing.pages, 20), ...bingTable("Queries (GetQueryStats)", bing.queries, 20));

  return lines;
}

function checksMarkdown(checks: SeoReportPayload["checks"]): string[] {
  const lines: string[] = ["## Technical checks", ""];

  if ("status" in checks) {
    lines.push(`Skipped: ${checks.reason}.`, "");

    return lines;
  }

  const sitemapDetails =
    checks.sitemap.error ??
    [
      `${checks.sitemap.urlCount} URLs`,
      ...(checks.sitemap.foreignUrls > 0 ? [`foreign URLs: ${checks.sitemap.foreignUrls}`] : []),
      `latest lastmod: ${checks.sitemap.latestLastmod ?? "none"}`,
    ].join(", ");

  lines.push(
    "| Endpoint | HTTP | Status | Details |",
    "|---|---|---|---|",
    `| \`/robots.txt\` | ${checks.robots.status ?? "err"} | ${checks.robots.ok ? "ok" : "fail"} | ${checks.robots.error ?? (checks.robots.sitemaps.length ? `sitemaps: ${checks.robots.sitemaps.length}` : "no Sitemap directive")} |`,
    `| \`/sitemap.xml\` | ${checks.sitemap.status ?? "err"} | ${checks.sitemap.ok ? "ok" : "fail"} | ${sitemapDetails} |`,
    `| \`/llms.txt\` | ${checks.llms.status ?? "err"} | ${checks.llms.ok ? "ok" : "fail"} | ${checks.llms.error ?? `${checks.llms.bytes} bytes`} |`,
    "",
  );

  if (checks.urls.length > 0) {
    lines.push("### Sitemap URLs", "", "| URL | HTTP | Status |", "|---|---|---|");

    for (const entry of checks.urls) {
      lines.push(`| ${cell(entry.url)} | ${entry.status ?? "err"} | ${entry.ok ? "ok" : entry.error ?? "fail"} |`);
    }

    lines.push("");
  }

  return lines;
}

export function formatSeoReportMarkdown(report: SeoReportPayload): string {
  const lines: string[] = [
    "# SEO/AEO report (local, never commit)",
    "",
    `Generated: ${report.generatedAt.slice(0, 16)}Z. Site: \`${report.siteUrl}\`.`,
    `Window: ${report.windows.current.startDate} to ${report.windows.current.endDate} (${report.windows.days}d, ${report.windows.lagDays}d lag) vs ${report.windows.previous.startDate} to ${report.windows.previous.endDate}.`,
    "",
    ...gscMarkdown(report.gsc),
    ...bingMarkdown(report.bing),
    ...checksMarkdown(report.checks),
  ];

  return lines.join("\n");
}
