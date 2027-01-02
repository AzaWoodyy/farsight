import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { z } from "zod";
import { COMPETITIONS, type CompetitionSpec, curatedQuestions } from "../../src/app/competitions/catalog";
import { type ChampionHighlight, CompetitionHub, CompetitionIndex, type CompetitionIndexEntry, fallbackHub, fallbackIndex } from "../../src/app/competitions/schema";
import { rulesOnly, runAgent } from "../../src/lib/agent/run";
import type { Answer, Source, TableCell } from "../../src/lib/agent/types";
import { type Db, openDb, selectAll, selectOne } from "../../src/lib/db";
import { utcDay } from "../../src/lib/db/release";
import { englishIn, frenchIn, frenchOf, LEAGUES } from "../../src/lib/domain/leagues";
import { displayTeam } from "../../src/lib/domain/teams";
import type { Locale } from "../../src/lib/locale";
import { wikiUrl } from "../../src/lib/sources/wiki-url";
import { renamedTeams } from "../../src/lib/agent/understand";

const OUT_DIR = resolve(import.meta.dirname, "../../src/app/competitions/.generated");
const COMPETITION_STAGES = "'main_event', 'play_in', 'season', 'playoffs'";
const META_SEASON_MIN_GAMES = 40;
const RECENT_STANDINGS_SOURCES = 12;
const BEST_WINRATE_MIN_PICKS = 10;
const CHAMPIONS_LIMIT = 10;
const RECORDS_LIMIT = 8;
const SOURCES_LIMIT = 35;

const HUB_TITLE_LINEAGES: readonly { team: string; members: readonly string[] }[] = [
  { team: "T1", members: ["SK Telecom T1 2", "SK Telecom T1 K"] },
  { team: "LDLC OL", members: ["Team-LDLC"] },
];

const CoverageRow = z.object({
  league: z.string(),
  games: z.number(),
  ingame: z.number(),
  year_from: z.number().nullable(),
  year_to: z.number().nullable(),
  first_ingame: z.number().nullable(),
});

const SeasonsRow = z.object({ seasons: z.number() });

const SideRow = z.object({
  games: z.number(),
  blue_wins: z.number(),
  red_wins: z.number(),
  avg_length_s: z.number().nullable(),
});

const SeasonRow = z.object({ year: z.number(), games: z.number() });

const BuiltRow = z.object({ finished_at: z.string().nullable() });

const FiniteNumber = z.number().finite();

const asNumber = (v: TableCell | undefined): number | null => FiniteNumber.safeParse(v).data ?? null;

const asText = (v: TableCell | undefined): string => (v == null ? "" : String(v));

async function ask(question: string, locale: Locale): Promise<Answer> {
  return rulesOnly(() => runAgent(question, () => {}, new Date(), undefined, locale));
}

function columnIndex(answer: Answer, name: string): number {
  return answer.table?.columns.indexOf(name) ?? -1;
}

export function assertChampionAnswer(answer: Answer, slug: string, label: string): void {
  if (answer.meta.route !== "champion_ranking" || columnIndex(answer, "champion") < 0) {
    throw new Error(`competitions:build: champion ranking (${label}) failed for ${slug} (${answer.meta.route})`);
  }
}

export function parseChampionRow(answer: Answer, row: TableCell[], fallbackRank: number) {
  const cols = answer.table?.columns ?? [];
  const idx = (key: string) => cols.indexOf(key);
  const championIdx = idx("champion");

  if (championIdx < 0) {
    throw new Error(`competitions:build: missing "champion" column (${answer.meta.route})`);
  }

  const champion = asText(row[championIdx]);

  return {
    rank: asNumber(row[idx("rank")]) ?? fallbackRank,
    champion,
    icon: answer.icons[champion] ?? null,
    picks: asNumber(row[idx("picks")]) ?? 0,
    bans: asNumber(row[idx("bans")]) ?? 0,
    presence: asNumber(row[idx("presence")]) ?? 0,
    winrate: asNumber(row[idx("winrate")]),
    kda: asNumber(row[idx("kda")]),
  };
}

