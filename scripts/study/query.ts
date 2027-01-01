import { z } from "zod";
import { ERA_KEYS, type EraKey, type GoldBucketKey, SOUL_KINDS, type SoulKind, type StudyData, StudyDataSchema } from "../../src/app/study/data";
import { type Db, selectAll, selectOne } from "../../src/lib/db";
import { utcDay } from "../../src/lib/db/release";

const COMPETITION_STAGES = "'main_event', 'play_in', 'season', 'playoffs'";

const MAJOR_LEAGUES = [
  { short: "Worlds", name: "World Championship" },
  { short: "MSI", name: "Mid-Season Invitational" },
  { short: "LCK", name: "LoL Champions Korea" },
  { short: "LEC", name: "LoL EMEA Championship" },
  { short: "LPL", name: "Tencent LoL Pro League" },
  { short: "LCS", name: "League of Legends Championship Series" },
  { short: "LFL", name: "La Ligue Française" },
] as const;

const MAJOR_LEAGUE_SQL = MAJOR_LEAGUES.map((l) => `'${l.name.replaceAll("'", "''")}'`).join(", ");

const GOLD_BUCKETS: readonly { key: GoldBucketKey; min: number; max: number | null }[] = [
  { key: "1_999", min: 1, max: 999 },
  { key: "1000_1999", min: 1000, max: 1999 },
  { key: "2000_2999", min: 2000, max: 2999 },
  { key: "3000_3999", min: 3000, max: 3999 },
  { key: "4000_4999", min: 4000, max: 4999 },
  { key: "5000_plus", min: 5000, max: null },
];

const BuiltRow = z.object({ finished_at: z.string().nullable() });

const AllDbRow = z.object({
  games: z.number(),
  ingame: z.number(),
  first_ingame_year: z.number().nullable(),
});

const OverallRow = z.object({
  total_games: z.number(),
  ingame_games: z.number(),
  year_min: z.number().nullable(),
  year_max: z.number().nullable(),
  decided: z.number(),
  blue_wins: z.number(),
  red_wins: z.number(),
});

const LeagueSideRow = z.object({
  league: z.string(),
  year_min: z.number(),
  year_max: z.number(),
  total_games: z.number(),
  ingame_games: z.number(),
  decided: z.number(),
  blue_wins: z.number(),
  red_wins: z.number(),
});

const OtherLeagueRow = z.object({
  count: z.number(),
  games: z.number(),
  ingame: z.number(),
});

const SoulSummaryRow = z.object({
  eligible_games: z.number(),
  soul_games: z.number(),
  soul_wins: z.number(),
});

const SoulRow = z.object({
  soul: z.string(),
  games: z.number(),
  wins: z.number(),
});

const ElderFirstRow = z.object({
  games: z.number(),
  wins: z.number(),
});

const ElderSummaryRow = z.object({
  timeline_games: z.number(),
  both_sides_games: z.number(),
  sole_side_games: z.number(),
  sole_side_wins: z.number(),
});

const GoldSummaryRow = z.object({
  games: z.number(),
  tied_games: z.number(),
});

const GoldBucketRow = z.object({
  bucket: z.string(),
  games: z.number(),
  wins: z.number(),
});

const ObjectivesRow = z.object({
  fb_games: z.number(),
  fb_wins: z.number(),
  ft_games: z.number(),
  ft_wins: z.number(),
  fd_games: z.number(),
  fd_wins: z.number(),
  fh_games: z.number(),
  fh_wins: z.number(),
  fbar_games: z.number(),
  fbar_wins: z.number(),
});

const EraRow = z.object({
  era: z.string(),
  games: z.number(),
  ingame: z.number(),
});

const CoverageSummaryRow = z.object({
  lpl_games: z.number(),
  pre2016_games: z.number(),
  pre2016_ingame: z.number(),
  modern_non_lpl_games: z.number(),
  modern_non_lpl_ingame: z.number(),
});

const isSoulKind = (value: string): value is SoulKind => SOUL_KINDS.some((k) => k === value);

