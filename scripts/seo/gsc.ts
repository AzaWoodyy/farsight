import { z } from "zod";
import type { FetchLike } from "./io";

export const GSC_ENDPOINT_BASE = "https://www.googleapis.com/webmasters/v3/sites";
export const GOOGLE_OAUTH_TOKEN_URL = "https://oauth2.googleapis.com/token";
export const GSC_SCOPES = ["overall", "generativeAi"] as const;
export const GSC_COMPARED_DIMENSIONS = ["page", "country", "device"] as const;

export const GSC_DIMENSIONS = [...GSC_COMPARED_DIMENSIONS, "query", "date"] as const;

export type GscScope = (typeof GSC_SCOPES)[number];

export type GscComparedDimension = (typeof GSC_COMPARED_DIMENSIONS)[number];

export type GscDimension = (typeof GSC_DIMENSIONS)[number];

export type DateRange = { startDate: string; endDate: string };

export type ComparisonWindows = {
  days: number;
  lagDays: number;
  current: DateRange;
  previous: DateRange;
};

export type GscQueryRequest = {
  startDate: string;
  endDate: string;
  type: "web";
  scope: GscScope;
  dimensions?: GscDimension[];
  rowLimit: number;
};

export const GscRowSchema = z.object({
  keys: z.array(z.string()).default([]),
  clicks: z.number(),
  impressions: z.number(),
  ctr: z.number(),
  position: z.number().optional(),
});

export const GscResponseSchema = z.object({
  rows: z.array(GscRowSchema).default([]),
  responseAggregationType: z.string().optional(),
});

export type GscRow = z.infer<typeof GscRowSchema>;

export type GscResponse = z.infer<typeof GscResponseSchema>;

export type GscMetrics = {
  clicks: number;
  impressions: number;
  ctr: number;
  position: number | null;
};

export type GscDelta = {
  clicks: number;
  clicksPct: number | null;
  impressions: number;
  impressionsPct: number | null;
  ctrPp: number;
  position: number | null;
};

export type GscPeriodComparison = {
  current: GscMetrics;
  previous: GscMetrics;
  delta: GscDelta;
};

export type GscDimensionRow = {
  key: string;
  current: GscMetrics;
  previous: GscMetrics;
  delta: GscDelta;
};

export type GscDailyRow = {
  date: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number | null;
};

export type GscBreakdowns = Record<GscComparedDimension, GscDimensionRow[]> & { date: GscDailyRow[] };

export type GscOverallBreakdowns = GscBreakdowns & { query: GscDimensionRow[] };

export type GscAiShare = {
  currentClicksPct: number | null;
  currentImpressionsPct: number | null;
  previousClicksPct: number | null;
  previousImpressionsPct: number | null;
};

export type GscCredentials = {
  siteUrl: string;
  accessToken: string;
  clientId: string;
  clientSecret: string;
  refreshToken: string;
};

export type GscSection =
  | { status: "skipped"; reason: string; hint: string }
  | { status: "error"; error: string }
  | {
      status: "ok";
      siteUrl: string;
      overall: GscPeriodComparison;
      generativeAi: GscPeriodComparison & { empty: boolean };
      regularDerived: GscPeriodComparison;
      aiShare: GscAiShare;
      breakdowns: {
        overall: GscOverallBreakdowns;
        generativeAi: GscBreakdowns;
      };
    };

const DAY_MS = 86_400_000;

const DIMENSION_LIMITS: Record<GscDimension, number> = {
  page: 250,
  query: 250,
  country: 50,
  device: 10,
  date: 100,
};

const OAuthTokenResponse = z.object({ access_token: z.string().min(1) });