export const bestWinrateMinPicks = (games: number): number => Math.max(BEST_WINRATE_MIN_PICKS, Math.ceil(games / 50));

export function highlightOf(answer: Answer, minPicks = 0): ChampionHighlight | null {
  if (columnIndex(answer, "champion") < 0) {
    throw new Error(`competitions:build: missing "champion" column (${answer.meta.route})`);
  }

  for (const row of answer.table?.rows ?? []) {
    const parsed = parseChampionRow(answer, row, 1);

    if (parsed.picks < minPicks) continue;

    return {
      champion: parsed.champion,
      icon: parsed.icon,
      picks: parsed.picks,
      bans: parsed.bans,
      presence: parsed.presence,
      winrate: parsed.winrate,
    };
  }

  return null;
}

const isReferenceSource = (source: Source) =>
  source.url.includes("ddragon.leagueoflegends.com") || source.url.includes("PostgameJsonMetadata");

export function dedupeSources(
  spec: Pick<CompetitionSpec, "wikiPage">,
  shownStandings: Source[],
  priority: Source[][],
  tail: Source[][],
): Source[] {
  const seen = new Set<string>();
  const out: Source[] = [];

  const push = (source: Source) => {
    if (seen.has(source.url)) return;
    seen.add(source.url);
    out.push(source);
  };

  push({ label: `Leaguepedia — ${spec.wikiPage}`, url: wikiUrl(spec.wikiPage) });

  for (const list of [...priority, ...tail]) {
    for (const source of list) if (isReferenceSource(source)) push(source);
  }

  for (const source of [...shownStandings].reverse()) push(source);

  for (const list of priority) {
    for (const source of list) push(source);
  }

  for (const list of tail) {
    for (const source of list) push(source);
  }

  return out.slice(0, SOURCES_LIMIT);
}

export function sliceAtTieBoundary<T extends { titles: number }>(sorted: T[], cap: number): T[] {
  if (sorted.length <= cap) return sorted;
  const cutoff = sorted[cap - 1]!.titles;

  if (sorted[cap]!.titles !== cutoff) return sorted.slice(0, cap);
  const first = sorted[0]!.titles;

  if (cutoff === first) return sorted.filter((entry) => entry.titles === first);

  return sorted.filter((entry) => entry.titles > cutoff);
}

export function countFranchiseTitles(
  editions: { winner: string }[],
  franchises: { team: string; members: string[] }[],
  icons: Record<string, string>,
  tones: Record<string, "dark" | "light">,
) {
  const canonical = new Map<string, string>();
  const membersByCanonical = new Map<string, string[]>();

  for (const f of [...franchises, ...HUB_TITLE_LINEAGES]) {
    const shown = displayTeam(f.team);
    const target = canonical.get(shown) ?? shown;
    const members = membersByCanonical.get(target) ?? [];

    members.push(...f.members);
    membersByCanonical.set(target, members);

    for (const member of f.members) {
      canonical.set(member, target);
      canonical.set(displayTeam(member), target);
    }
  }

  const counts = new Map<string, number>();

  for (const edition of editions) {
    if (!edition.winner || edition.winner === "—") continue;
    const team = canonical.get(edition.winner) ?? edition.winner;
    counts.set(team, (counts.get(team) ?? 0) + 1);
  }

  const resolveMedia = (team: string) => {
    if (icons[team]) return { icon: icons[team], tone: tones[team] ?? null };

    for (const member of membersByCanonical.get(team) ?? []) {
      const shown = displayTeam(member);

      if (icons[shown]) return { icon: icons[shown], tone: tones[shown] ?? null };

      if (icons[member]) return { icon: icons[member], tone: tones[member] ?? null };
    }

    return { icon: null, tone: null };
  };

  const sorted = [...counts]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([team, titles]) => {
      const media = resolveMedia(team);

      return { team, titles, icon: media.icon, tone: media.tone };
    });

  return sliceAtTieBoundary(sorted, 5);
}

