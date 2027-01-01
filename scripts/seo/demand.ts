import { z } from "zod";
import { EXAMPLES } from "../../src/app/home-examples-data";
import { PROOF_KINDS, PROOF_QUESTIONS } from "../../src/app/home-proofs-data";
import { detectLeague } from "../../src/lib/domain/leagues";
import { YEAR_MIN } from "../../src/lib/domain/years";
import { LOCALES } from "../../src/lib/locale";
import { guessLocale, normalizeQuestion } from "../eval-candidates/select";

const Text = z.string().catch("");

const OptionalYear = z.number().int().min(YEAR_MIN).max(2100).nullable().catch(null);

export const RootObservationSchema = z.object({
  traceId: z.string(),
  startTime: z.string(),
  input: Text,
  output: Text,
  metadata: z
    .object({
      question: Text,
      route: Text,
      locale: z.enum(LOCALES).optional().catch(undefined),
      league: Text,
      teams: z.array(z.string()).catch([]),
      players: z.array(z.string()).catch([]),
      yearFrom: OptionalYear,
      yearTo: OptionalYear,
    })
    .catch({
      question: "",
      route: "",
      locale: undefined,
      league: "",
      teams: [],
      players: [],
      yearFrom: null,
      yearTo: null,
    }),
});

export type RootObservation = z.infer<typeof RootObservationSchema>;

export const UnderstandOutputSchema = z.object({
  players: z.array(z.object({ player: z.string() })).catch([]),
  teams: z.array(z.object({ team: z.string() })).catch([]),
  league: z.string().nullable().catch(null),
  yearFrom: OptionalYear,
  yearTo: OptionalYear,
});

export type UnderstandOutput = z.infer<typeof UnderstandOutputSchema>;

export const UnderstandObservationSchema = z.object({
  traceId: z.string(),
  output: z.union([z.string(), UnderstandOutputSchema]).nullable().catch(null),
});

export type UnderstandObservation = z.infer<typeof UnderstandObservationSchema>;

export const DEMAND_DIMENSIONS = ["route", "locale", "league", "team", "player", "year"] as const;

export type DemandDimension = (typeof DEMAND_DIMENSIONS)[number];

export type DemandBucket = { value: string; count: number };

export type DemandDimensionSummary = {
  buckets: DemandBucket[];
  belowThreshold: number;
};

export type DemandReport = {
  generatedAt: string;
  environment: string;
  since: string;
  days: number;
  minCount: number;
  totals: {
    observations: number;
    excludedBuiltIn: number;
    analyzed: number;
  };
  dimensions: Record<DemandDimension, DemandDimensionSummary>;
};

export type AggregateMeta = {
  generatedAt: string;
  environment: string;
  since: string;
  days: number;
  minCount: number;
};

const YEAR_FALLBACK_MAX = 2035;

export function builtInQuestionKeys(): Set<string> {
  const keys = new Set<string>();

  for (const locale of LOCALES) {
    for (const example of EXAMPLES[locale]) keys.add(normalizeQuestion(example.question));

    for (const kind of PROOF_KINDS) keys.add(normalizeQuestion(PROOF_QUESTIONS[kind][locale]));
  }

  return keys;
}

const PlainString = z.string();

export function decodeUnderstandOutput(raw: UnderstandObservation["output"]): UnderstandOutput | null {
  if (raw === null) return null;
  const asText = PlainString.safeParse(raw);

  if (asText.success) {
    try {
      return UnderstandOutputSchema.safeParse(JSON.parse(asText.data)).data ?? null;
    } catch {
      return null;
    }
  }

  return UnderstandOutputSchema.safeParse(raw).data ?? null;
}

function formatYearSpan(yearFrom: number | null, yearTo: number | null): string | null {
  if (yearFrom !== null && yearTo !== null) {
    if (yearFrom === yearTo) return String(yearFrom);

    return yearTo > yearFrom ? `${yearFrom}-${yearTo}` : String(yearFrom);
  }

  if (yearFrom !== null) return String(yearFrom);

  if (yearTo !== null) return String(yearTo);

  return null;
}

function fallbackYearsFromText(question: string): string[] {
  const years: string[] = [];

  for (const match of question.matchAll(/\b(20[1-3]\d)\b/g)) {
    const year = Number(match[1]);

    if (year >= YEAR_MIN && year <= YEAR_FALLBACK_MAX) years.push(String(year));
  }

  return [...new Set(years)];
}

function increment(counts: Map<string, number>, value: string): void {
  const trimmed = value.trim();

  if (!trimmed) return;
  counts.set(trimmed, (counts.get(trimmed) ?? 0) + 1);
}

function finalizeDimension(counts: Map<string, number>, minCount: number): DemandDimensionSummary {
  const buckets: DemandBucket[] = [];
  let belowThreshold = 0;

  for (const [value, count] of counts) {
    if (count >= minCount) buckets.push({ value, count });
    else belowThreshold += 1;
  }

  buckets.sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));

  return { buckets, belowThreshold };
}