function isoDay(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function dateWindows(now: Date, days = 28, lagDays = 3): ComparisonWindows {
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const currentEnd = todayUtc - lagDays * DAY_MS;
  const currentStart = currentEnd - (days - 1) * DAY_MS;
  const previousEnd = currentStart - DAY_MS;
  const previousStart = previousEnd - (days - 1) * DAY_MS;

  return {
    days,
    lagDays,
    current: { startDate: isoDay(currentStart), endDate: isoDay(currentEnd) },
    previous: { startDate: isoDay(previousStart), endDate: isoDay(previousEnd) },
  };
}

export function gscEndpoint(siteUrl: string): string {
  return `${GSC_ENDPOINT_BASE}/${encodeURIComponent(siteUrl)}/searchAnalytics/query`;
}

export function gscQueryBody(
  range: DateRange,
  scope: GscScope,
  dimensions: readonly GscDimension[],
  rowLimit: number,
): GscQueryRequest {
  const body: GscQueryRequest = {
    startDate: range.startDate,
    endDate: range.endDate,
    type: "web",
    scope,
    rowLimit,
  };

  if (dimensions.length > 0) body.dimensions = [...dimensions];

  return body;
}

export function emptyMetrics(): GscMetrics {
  return { clicks: 0, impressions: 0, ctr: 0, position: null };
}

export function metricsFromResponse(response: GscResponse, includePosition: boolean): GscMetrics {
  if (response.rows.length === 0) return emptyMetrics();

  if (response.rows.length === 1) {
    const row = response.rows[0];

    return {
      clicks: row.clicks,
      impressions: row.impressions,
      ctr: row.ctr,
      position: includePosition && row.position !== undefined ? row.position : null,
    };
  }

  let clicks = 0;
  let impressions = 0;
  let weightedPos = 0;
  let posWeight = 0;

  for (const row of response.rows) {
    clicks += row.clicks;
    impressions += row.impressions;

    if (includePosition && row.position !== undefined && row.impressions > 0) {
      weightedPos += row.position * row.impressions;
      posWeight += row.impressions;
    }
  }

  return {
    clicks,
    impressions,
    ctr: impressions > 0 ? clicks / impressions : 0,
    position: posWeight > 0 ? weightedPos / posWeight : null,
  };
}

function pctChange(current: number, previous: number): number | null {
  if (previous <= 0) return null;

  return ((current - previous) / previous) * 100;
}

function sharePct(part: number, total: number): number | null {
  if (total <= 0) return null;

  return (part / total) * 100;
}

export function diffMetrics(current: GscMetrics, previous: GscMetrics): GscDelta {
  return {
    clicks: current.clicks - previous.clicks,
    clicksPct: pctChange(current.clicks, previous.clicks),
    impressions: current.impressions - previous.impressions,
    impressionsPct: pctChange(current.impressions, previous.impressions),
    ctrPp: (current.ctr - previous.ctr) * 100,
    position: current.position !== null && previous.position !== null ? current.position - previous.position : null,
  };
}

export function comparePeriods(current: GscMetrics, previous: GscMetrics): GscPeriodComparison {
  return { current, previous, delta: diffMetrics(current, previous) };
}

export function deriveRegularMetrics(overall: GscMetrics, generativeAi: GscMetrics): GscMetrics {
  const clicks = Math.max(0, overall.clicks - generativeAi.clicks);
  const impressions = Math.max(0, overall.impressions - generativeAi.impressions);

  return {
    clicks,
    impressions,
    ctr: impressions > 0 ? clicks / impressions : 0,
    position: null,
  };
}

export function computeAiShare(overall: GscPeriodComparison, generativeAi: GscPeriodComparison): GscAiShare {
  return {
    currentClicksPct: sharePct(generativeAi.current.clicks, overall.current.clicks),
    currentImpressionsPct: sharePct(generativeAi.current.impressions, overall.current.impressions),
    previousClicksPct: sharePct(generativeAi.previous.clicks, overall.previous.clicks),
    previousImpressionsPct: sharePct(generativeAi.previous.impressions, overall.previous.impressions),
  };
}

export function extractDailyRows(response: GscResponse, includePosition: boolean): GscDailyRow[] {
  const rows: GscDailyRow[] = [];

  for (const row of response.rows) {
    const date = row.keys[0];

    if (!date) continue;
    rows.push({
      date,
      clicks: row.clicks,
      impressions: row.impressions,
      ctr: row.ctr,
      position: includePosition && row.position !== undefined ? row.position : null,
    });
  }

  return rows.sort((a, b) => a.date.localeCompare(b.date));
}

export function compareDimensionRows(
  currentResponse: GscResponse,
  previousResponse: GscResponse,
  includePosition: boolean,
): GscDimensionRow[] {
  const currentByKey = new Map<string, GscMetrics>();
  const previousByKey = new Map<string, GscMetrics>();

  for (const row of currentResponse.rows) {
    const key = row.keys[0];

    if (!key) continue;
    currentByKey.set(key, {
      clicks: row.clicks,
      impressions: row.impressions,
      ctr: row.ctr,
      position: includePosition && row.position !== undefined ? row.position : null,
    });
  }

  for (const row of previousResponse.rows) {
    const key = row.keys[0];

    if (!key) continue;
    previousByKey.set(key, {
      clicks: row.clicks,
      impressions: row.impressions,
      ctr: row.ctr,
      position: includePosition && row.position !== undefined ? row.position : null,
    });
  }

  const keys = new Set([...currentByKey.keys(), ...previousByKey.keys()]);
  const rows: GscDimensionRow[] = [];

  for (const key of keys) {
    const current = currentByKey.get(key) ?? emptyMetrics();
    const previous = previousByKey.get(key) ?? emptyMetrics();

    rows.push({ key, current, previous, delta: diffMetrics(current, previous) });
  }

  return rows.sort((a, b) => b.current.clicks - a.current.clicks || b.current.impressions - a.current.impressions || a.key.localeCompare(b.key));
}

export function buildGscSummary(
  siteUrl: string,
  overallCurrent: GscResponse,
  overallPrevious: GscResponse,
  aiCurrent: GscResponse,
  aiPrevious: GscResponse,
  overallBreakdowns: GscOverallBreakdowns,
  aiBreakdowns: GscBreakdowns,
): Extract<GscSection, { status: "ok" }> {
  const overall = comparePeriods(metricsFromResponse(overallCurrent, true), metricsFromResponse(overallPrevious, true));
  const ai = comparePeriods(metricsFromResponse(aiCurrent, false), metricsFromResponse(aiPrevious, false));

  const regularDerived = comparePeriods(
    deriveRegularMetrics(overall.current, ai.current),
    deriveRegularMetrics(overall.previous, ai.previous),
  );

  const empty = aiCurrent.rows.length === 0 && aiPrevious.rows.length === 0 && ai.current.impressions === 0 && ai.previous.impressions === 0;

  return {
    status: "ok",
    siteUrl,
    overall,
    generativeAi: { ...ai, empty },
    regularDerived,
    aiShare: computeAiShare(overall, ai),
    breakdowns: {
      overall: overallBreakdowns,
      generativeAi: aiBreakdowns,
    },
  };
}

export async function resolveGscAccessToken(credentials: GscCredentials, fetchImpl: FetchLike = fetch): Promise<string | null> {
  if (credentials.accessToken) return credentials.accessToken;

  if (!credentials.clientId || !credentials.clientSecret || !credentials.refreshToken) return null;

  const body = new URLSearchParams({
    grant_type: "refresh_token",
    client_id: credentials.clientId,
    client_secret: credentials.clientSecret,
    refresh_token: credentials.refreshToken,
  });

  const response = await fetchImpl(GOOGLE_OAUTH_TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: body.toString(),
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok) throw new Error(`Google OAuth token refresh failed: HTTP ${response.status}`);
  const parsed = OAuthTokenResponse.parse(await response.json());

  return parsed.access_token;
}

export async function queryGsc(
  siteUrl: string,
  accessToken: string,
  request: GscQueryRequest,
  fetchImpl: FetchLike = fetch,
): Promise<GscResponse> {
  const response = await fetchImpl(gscEndpoint(siteUrl), {
    method: "POST",
    headers: {
      authorization: `Bearer ${accessToken}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(request),
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok) {
    throw new Error(`Google Search Console searchAnalytics.query (${request.scope}): HTTP ${response.status}`);
  }

  return GscResponseSchema.parse(await response.json());
}

export function missingGscHint(credentials: GscCredentials): string | null {
  const hasAuth = Boolean(credentials.accessToken || (credentials.clientId && credentials.clientSecret && credentials.refreshToken));

  if (!credentials.siteUrl && !hasAuth) {
    return "Set GSC_SITE_URL and either GSC_ACCESS_TOKEN or GSC_CLIENT_ID + GSC_CLIENT_SECRET + GSC_REFRESH_TOKEN in .env, .env.local, or ~/.farsight/seo.env (see docs/seo-reporting.md).";
  }

  if (!credentials.siteUrl) {
    return "Set GSC_SITE_URL (for example sc-domain:askfarsight.com or https://askfarsight.com/) in .env, .env.local, or ~/.farsight/seo.env.";
  }

  if (!hasAuth) {
    return "Set GSC_ACCESS_TOKEN or GSC_CLIENT_ID + GSC_CLIENT_SECRET + GSC_REFRESH_TOKEN with scope https://www.googleapis.com/auth/webmasters.readonly (see docs/seo-reporting.md).";
  }

  return null;
}

function emptyBreakdowns(): GscBreakdowns {
  return { page: [], country: [], device: [], date: [] };
}

export async function fetchGscSection(
  credentials: GscCredentials,
  windows: ComparisonWindows,
  fetchImpl: FetchLike = fetch,
): Promise<GscSection> {
  const hint = missingGscHint(credentials);

  if (hint) {
    return { status: "skipped", reason: "Google Search Console credentials not configured", hint };
  }

  try {
    const token = await resolveGscAccessToken(credentials, fetchImpl);

    if (!token) {
      return {
        status: "skipped",
        reason: "Google Search Console OAuth credentials incomplete",
        hint: "Set GSC_ACCESS_TOKEN or GSC_CLIENT_ID + GSC_CLIENT_SECRET + GSC_REFRESH_TOKEN (see docs/seo-reporting.md).",
      };
    }

    const [overallCurrent, overallPrevious, aiCurrent, aiPrevious] = await Promise.all([
      queryGsc(credentials.siteUrl, token, gscQueryBody(windows.current, "overall", [], 1), fetchImpl),
      queryGsc(credentials.siteUrl, token, gscQueryBody(windows.previous, "overall", [], 1), fetchImpl),
      queryGsc(credentials.siteUrl, token, gscQueryBody(windows.current, "generativeAi", [], 1), fetchImpl),
      queryGsc(credentials.siteUrl, token, gscQueryBody(windows.previous, "generativeAi", [], 1), fetchImpl),
    ]);

    const overallBreakdowns: GscOverallBreakdowns = { ...emptyBreakdowns(), query: [] };
    const aiBreakdowns = emptyBreakdowns();
    const hasAi = aiCurrent.rows.length > 0 || aiPrevious.rows.length > 0;

    for (const dimension of GSC_COMPARED_DIMENSIONS) {
      const limit = DIMENSION_LIMITS[dimension];

      const [curOverall, prevOverall] = await Promise.all([
        queryGsc(credentials.siteUrl, token, gscQueryBody(windows.current, "overall", [dimension], limit), fetchImpl),
        queryGsc(credentials.siteUrl, token, gscQueryBody(windows.previous, "overall", [dimension], limit), fetchImpl),
      ]);

      overallBreakdowns[dimension] = compareDimensionRows(curOverall, prevOverall, true);

      if (hasAi) {
        const [curAi, prevAi] = await Promise.all([
          queryGsc(credentials.siteUrl, token, gscQueryBody(windows.current, "generativeAi", [dimension], limit), fetchImpl),
          queryGsc(credentials.siteUrl, token, gscQueryBody(windows.previous, "generativeAi", [dimension], limit), fetchImpl),
        ]);

        aiBreakdowns[dimension] = compareDimensionRows(curAi, prevAi, false);
      }
    }

    const [curQueries, prevQueries] = await Promise.all([
      queryGsc(credentials.siteUrl, token, gscQueryBody(windows.current, "overall", ["query"], DIMENSION_LIMITS.query), fetchImpl),
      queryGsc(credentials.siteUrl, token, gscQueryBody(windows.previous, "overall", ["query"], DIMENSION_LIMITS.query), fetchImpl),
    ]);

    overallBreakdowns.query = compareDimensionRows(curQueries, prevQueries, true);

    const dateRowLimit = Math.min(25_000, Math.max(DIMENSION_LIMITS.date, windows.days));

    const overallDaily = await queryGsc(
      credentials.siteUrl,
      token,
      gscQueryBody(windows.current, "overall", ["date"], dateRowLimit),
      fetchImpl,
    );

    overallBreakdowns.date = extractDailyRows(overallDaily, true);

    if (hasAi) {
      const aiDaily = await queryGsc(
        credentials.siteUrl,
        token,
        gscQueryBody(windows.current, "generativeAi", ["date"], dateRowLimit),
        fetchImpl,
      );

      aiBreakdowns.date = extractDailyRows(aiDaily, false);
    }

    return buildGscSummary(
      credentials.siteUrl,
      overallCurrent,
      overallPrevious,
      aiCurrent,
      aiPrevious,
      overallBreakdowns,
      aiBreakdowns,
    );
  } catch (err) {
    return { status: "error", error: err instanceof Error ? err.message : String(err) };
  }
}