export function soleTitleLeader(leaders: { team: string; titles: number }[]): { team: string; titles: number } | null {
  const first = leaders[0];

  if (!first || leaders[1]?.titles === first.titles) return null;

  return first;
}

export function standingsSummary(
  short: string,
  editions: { year: number; winner: string }[],
  leaders: { team: string; titles: number }[],
  latestWinner: string | null,
): Record<Locale, string> {
  const years = editions.flatMap((e) => (e.year > 0 ? [e.year] : []));
  const span = years.length ? `${Math.min(...years)}–${Math.max(...years)}` : "";
  const count = editions.length;
  const topLeaders = sliceAtTieBoundary(leaders, 3);
  const top = topLeaders.map((l) => `${l.team} (${l.titles})`).join(", ");
  const frHead = `Palmarès ${frenchOf(short)} : ${count} tournoi${count > 1 ? "s" : ""}${span ? ` (${span})` : ""}.`;
  const enHead = `Winners of ${short}: ${count} tournament${count === 1 ? "" : "s"}${span ? ` (${span})` : ""}.`;

  if (!top) {
    return { fr: `${frHead} Aucun vainqueur publié.`, en: `${enHead} No winner published.` };
  }

  const frLabel = topLeaders.length === 1 ? "Plus titré" : "Plus titrés";

  return {
    fr: `${frHead} ${frLabel} : ${top}.${latestWinner ? ` Dernier vainqueur : ${latestWinner}.` : ""}`,
    en: `${enHead} Most titles: ${top}.${latestWinner ? ` Latest winner: ${latestWinner}.` : ""}`,
  };
}

export async function queryCompetitionCoverage(db: Db, spec: Pick<CompetitionSpec, "members">) {
  const placeholders = spec.members.map(() => "?").join(", ");
  const params = [...spec.members];

  const [coverageRows, seasonsRow, sideRow, latestSeasonRow] = await Promise.all([
    selectAll(
      db,
      CoverageRow,
      `SELECT league,
              COUNT(*)::integer AS games,
              COALESCE(SUM(has_ingame), 0)::integer AS ingame,
              MIN(year)::integer AS year_from,
              MAX(year)::integer AS year_to,
              MIN(CASE WHEN has_ingame = 1 THEN year END)::integer AS first_ingame
       FROM v_games
       WHERE league IN (${placeholders}) AND stage IN (${COMPETITION_STAGES})
       GROUP BY league`,
      params,
    ),
    selectOne(
      db,
      SeasonsRow,
      `SELECT COUNT(DISTINCT year)::integer AS seasons
       FROM v_games
       WHERE league IN (${placeholders}) AND stage IN (${COMPETITION_STAGES}) AND year IS NOT NULL`,
      params,
    ),
    selectOne(
      db,
      SideRow,
      `SELECT COUNT(*)::integer AS games,
              COALESCE(SUM((winner = blue_team)::integer), 0)::integer AS blue_wins,
              COALESCE(SUM((winner = red_team)::integer), 0)::integer AS red_wins,
              ROUND(AVG(length_s))::integer AS avg_length_s
       FROM v_games
       WHERE league IN (${placeholders}) AND stage IN (${COMPETITION_STAGES})`,
      params,
    ),
    selectOne(
      db,
      SeasonRow,
      `SELECT year, COUNT(*)::integer AS games FROM v_games
       WHERE league IN (${placeholders}) AND stage IN (${COMPETITION_STAGES})
       GROUP BY year HAVING COUNT(*) >= ${META_SEASON_MIN_GAMES}
       ORDER BY year DESC LIMIT 1`,
      params,
    ),
  ]);

  const byLeague = new Map(coverageRows.map((r) => [r.league, r]));

  const members = spec.members.map((name) => {
    const short = LEAGUES.find((l) => l.name === name)?.short ?? name;
    const row = byLeague.get(name);

    return { name, short, games: row?.games ?? 0, ingame: row?.ingame ?? 0 };
  });

  const games = members.reduce((n, m) => n + m.games, 0);
  const ingameGames = members.reduce((n, m) => n + m.ingame, 0);
  const fromYears = coverageRows.flatMap((r) => (r.year_from == null ? [] : [r.year_from]));
  const toYears = coverageRows.flatMap((r) => (r.year_to == null ? [] : [r.year_to]));
  const ingameYears = coverageRows.flatMap((r) => (r.first_ingame == null ? [] : [r.first_ingame]));
  const yearFrom = fromYears.length ? Math.min(...fromYears) : null;
  const yearTo = toYears.length ? Math.max(...toYears) : null;
  const firstIngameYear = ingameYears.length ? Math.min(...ingameYears) : null;
  const mainStageGames = sideRow?.games ?? 0;
  const metaSeason = mainStageGames > 120 ? (latestSeasonRow?.year ?? null) : null;
  const metaGames = metaSeason ? (latestSeasonRow?.games ?? mainStageGames) : mainStageGames;

  return {
    coverage: {
      yearFrom,
      yearTo,
      seasons: seasonsRow?.seasons ?? 0,
      games,
      ingameGames,
      firstIngameYear,
      mainStageGames,
      blueWins: sideRow?.blue_wins ?? 0,
      redWins: sideRow?.red_wins ?? 0,
      avgLengthS: sideRow?.avg_length_s ?? null,
      members,
    },
    metaSeason,
    metaGames,
  };
}