export function aggregateDemand(
  roots: readonly RootObservation[],
  understands: readonly UnderstandObservation[],
  meta: AggregateMeta,
  builtIn: ReadonlySet<string> = builtInQuestionKeys(),
): DemandReport {
  const understandByTrace = new Map<string, UnderstandOutput[]>();

  for (const obs of understands) {
    const decoded = decodeUnderstandOutput(obs.output);

    if (!decoded) continue;
    const list = understandByTrace.get(obs.traceId) ?? [];
    list.push(decoded);
    understandByTrace.set(obs.traceId, list);
  }

  const counters: Record<DemandDimension, Map<string, number>> = {
    route: new Map(),
    locale: new Map(),
    league: new Map(),
    team: new Map(),
    player: new Map(),
    year: new Map(),
  };

  let excludedBuiltIn = 0;
  let analyzed = 0;

  for (const root of roots) {
    const question = (root.input || root.metadata.question).trim();
    const normalized = question ? normalizeQuestion(question) : "";

    if (normalized && builtIn.has(normalized)) {
      excludedBuiltIn += 1;
      continue;
    }

    const traceUnderstands = understandByTrace.get(root.traceId) ?? [];

    if (!question && !root.metadata.route && traceUnderstands.length === 0) continue;

    analyzed += 1;

    const locale = root.metadata.locale ?? guessLocale(root.output);
    const route = root.metadata.route.trim() || "unknown";

    increment(counters.locale, locale);
    increment(counters.route, route);

    const leagues = new Set<string>();
    const teams = new Set<string>();
    const players = new Set<string>();
    const years = new Set<string>();

    for (const u of traceUnderstands) {
      if (u.league) leagues.add(u.league);

      for (const t of u.teams) if (t.team.trim()) teams.add(t.team.trim());

      for (const p of u.players) if (p.player.trim()) players.add(p.player.trim());
      const span = formatYearSpan(u.yearFrom, u.yearTo);

      if (span) years.add(span);
    }

    if (leagues.size === 0) {
      if (root.metadata.league.trim()) {
        leagues.add(root.metadata.league.trim());
      } else if (question) {
        const detected = detectLeague(question).league;

        if (detected) leagues.add(detected);
      }
    }

    if (teams.size === 0) {
      for (const team of root.metadata.teams) if (team.trim()) teams.add(team.trim());
    }

    if (players.size === 0) {
      for (const player of root.metadata.players) if (player.trim()) players.add(player.trim());
    }

    if (years.size === 0) {
      const metaSpan = formatYearSpan(root.metadata.yearFrom, root.metadata.yearTo);

      if (metaSpan) years.add(metaSpan);
      else if (question) for (const y of fallbackYearsFromText(question)) years.add(y);
    }

    for (const value of leagues) increment(counters.league, value);

    for (const value of teams) increment(counters.team, value);

    for (const value of players) increment(counters.player, value);

    for (const value of years) increment(counters.year, value);
  }

  return {
    generatedAt: meta.generatedAt,
    environment: meta.environment,
    since: meta.since,
    days: meta.days,
    minCount: meta.minCount,
    totals: {
      observations: roots.length,
      excludedBuiltIn,
      analyzed,
    },
    dimensions: {
      route: finalizeDimension(counters.route, meta.minCount),
      locale: finalizeDimension(counters.locale, meta.minCount),
      league: finalizeDimension(counters.league, meta.minCount),
      team: finalizeDimension(counters.team, meta.minCount),
      player: finalizeDimension(counters.player, meta.minCount),
      year: finalizeDimension(counters.year, meta.minCount),
    },
  };
}

const DIMENSION_LABELS: Record<DemandDimension, string> = {
  route: "Routes / tools",
  locale: "Locales",
  league: "Leagues",
  team: "Teams",
  player: "Players",
  year: "Years",
};

const cell = (value: string) => value.replaceAll("|", "\\|").replaceAll("\n", " ");

export function formatDemandMarkdown(report: DemandReport): string {
  const lines: string[] = [
    "# Demand aggregation (local, never commit)",
    "",
    `Generated: ${report.generatedAt.slice(0, 16)}Z. Environment: \`${report.environment}\`. Window: last ${report.days} days (since ${report.since.slice(0, 10)}).`,
    `Observations: ${report.totals.observations} total, ${report.totals.excludedBuiltIn} built-in examples/proofs excluded, **${report.totals.analyzed} analyzed** (threshold: count >= ${report.minCount}).`,
    "",
    "Only structured non-PII dimensions are aggregated here. Raw visitor questions and trace IDs are excluded.",
    "",
  ];

  for (const dimension of DEMAND_DIMENSIONS) {
    const summary = report.dimensions[dimension];

    lines.push(`## ${DIMENSION_LABELS[dimension]}`, "");

    if (summary.buckets.length === 0) {
      lines.push(`No values met the minimum threshold (${report.minCount}). Below threshold: ${summary.belowThreshold}.`, "");
      continue;
    }

    lines.push("| Value | Count |", "|---|---|");

    for (const bucket of summary.buckets) {
      lines.push(`| ${cell(bucket.value)} | ${bucket.count} |`);
    }

    if (summary.belowThreshold > 0) {
      lines.push("", `Filtered below threshold (< ${report.minCount}): ${summary.belowThreshold} distinct value(s).`);
    }

    lines.push("");
  }

  return lines.join("\n");
}