const isEraKey = (value: string): value is EraKey => ERA_KEYS.some((k) => k === value);

export async function computeStudy(db: Db): Promise<StudyData> {
  const [
    builtRow,
    allDbRow,
    overallRow,
    leagueRows,
    otherLeaguesRow,
    soulSummaryRow,
    soulRows,
    elderFirstRow,
    elderSummaryRow,
    goldSummaryRow,
    goldBucketRows,
    objectivesRow,
    eraRows,
    coverageSummaryRow,
  ] = await Promise.all([
    selectOne(db, BuiltRow, "SELECT finished_at FROM ingest_runs WHERE kind = 'build' ORDER BY id DESC LIMIT 1"),
    selectOne(
      db,
      AllDbRow,
      `SELECT COALESCE(SUM(games), 0)::integer AS games,
              COALESCE(SUM(ingame_games), 0)::integer AS ingame,
              MIN(CASE WHEN ingame_games > 0 THEN year END)::integer AS first_ingame_year
       FROM v_ingame_coverage`,
    ),
    selectOne(
      db,
      OverallRow,
      `SELECT COUNT(*)::integer AS total_games,
              COALESCE(SUM(has_ingame), 0)::integer AS ingame_games,
              MIN(year)::integer AS year_min,
              MAX(year)::integer AS year_max,
              COUNT(*) FILTER (WHERE winner IS NOT NULL AND blue_team IS NOT NULL AND red_team IS NOT NULL AND blue_team <> red_team)::integer AS decided,
              COUNT(*) FILTER (WHERE winner = blue_team AND blue_team IS NOT NULL AND red_team IS NOT NULL AND blue_team <> red_team)::integer AS blue_wins,
              COUNT(*) FILTER (WHERE winner = red_team AND blue_team IS NOT NULL AND red_team IS NOT NULL AND blue_team <> red_team)::integer AS red_wins
       FROM v_games
       WHERE stage IN (${COMPETITION_STAGES})`,
    ),
    selectAll(
      db,
      LeagueSideRow,
      `SELECT league,
              MIN(year)::integer AS year_min,
              MAX(year)::integer AS year_max,
              COUNT(*)::integer AS total_games,
              COALESCE(SUM(has_ingame), 0)::integer AS ingame_games,
              COUNT(*) FILTER (WHERE winner IS NOT NULL AND blue_team IS NOT NULL AND red_team IS NOT NULL AND blue_team <> red_team)::integer AS decided,
              COUNT(*) FILTER (WHERE winner = blue_team AND blue_team IS NOT NULL AND red_team IS NOT NULL AND blue_team <> red_team)::integer AS blue_wins,
              COUNT(*) FILTER (WHERE winner = red_team AND blue_team IS NOT NULL AND red_team IS NOT NULL AND blue_team <> red_team)::integer AS red_wins
       FROM v_games
       WHERE stage IN (${COMPETITION_STAGES}) AND league IN (${MAJOR_LEAGUE_SQL})
       GROUP BY league`,
    ),
    selectOne(
      db,
      OtherLeagueRow,
      `SELECT COUNT(DISTINCT league)::integer AS count,
              COUNT(*)::integer AS games,
              COALESCE(SUM(has_ingame), 0)::integer AS ingame
       FROM v_games
       WHERE stage IN (${COMPETITION_STAGES}) AND league NOT IN (${MAJOR_LEAGUE_SQL})`,
    ),
    selectOne(
      db,
      SoulSummaryRow,
      `SELECT COUNT(DISTINCT game_id)::integer AS eligible_games,
              COUNT(*) FILTER (WHERE dragon_soul = 1)::integer AS soul_games,
              COALESCE(SUM(win) FILTER (WHERE dragon_soul = 1), 0)::integer AS soul_wins
       FROM v_game_team_stats
       WHERE dragon_soul IS NOT NULL AND win IS NOT NULL AND stage IN (${COMPETITION_STAGES})`,
    ),
    selectAll(
      db,
      SoulRow,
      `SELECT soul, COUNT(*)::integer AS games, COALESCE(SUM(win), 0)::integer AS wins
       FROM v_game_team_stats
       WHERE dragon_soul = 1 AND soul IS NOT NULL AND win IS NOT NULL AND stage IN (${COMPETITION_STAGES})
       GROUP BY soul
       ORDER BY (SUM(win)::double precision / COUNT(*)) DESC, COUNT(*) DESC, soul ASC`,
    ),
    selectOne(
      db,
      ElderFirstRow,
      `WITH first_elder AS (
         SELECT DISTINCT ON (game_id) game_id, side, win
         FROM v_game_dragons
         WHERE dragon = 'elder' AND stage IN (${COMPETITION_STAGES})
         ORDER BY game_id, seq
       )
       SELECT COUNT(*)::integer AS games, COALESCE(SUM(win), 0)::integer AS wins
       FROM first_elder
       WHERE side IS NOT NULL AND win IS NOT NULL`,
    ),
    selectOne(
      db,
      ElderSummaryRow,
      `WITH cutoff AS (
         SELECT MIN(played_at) AS first_at
         FROM v_game_dragons
         WHERE year = 2016 AND dragon IS NOT NULL AND stage IN (${COMPETITION_STAGES})
       ),
       per_game AS (
         SELECT s.game_id,
                MAX(CASE WHEN s.side = 1 THEN s.elder_dragons END) AS blue_elder,
                MAX(CASE WHEN s.side = 2 THEN s.elder_dragons END) AS red_elder,
                MAX(CASE WHEN s.win = 1 THEN s.elder_dragons END) AS win_elder
         FROM v_game_team_stats s
         CROSS JOIN cutoff c
         WHERE s.elder_dragons IS NOT NULL AND s.win IS NOT NULL AND s.stage IN (${COMPETITION_STAGES})
           AND (
             s.year > 2016
             OR (
               s.year = 2016
               AND CASE
                 WHEN s.patch ~ '^[0-9]{1,4}\\.[0-9]{1,4}($|\\.)' THEN
                   SPLIT_PART(s.patch, '.', 1)::integer > 6
                   OR (SPLIT_PART(s.patch, '.', 1)::integer = 6 AND SPLIT_PART(s.patch, '.', 2)::integer >= 9)
                 ELSE
                   s.played_at >= c.first_at
                   OR EXISTS (SELECT 1 FROM v_game_dragons d WHERE d.game_id = s.game_id AND d.dragon IS NOT NULL)
               END
             )
           )
         GROUP BY s.game_id
       )
       SELECT COUNT(*)::integer AS timeline_games,
              COUNT(*) FILTER (WHERE COALESCE(blue_elder, 0) > 0 AND COALESCE(red_elder, 0) > 0)::integer AS both_sides_games,
              COUNT(*) FILTER (WHERE (COALESCE(blue_elder, 0) > 0) <> (COALESCE(red_elder, 0) > 0))::integer AS sole_side_games,
              COUNT(*) FILTER (WHERE (COALESCE(blue_elder, 0) > 0) <> (COALESCE(red_elder, 0) > 0) AND COALESCE(win_elder, 0) > 0)::integer AS sole_side_wins
       FROM per_game`,
    ),
    selectOne(
      db,
      GoldSummaryRow,
      `SELECT COUNT(DISTINCT game_id)::integer AS games,
              COUNT(DISTINCT game_id) FILTER (WHERE gold_diff_15 = 0)::integer AS tied_games
       FROM v_game_team_stats
       WHERE gold_diff_15 IS NOT NULL AND win IS NOT NULL AND stage IN (${COMPETITION_STAGES})`,
    ),
    selectAll(
      db,
      GoldBucketRow,
      `SELECT CASE
                WHEN gold_diff_15 >= 5000 THEN '5000_plus'
                WHEN gold_diff_15 >= 4000 THEN '4000_4999'
                WHEN gold_diff_15 >= 3000 THEN '3000_3999'
                WHEN gold_diff_15 >= 2000 THEN '2000_2999'
                WHEN gold_diff_15 >= 1000 THEN '1000_1999'
                ELSE '1_999'
              END AS bucket,
              COUNT(*)::integer AS games,
              COALESCE(SUM(win), 0)::integer AS wins
       FROM v_game_team_stats
       WHERE gold_diff_15 > 0 AND win IS NOT NULL AND stage IN (${COMPETITION_STAGES})
       GROUP BY 1`,
    ),
    selectOne(
      db,
      ObjectivesRow,
      `SELECT COUNT(*) FILTER (WHERE first_blood = 1)::integer AS fb_games,
              COALESCE(SUM(win) FILTER (WHERE first_blood = 1), 0)::integer AS fb_wins,
              COUNT(*) FILTER (WHERE first_tower = 1)::integer AS ft_games,
              COALESCE(SUM(win) FILTER (WHERE first_tower = 1), 0)::integer AS ft_wins,
              COUNT(*) FILTER (WHERE first_dragon = 1)::integer AS fd_games,
              COALESCE(SUM(win) FILTER (WHERE first_dragon = 1), 0)::integer AS fd_wins,
              COUNT(*) FILTER (WHERE first_herald = 1)::integer AS fh_games,
              COALESCE(SUM(win) FILTER (WHERE first_herald = 1), 0)::integer AS fh_wins,
              COUNT(*) FILTER (WHERE first_baron = 1)::integer AS fbar_games,
              COALESCE(SUM(win) FILTER (WHERE first_baron = 1), 0)::integer AS fbar_wins
       FROM v_game_team_stats
       WHERE win IS NOT NULL AND stage IN (${COMPETITION_STAGES})`,
    ),
    selectAll(
      db,
      EraRow,
      `SELECT CASE
                WHEN year <= 2013 THEN '2011_2013'
                WHEN year <= 2015 THEN '2014_2015'
                WHEN year <= 2019 THEN '2016_2019'
                ELSE '2020_plus'
              END AS era,
              COUNT(*)::integer AS games,
              COALESCE(SUM(has_ingame), 0)::integer AS ingame
       FROM v_games
       WHERE year IS NOT NULL AND stage IN (${COMPETITION_STAGES})
       GROUP BY 1`,
    ),
    selectOne(
      db,
      CoverageSummaryRow,
      `SELECT COUNT(*) FILTER (WHERE league = 'Tencent LoL Pro League')::integer AS lpl_games,
              COUNT(*) FILTER (WHERE year < 2016)::integer AS pre2016_games,
              COALESCE(SUM(has_ingame) FILTER (WHERE year < 2016), 0)::integer AS pre2016_ingame,
              COUNT(*) FILTER (WHERE year >= 2016 AND league <> 'Tencent LoL Pro League')::integer AS modern_non_lpl_games,
              COALESCE(SUM(has_ingame) FILTER (WHERE year >= 2016 AND league <> 'Tencent LoL Pro League'), 0)::integer AS modern_non_lpl_ingame
       FROM v_games
       WHERE stage IN (${COMPETITION_STAGES})`,
    ),
  ]);

  const built = builtRow?.finished_at ?? null;
  const allDbGames = allDbRow?.games ?? 0;
  const allDbIngameGames = allDbRow?.ingame ?? 0;
  const totalGames = overallRow?.total_games ?? 0;
  const totalIngameGames = overallRow?.ingame_games ?? 0;
  const leaguesByName = new Map(leagueRows.map((row) => [row.league, row]));
  const bucketsByKey = new Map(goldBucketRows.map((row) => [row.bucket, row]));
  const erasByKey = new Map(eraRows.flatMap((row) => (isEraKey(row.era) ? [[row.era, row] as const] : [])));

  const sideLeagues = MAJOR_LEAGUES.flatMap((meta) => {
    const row = leaguesByName.get(meta.name);

    if (!row || row.decided === 0) return [];

    return [
      {
        short: meta.short,
        name: meta.name,
        yearMin: row.year_min,
        yearMax: row.year_max,
        games: row.decided,
        blueWins: row.blue_wins,
        redWins: row.red_wins,
      },
    ];
  });

  const majorCoverage = MAJOR_LEAGUES.flatMap((meta) => {
    const row = leaguesByName.get(meta.name);

    if (!row || row.total_games === 0) return [];

    return [{ short: meta.short, name: meta.name, games: row.total_games, ingame: row.ingame_games }];
  });

  const souls = soulRows.flatMap((row) => (isSoulKind(row.soul) ? [{ kind: row.soul, games: row.games, wins: row.wins }] : []));

  const buckets = GOLD_BUCKETS.map((spec) => {
    const row = bucketsByKey.get(spec.key);

    return { key: spec.key, min: spec.min, max: spec.max, games: row?.games ?? 0, wins: row?.wins ?? 0 };
  });

  const eras = ERA_KEYS.map((key) => {
    const row = erasByKey.get(key);

    return { key, games: row?.games ?? 0, ingame: row?.ingame ?? 0 };
  });

  return StudyDataSchema.parse({
    built,
    releaseDay: utcDay(built),
    yearMin: overallRow?.year_min ?? null,
    yearMax: overallRow?.year_max ?? null,
    totalGames,
    totalIngameGames,
    allDbGames,
    allDbIngameGames,
    qualifierGames: Math.max(0, allDbGames - totalGames),
    firstIngameYear: allDbRow?.first_ingame_year ?? null,
    side: {
      overall: {
        games: overallRow?.decided ?? 0,
        blueWins: overallRow?.blue_wins ?? 0,
        redWins: overallRow?.red_wins ?? 0,
      },
      leagues: sideLeagues,
    },
    dragons: {
      soulEligibleGames: soulSummaryRow?.eligible_games ?? 0,
      soulGames: soulSummaryRow?.soul_games ?? 0,
      soulWins: soulSummaryRow?.soul_wins ?? 0,
      souls,
      elder: {
        timelineGames: elderSummaryRow?.timeline_games ?? 0,
        games: elderFirstRow?.games ?? 0,
        firstWins: elderFirstRow?.wins ?? 0,
        bothSidesGames: elderSummaryRow?.both_sides_games ?? 0,
        soleSideGames: elderSummaryRow?.sole_side_games ?? 0,
        soleSideWins: elderSummaryRow?.sole_side_wins ?? 0,
      },
    },
    goldAt15: {
      games: goldSummaryRow?.games ?? 0,
      tiedGames: goldSummaryRow?.tied_games ?? 0,
      buckets,
    },
    firstObjectives: [
      { key: "first_blood", games: objectivesRow?.fb_games ?? 0, wins: objectivesRow?.fb_wins ?? 0 },
      { key: "first_dragon", games: objectivesRow?.fd_games ?? 0, wins: objectivesRow?.fd_wins ?? 0 },
      { key: "first_herald", games: objectivesRow?.fh_games ?? 0, wins: objectivesRow?.fh_wins ?? 0 },
      { key: "first_tower", games: objectivesRow?.ft_games ?? 0, wins: objectivesRow?.ft_wins ?? 0 },
      { key: "first_baron", games: objectivesRow?.fbar_games ?? 0, wins: objectivesRow?.fbar_wins ?? 0 },
    ],
    coverage: {
      lplGames: coverageSummaryRow?.lpl_games ?? 0,
      pre2016: {
        games: coverageSummaryRow?.pre2016_games ?? 0,
        ingame: coverageSummaryRow?.pre2016_ingame ?? 0,
      },
      from2016NonLpl: {
        games: coverageSummaryRow?.modern_non_lpl_games ?? 0,
        ingame: coverageSummaryRow?.modern_non_lpl_ingame ?? 0,
      },
      eras,
      majorLeagues: majorCoverage,
      otherLeagues: {
        count: otherLeaguesRow?.count ?? 0,
        games: otherLeaguesRow?.games ?? 0,
        ingame: otherLeaguesRow?.ingame ?? 0,
      },
    },
  });
}