async function buildHub(
  db: Db,
  spec: CompetitionSpec,
  releaseDay: string | null,
  franchises: { team: string; members: string[] }[],
): Promise<{ hub: CompetitionHub; indexEntry: CompetitionIndexEntry }> {
  const { coverage, metaSeason, metaGames } = await queryCompetitionCoverage(db, spec);
  const { yearFrom, yearTo, games, ingameGames } = coverage;
  const bestWinrateMin = bestWinrateMinPicks(metaGames);

  const sinceFr = spec.members.length > 1 ? " depuis 2011" : "";
  const sinceEn = spec.members.length > 1 ? " since 2011" : "";
  const inFr = frenchIn(spec.short);
  const ofFr = frenchOf(spec.short);
  const inEn = englishIn(spec.short);
  const metaScopeFr = metaSeason ? ` ${metaSeason}` : sinceFr;
  const metaScopeEn = metaSeason ? ` ${metaSeason}` : sinceEn;

  const [
    standingsFr,
    standingsEn,
    presenceFr,
    presenceEn,
    mostPickedFr,
    mostBannedFr,
    bestWinrateFr,
    recordsFr,
    recordsEn,
    dragonsFr,
    dragonsEn,
  ] = await Promise.all([
    ask(`Palmarès ${ofFr}${sinceFr}`, "fr"),
    ask(`${spec.short} winners${sinceEn}`, "en"),
    ask(`Champions les plus présents ${inFr}${metaScopeFr}`, "fr"),
    ask(`Most contested champions ${inEn}${metaScopeEn}`, "en"),
    ask(`Champions les plus joués ${inFr}${metaScopeFr}`, "fr"),
    ask(`Champions les plus bannis ${inFr}${metaScopeFr}`, "fr"),
    ask(`Champions avec le meilleur winrate ${inFr}${metaScopeFr} minimum ${bestWinrateMin} picks`, "fr"),
    ask(`Record de kills en une partie ${inFr}${sinceFr}`, "fr"),
    ask(`Most kills in a single game ${inEn}${sinceEn}`, "en"),
    ingameGames > 0 ? ask(`Âmes du dragon ${inFr}${sinceFr}`, "fr") : Promise.resolve(null),
    ingameGames > 0 ? ask(`Dragon souls ${inEn}${sinceEn}`, "en") : Promise.resolve(null),
  ]);

  assertChampionAnswer(presenceFr, spec.slug, "presenceFr");
  assertChampionAnswer(presenceEn, spec.slug, "presenceEn");
  assertChampionAnswer(mostPickedFr, spec.slug, "mostPickedFr");
  assertChampionAnswer(mostBannedFr, spec.slug, "mostBannedFr");
  assertChampionAnswer(bestWinrateFr, spec.slug, "bestWinrateFr");

  if (standingsFr.meta.route !== "tournament_standings" || standingsEn.meta.route !== "tournament_standings") {
    throw new Error(`competitions:build: standings routing failed for ${spec.slug}`);
  }

  if (recordsFr.meta.route !== "game_records" || recordsEn.meta.route !== "game_records") {
    throw new Error(`competitions:build: records routing failed for ${spec.slug}`);
  }

  if (ingameGames > 0 && (dragonsFr?.meta.route !== "dragon_stats" || dragonsEn?.meta.route !== "dragon_stats")) {
    throw new Error(`competitions:build: dragon routing failed for ${spec.slug}`);
  }

  const rawEditions = (standingsFr.table?.rows ?? []).map((row) => ({
    year: asNumber(row[0]) ?? 0,
    tournament: asText(row[1]),
    winner: asText(row[2]),
    runnerUp: asText(row[3]),
  }));

  const leaders = countFranchiseTitles(rawEditions, franchises, standingsFr.icons, standingsFr.iconTones);
  const latestWithWinner = [...rawEditions].reverse().find((e) => e.winner && e.winner !== "—");
  const editions = [...rawEditions].reverse();
  const standingsText = standingsSummary(spec.short, rawEditions, leaders, latestWithWinner?.winner ?? null);

  const championRows = (presenceFr.table?.rows ?? [])
    .slice(0, CHAMPIONS_LIMIT)
    .map((row, i) => parseChampionRow(presenceFr, row, i + 1));

  const championGames = asNumber(presenceFr.meta.totals.games) ?? 0;

  const recordRows = (recordsFr.table?.rows ?? []).slice(0, RECORDS_LIMIT).map((row, i) => {
    const champion = asText(row[2]) || null;

    return {
      rank: asNumber(row[0]) ?? i + 1,
      player: asText(row[1]),
      champion,
      icon: champion ? (recordsFr.icons[champion] ?? null) : null,
      team: asText(row[3]) || null,
      opponent: asText(row[4]) || null,
      event: asText(row[5]),
      kills: asNumber(row[7]) ?? 0,
      kda: asText(row[8]) || null,
      duration: asText(row[9]) || null,
    };
  });

  const dragons =
    dragonsFr && dragonsEn && dragonsFr.meta.route === "dragon_stats" && dragonsFr.table?.rows.length
      ? {
          summary: { fr: dragonsFr.summary, en: dragonsEn.summary },
          total: asNumber(dragonsFr.meta.totals.dragons) ?? 0,
          elder: asNumber(dragonsFr.meta.totals.elder_dragons) ?? 0,
          soulGames: asNumber(dragonsFr.meta.totals.soul_games) ?? 0,
          souls: asNumber(dragonsFr.meta.totals.souls) ?? 0,
          soulWins: asNumber(dragonsFr.meta.totals.soul_wins) ?? 0,
          rows: dragonsFr.table.rows.map((row, i) => {
            const labelFr = asText(row[0]);
            const labelEn = asText(dragonsEn.table?.rows[i]?.[0]) || labelFr;

            return {
              kind: labelEn.toLowerCase(),
              label: { fr: labelFr, en: labelEn },
              icon: dragonsFr.icons[labelFr] ?? dragonsEn.icons[labelEn] ?? null,
              taken: asNumber(row[1]) ?? 0,
              share: asNumber(row[2]) ?? 0,
              souls: asNumber(row[3]),
              soulWins: asNumber(row[4]),
              soulWinrate: asNumber(row[5]),
            };
          }),
        }
      : null;

  const questions = curatedQuestions(spec, metaSeason);
  const shownStandingsSources = standingsFr.sources.slice(-RECENT_STANDINGS_SOURCES);
  const olderStandingsSources = standingsFr.sources.slice(0, -RECENT_STANDINGS_SOURCES).reverse();

  const sources = dedupeSources(
    spec,
    shownStandingsSources,
    [presenceFr.sources, recordsFr.sources],
    [olderStandingsSources, ...(dragonsFr ? [dragonsFr.sources] : [])],
  );

  const hub = CompetitionHub.parse({
    slug: spec.slug,
    releaseDay,
    hasData: games > 0,
    coverage,
    standings: {
      totalEvents: rawEditions.length,
      summary: standingsText,
      leaders,
      editions,
    },
    champions: {
      season: metaSeason,
      games: championGames,
      summary: { fr: presenceFr.summary, en: presenceEn.summary },
      mostPicked: highlightOf(mostPickedFr),
      mostBanned: highlightOf(mostBannedFr),
      bestWinrate: highlightOf(bestWinrateFr, bestWinrateMin),
      rows: championRows,
    },
    records: {
      summary: { fr: recordsFr.summary, en: recordsEn.summary },
      rows: recordRows,
    },
    dragons,
    questions,
    sources,
  });

  const soleLeader = soleTitleLeader(leaders);

  const indexEntry: CompetitionIndexEntry = {
    slug: spec.slug,
    yearFrom,
    yearTo,
    games,
    ingameGames,
    latestChampion: latestWithWinner?.winner ?? null,
    latestYear: latestWithWinner?.year ?? null,
    mostTitlesTeam: soleLeader?.team ?? null,
    mostTitlesCount: soleLeader?.titles ?? 0,
  };

  return { hub, indexEntry };
}

