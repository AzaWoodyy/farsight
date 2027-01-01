import { z } from "zod";
import type { ComparisonWindows, DateRange } from "./gsc";
import type { FetchLike } from "./io";

export const BING_API_BASE = "https://ssl.bing.com/webmaster/api.svc/json";

export const BingStatRowSchema = z.object({
  Query: z.string(),
  Clicks: z.number(),
  Impressions: z.number(),
  Date: z.string(),
  AvgClickPosition: z.number().optional(),
  AvgImpressionPosition: z.number().optional(),
});

export const BingResponseSchema = z.object({
  d: z.array(BingStatRowSchema).default([]),
});

export type BingStatRow = z.infer<typeof BingStatRowSchema>;

export type BingMetrics = {
  clicks: number;
  impressions: number;
  ctr: number;
};

export type BingDelta = {
  clicks: number;
  clicksPct: number | null;
  impressions: number;
  impressionsPct: number | null;
  ctrPp: number;
};

export type BingItemComparison = {
  key: string;
  current: BingMetrics;
  previous: BingMetrics;
  delta: BingDelta;
};

export type BingDatasetSummary = {
  current: BingMetrics;
  previous: BingMetrics;
  delta: BingDelta;
  items: BingItemComparison[];
};

export type BingSection =
  | { status: "skipped"; reason: string; hint: string }
  | { status: "error"; error: string }
  | {
      status: "ok";
      siteUrl: string;
      pages: BingDatasetSummary;
      queries: BingDatasetSummary;
    };

export function parseWcfDate(value: string): string | null {
  const match = /^\/Date\((-?\d+)(?:[+-]\d{4})?\)\/$/.exec(value.trim());

  if (!match) return null;
  const ms = Number(match[1]);

  if (!Number.isFinite(ms)) return null;

  return new Date(ms).toISOString().slice(0, 10);
}

function inRange(day: string, range: DateRange): boolean {
  return day >= range.startDate && day <= range.endDate;
}

function toMetrics(clicks: number, impressions: number): BingMetrics {
  return { clicks, impressions, ctr: impressions > 0 ? clicks / impressions : 0 };
}

function diffBing(current: BingMetrics, previous: BingMetrics): BingDelta {
  return {
    clicks: current.clicks - previous.clicks,
    clicksPct: previous.clicks > 0 ? ((current.clicks - previous.clicks) / previous.clicks) * 100 : null,
    impressions: current.impressions - previous.impressions,
    impressionsPct: previous.impressions > 0 ? ((current.impressions - previous.impressions) / previous.impressions) * 100 : null,
    ctrPp: (current.ctr - previous.ctr) * 100,
  };
}

export function summarizeBingRows(rows: readonly BingStatRow[], windows: ComparisonWindows): BingDatasetSummary {
  const currentMap = new Map<string, { clicks: number; impressions: number }>();
  const previousMap = new Map<string, { clicks: number; impressions: number }>();
  let currentClicks = 0;
  let currentImpressions = 0;
  let previousClicks = 0;
  let previousImpressions = 0;

  for (const row of rows) {
    const day = parseWcfDate(row.Date);

    if (!day) continue;

    if (inRange(day, windows.current)) {
      currentClicks += row.Clicks;
      currentImpressions += row.Impressions;
      const entry = currentMap.get(row.Query) ?? { clicks: 0, impressions: 0 };
      entry.clicks += row.Clicks;
      entry.impressions += row.Impressions;
      currentMap.set(row.Query, entry);
    } else if (inRange(day, windows.previous)) {
      previousClicks += row.Clicks;
      previousImpressions += row.Impressions;
      const entry = previousMap.get(row.Query) ?? { clicks: 0, impressions: 0 };
      entry.clicks += row.Clicks;
      entry.impressions += row.Impressions;
      previousMap.set(row.Query, entry);
    }
  }

  const keys = new Set([...currentMap.keys(), ...previousMap.keys()]);
  const items: BingItemComparison[] = [];

  for (const key of keys) {
    const cur = currentMap.get(key) ?? { clicks: 0, impressions: 0 };
    const prev = previousMap.get(key) ?? { clicks: 0, impressions: 0 };
    const currentMetrics = toMetrics(cur.clicks, cur.impressions);
    const previousMetrics = toMetrics(prev.clicks, prev.impressions);

    items.push({
      key,
      current: currentMetrics,
      previous: previousMetrics,
      delta: diffBing(currentMetrics, previousMetrics),
    });
  }

  items.sort((a, b) => b.current.clicks - a.current.clicks || b.current.impressions - a.current.impressions || a.key.localeCompare(b.key));

  const current = toMetrics(currentClicks, currentImpressions);
  const previous = toMetrics(previousClicks, previousImpressions);

  return { current, previous, delta: diffBing(current, previous), items };
}

async function fetchBingMethod(
  method: "GetPageStats" | "GetQueryStats",
  siteUrl: string,
  apiKey: string,
  fetchImpl: FetchLike,
): Promise<BingStatRow[]> {
  const url = `${BING_API_BASE}/${method}?siteUrl=${encodeURIComponent(siteUrl)}&apikey=${encodeURIComponent(apiKey)}`;
  const response = await fetchImpl(url, { signal: AbortSignal.timeout(30_000) });

  if (!response.ok) throw new Error(`Bing Webmaster ${method}: HTTP ${response.status}`);
  const parsed = BingResponseSchema.parse(await response.json());

  return parsed.d;
}

function redactBingApiKey(message: string, apiKey: string): string {
  let safe = message;
  const secrets = [...new Set([encodeURIComponent(apiKey), apiKey].filter(Boolean))].sort((a, b) => b.length - a.length);

  for (const secret of secrets) {
    safe = safe.replaceAll(secret, "[REDACTED]");
  }

  return safe.replace(/apikey=[^&\s]+/gi, "apikey=[REDACTED]");
}

export async function fetchBingSection(
  siteUrl: string,
  apiKey: string,
  windows: ComparisonWindows,
  fetchImpl: FetchLike = fetch,
): Promise<BingSection> {
  if (!apiKey) {
    return {
      status: "skipped",
      reason: "BING_WEBMASTER_API_KEY not configured",
      hint: "Optional: set BING_WEBMASTER_API_KEY in .env, .env.local, or ~/.farsight/seo.env (see docs/seo-reporting.md).",
    };
  }

  try {
    const [pageRows, queryRows] = await Promise.all([
      fetchBingMethod("GetPageStats", siteUrl, apiKey, fetchImpl),
      fetchBingMethod("GetQueryStats", siteUrl, apiKey, fetchImpl),
    ]);

    return {
      status: "ok",
      siteUrl,
      pages: summarizeBingRows(pageRows, windows),
      queries: summarizeBingRows(queryRows, windows),
    };
  } catch (err) {
    const raw = err instanceof Error ? err.message : String(err);

    return { status: "error", error: redactBingApiKey(raw, apiKey) };
  }
}