async function main() {
  const started = performance.now();

  rmSync(OUT_DIR, { recursive: true, force: true });
  mkdirSync(OUT_DIR, { recursive: true });

  if (!process.env.DATABASE_URL) {
    let bytes = 0;
    const indexJson = JSON.stringify(fallbackIndex());
    writeFileSync(resolve(OUT_DIR, "index.json"), indexJson);
    bytes += indexJson.length;

    for (const spec of COMPETITIONS) {
      const json = JSON.stringify(fallbackHub(spec));
      writeFileSync(resolve(OUT_DIR, `${spec.slug}.json`), json);
      bytes += json.length;
    }

    console.log(`competitions:build: DATABASE_URL unset, wrote ${COMPETITIONS.length} fallback hubs (${(bytes / 1024).toFixed(1)} KB)`);
    process.exit(0);
  }

  const db = openDb();

  try {
    const built = await selectOne(db, BuiltRow, "SELECT finished_at FROM ingest_runs WHERE kind = 'build' ORDER BY id DESC LIMIT 1");
    const releaseDay = utcDay(built?.finished_at ?? null);
    const franchises = await renamedTeams(db);
    const indexEntries: CompetitionIndexEntry[] = [];
    let bytes = 0;

    for (const spec of COMPETITIONS) {
      const { hub, indexEntry } = await buildHub(db, spec, releaseDay, franchises);
      const json = JSON.stringify(hub);
      writeFileSync(resolve(OUT_DIR, `${spec.slug}.json`), json);
      bytes += json.length;
      indexEntries.push(indexEntry);
    }

    const index = CompetitionIndex.parse({ releaseDay, hasData: true, hubs: indexEntries });
    const indexJson = JSON.stringify(index);
    writeFileSync(resolve(OUT_DIR, "index.json"), indexJson);
    bytes += indexJson.length;

    const seconds = ((performance.now() - started) / 1000).toFixed(2);
    console.log(`competitions:build: ${COMPETITIONS.length} hubs in ${seconds} s, ${(bytes / 1024).toFixed(1)} KB`);
  } finally {
    await db.pool.end();
  }
}

if (import.meta.main) await main();
