import { expect, test } from "bun:test";
import { competitionHubJsonLd, competitionIndexJsonLd } from "../src/app/brand/json-ld";
import {
  COMPETITION_INDEX_META,
  COMPETITION_SLUGS,
  COMPETITIONS,
  competitionForLeague,
  competitionPath,
  competitionPaths,
  competitionSpec,
  curatedQuestions,
} from "../src/app/competitions/catalog";
import { fallbackHub, fallbackIndex, parseCompetitionHub, parseCompetitionIndex } from "../src/app/competitions/schema";
import { routeMetadata } from "../src/app/i18n/metadata";
import type { Answer } from "../src/lib/agent/types";
import type { Db } from "../src/lib/db";
import { LEAGUES } from "../src/lib/domain/leagues";
import { LOCALES } from "../src/lib/locale";
import {
  assertChampionAnswer,
  bestWinrateMinPicks,
  countFranchiseTitles,
  dedupeSources,
  highlightOf,
  parseChampionRow,
  queryCompetitionCoverage,
  sliceAtTieBoundary,
  soleTitleLeader,
  standingsSummary,
} from "./competitions/build";
import { expandPagePaths } from "./pages-without-db";

test("curated competition catalog stays bounded, unique, and mapped to real leagues", () => {
  const leagueNames = new Set<string>(LEAGUES.map((l) => l.name));

  expect(COMPETITIONS.length).toBeGreaterThanOrEqual(8);
  expect(COMPETITIONS.length).toBeLessThanOrEqual(10);
  expect(new Set(COMPETITION_SLUGS).size).toBe(COMPETITIONS.length);

  for (const spec of COMPETITIONS) {
    expect(spec.slug).toMatch(/^[a-z0-9-]+$/);
    expect(competitionSpec(spec.slug)).toBe(spec);
    expect(leagueNames.has(spec.league)).toBe(true);
    expect(spec.members.length).toBeGreaterThanOrEqual(1);

    for (const member of spec.members) {
      expect(leagueNames.has(member)).toBe(true);
      expect(competitionForLeague(member)?.slug).toBe(spec.slug);
    }

    for (const locale of LOCALES) {
      expect(spec.heading[locale]).toContain("LoL");
      expect(spec.metaTitle[locale].length).toBeGreaterThan(10);
      expect(spec.metaDescription[locale].length).toBeLessThan(150);
      expect(curatedQuestions(spec, 2026)[locale]).toHaveLength(5);
    }
  }

  expect(competitionForLeague("LoL The Champions")?.slug).toBe("lck");
  expect(competitionForLeague("Europe League Championship Series")?.slug).toBe("lec");
  expect(competitionForLeague("North America League Championship Series")?.slug).toBe("lcs");
  expect(competitionForLeague("European Masters")?.slug).toBe("emea-masters");
  expect(competitionForLeague("Tencent LoL Pro League")?.hasRiotData).toBe(false);
  expect(competitionSpec("unknown")).toBeUndefined();

  for (const locale of LOCALES) {
    expect(COMPETITION_INDEX_META[locale].description.length).toBeLessThan(150);
  }
});

test("fallback competition payloads round-trip through the strict Zod parsers", () => {
  const index = parseCompetitionIndex(JSON.stringify(fallbackIndex()));

  expect(index.hasData).toBe(false);
  expect(index.hubs.map((h) => h.slug)).toEqual([...COMPETITION_SLUGS]);

  for (const spec of COMPETITIONS) {
    const hub = parseCompetitionHub(JSON.stringify(fallbackHub(spec)));

    expect(hub.slug).toBe(spec.slug);
    expect(hub.hasData).toBe(false);
    expect(hub.questions.fr).toHaveLength(5);
    expect(hub.questions.en).toHaveLength(5);
    expect(hub.sources.length).toBeGreaterThanOrEqual(1);
  }
});

test("competition routes emit reciprocal hreflang, self-canonical, and WebPage + BreadcrumbList JSON-LD", () => {
  const worlds = competitionSpec("worlds")!;
  const frMeta = routeMetadata("fr", competitionPaths("worlds"), { title: worlds.metaTitle.fr, description: worlds.metaDescription.fr });
  const enMeta = routeMetadata("en", competitionPaths("worlds"), { title: worlds.metaTitle.en, description: worlds.metaDescription.en });

  expect(frMeta.alternates).toEqual({
    canonical: "/competitions/worlds",
    languages: { fr: "/competitions/worlds", en: "/en/competitions/worlds", "x-default": "/en/competitions/worlds" },
  });
  expect(enMeta.alternates).toEqual({
    canonical: "/en/competitions/worlds",
    languages: { fr: "/competitions/worlds", en: "/en/competitions/worlds", "x-default": "/en/competitions/worlds" },
  });
  expect(frMeta.openGraph).not.toHaveProperty("images");
  expect(enMeta.twitter).not.toHaveProperty("images");

  const withImages = routeMetadata(
    "en",
    competitionPaths("worlds"),
    { title: worlds.metaTitle.en, description: worlds.metaDescription.en },
    {
      openGraph: { images: [{ url: "https://askfarsight.com/en/opengraph-image" }] },
      twitter: { images: [{ url: "https://askfarsight.com/en/opengraph-image" }] },
    },
  );

  expect(withImages.openGraph).toHaveProperty("images");
  expect(withImages.twitter).toHaveProperty("images");

  const indexRaw = competitionIndexJsonLd("fr");
  const hubRaw = competitionHubJsonLd("en", worlds);

  expect(indexRaw).not.toContain("<");
  expect(hubRaw).not.toContain("<");
  expect(indexRaw).not.toContain("dateModified");
  expect(hubRaw).not.toContain("dateModified");
  expect(indexRaw).not.toContain("#app-");
  expect(hubRaw).not.toContain("#app-");

  const indexGraph = JSON.parse(indexRaw)["@graph"];
  const hubGraph = JSON.parse(hubRaw)["@graph"];

  expect(indexGraph.map((n: { "@type": string }) => n["@type"])).toEqual(["WebPage", "BreadcrumbList"]);
  expect(indexGraph[0].about).toEqual({ "@type": "VideoGame", name: "League of Legends", alternateName: "LoL" });
  expect(hubGraph.map((n: { "@type": string }) => n["@type"])).toEqual(["WebPage", "BreadcrumbList"]);
  expect(hubGraph[0].about).toEqual([
    {
      "@type": "Thing",
      name: worlds.name.en,
      alternateName: worlds.short,
      sameAs: "https://lol.fandom.com/wiki/World_Championship",
    },
    { "@type": "VideoGame", name: "League of Legends", alternateName: "LoL" },
  ]);
  expect(hubGraph[1].itemListElement).toHaveLength(3);
  expect(hubGraph[1].itemListElement[2].item).toBe(`https://askfarsight.com${competitionPath("en", "worlds")}`);

  const datedIndex = JSON.parse(competitionIndexJsonLd("fr", "2027-01-01"))["@graph"];
  const datedHub = JSON.parse(competitionHubJsonLd("en", worlds, "2027-01-01"))["@graph"];

  expect(datedIndex[0].dateModified).toBe("2027-01-01");
  expect(datedHub[0].dateModified).toBe("2027-01-01");
  expect(competitionIndexJsonLd("fr", null)).not.toContain("dateModified");
  expect(competitionHubJsonLd("en", worlds, null)).not.toContain("dateModified");
});

test("expandPagePaths expands prerendered dynamic routes and rejects unexpanded dynamic routes", () => {
  const routes = {
    "/(fr)/page": "/",
    "/(fr)/competitions/page": "/competitions",
    "/(fr)/competitions/[slug]/page": "/competitions/[slug]",
    "/en/competitions/[slug]/page": "/en/competitions/[slug]",
    "/api/ask/route": "/api/ask",
    "/_not-found/page": "/_not-found",
  };

  const prerenderRoutes = {
    "/": { srcRoute: "/" },
    "/competitions/worlds": { srcRoute: "/competitions/[slug]" },
    "/competitions/lpl": { srcRoute: "/competitions/[slug]" },
    "/en/competitions/worlds": { srcRoute: "/en/competitions/[slug]" },
  };

  expect(expandPagePaths(routes, prerenderRoutes)).toEqual([
    "/",
    "/competitions",
    "/competitions/lpl",
    "/competitions/worlds",
    "/en/competitions/worlds",
  ]);

  expect(() => expandPagePaths({ "/(fr)/competitions/[slug]/page": "/competitions/[slug]" }, {})).toThrow(
    "has no prerendered paths",
  );
});

test("dedupeSources keeps references, all displayed standings, meta, and records ahead of a 12-page dragon tail", () => {
  const shownStandings = Array.from({ length: 12 }, (_, i) => ({
    label: `Leaguepedia — Event ${2015 + i}`,
    url: `https://lol.fandom.com/wiki/Event_${2015 + i}`,
  }));

  const dragonTail = [
    ...Array.from({ length: 12 }, (_, i) => ({
      label: `Leaguepedia — Old Dragon ${2014 + i}`,
      url: `https://lol.fandom.com/wiki/Old_Dragon_${2014 + i}`,
    })),
    { label: "Leaguepedia — PostgameJsonMetadata", url: "https://lol.fandom.com/wiki/Special:CargoTables/PostgameJsonMetadata" },
  ];

  const sources = dedupeSources(
    { wikiPage: "LCS" },
    shownStandings,
    [
      [
        { label: "Leaguepedia — LCS 2026", url: "https://lol.fandom.com/wiki/LCS_2026" },
        { label: "Riot Data Dragon — champions", url: "https://ddragon.leagueoflegends.com/api/versions.json" },
      ],
      [{ label: "Leaguepedia — Jensen", url: "https://lol.fandom.com/wiki/Jensen" }],
    ],
    [dragonTail],
  );

  const urls = sources.map((s) => s.url);

  expect(urls).toContain("https://lol.fandom.com/wiki/LCS");
  expect(urls).toContain("https://lol.fandom.com/wiki/LCS_2026");
  expect(urls).toContain("https://ddragon.leagueoflegends.com/api/versions.json");
  expect(urls).toContain("https://lol.fandom.com/wiki/Jensen");
  expect(urls).toContain("https://lol.fandom.com/wiki/Special:CargoTables/PostgameJsonMetadata");

  for (const standing of shownStandings) expect(urls).toContain(standing.url);
  expect(urls.indexOf("https://lol.fandom.com/wiki/Event_2026")).toBeLessThan(urls.indexOf("https://lol.fandom.com/wiki/Old_Dragon_2014"));
});

test("countFranchiseTitles, soleTitleLeader, and standingsSummary stay consistent across index and hub", () => {
  expect(soleTitleLeader([])).toBeNull();
  expect(soleTitleLeader([{ team: "Fnatic", titles: 3 }, { team: "G2 Esports", titles: 3 }])).toBeNull();

  const franchises = [{ team: "T1", members: ["T1", "SK Telecom T1"] }];

  const lckEditions = [
    ...Array.from({ length: 6 }, (_, i) => ({ year: 2013 + i, winner: "SK Telecom T1" })),
    { year: 2013, winner: "SK Telecom T1 2" },
    { year: 2014, winner: "SK Telecom T1 K" },
    ...Array.from({ length: 2 }, (_, i) => ({ year: 2020 + i, winner: "T1" })),
    ...Array.from({ length: 7 }, (_, i) => ({ year: 2022 + i, winner: "Gen.G" })),
  ];

  const lckLeaders = countFranchiseTitles(lckEditions, franchises, { T1: "t1.png", "Gen.G": "geng.png" }, {});
  const lckSole = soleTitleLeader(lckLeaders);

  expect(lckLeaders[0]).toEqual({ team: "T1", titles: 10, icon: "t1.png", tone: null });
  expect(lckSole?.team).toBe(lckLeaders[0]?.team);
  expect(lckSole?.titles).toBe(10);

  const summary = standingsSummary("LCK", lckEditions, lckLeaders, "Gen.G");

  expect(summary.fr).toContain("T1 (10), Gen.G (7)");
  expect(summary.en).toContain("T1 (10), Gen.G (7)");

  const lflEditions = [
    ...Array.from({ length: 3 }, (_, i) => ({ year: 2019 + i, winner: "Team-LDLC" })),
    ...Array.from({ length: 3 }, (_, i) => ({ year: 2022 + i, winner: "LDLC OL" })),
    ...Array.from({ length: 3 }, (_, i) => ({ year: 2024 + i, winner: "Karmine Corp Blue" })),
    ...Array.from({ length: 3 }, (_, i) => ({ year: 2020 + i, winner: "Misfits Premier" })),
    ...Array.from({ length: 2 }, (_, i) => ({ year: 2019 + i, winner: "GamersOrigin" })),
  ];

  const lflLeaders = countFranchiseTitles(lflEditions, franchises, { "Team-LDLC": "ldlc.png" }, {});

  expect(lflLeaders[0]).toEqual({ team: "LDLC OL", titles: 6, icon: "ldlc.png", tone: null });
  expect(soleTitleLeader(lflLeaders)?.team).toBe("LDLC OL");
  expect(soleTitleLeader(lflLeaders)?.titles).toBe(6);

  const lflSummary = standingsSummary("LFL", lflEditions, lflLeaders, "Karmine Corp Blue");

  expect(lflSummary.fr).toContain("Plus titrés : LDLC OL (6), Karmine Corp Blue (3), Misfits Premier (3).");
  expect(lflSummary.en).toContain("Most titles: LDLC OL (6), Karmine Corp Blue (3), Misfits Premier (3).");

  const worldsLeaders = countFranchiseTitles(
    [
      ...Array.from({ length: 3 }, () => ({ winner: "SK Telecom T1" })),
      ...Array.from({ length: 3 }, () => ({ winner: "T1" })),
      { winner: "Gen.G" },
    ],
    franchises,
    { "SK Telecom T1": "skt.png" },
    {},
  );

  expect(worldsLeaders[0]).toEqual({ team: "T1", titles: 6, icon: "skt.png", tone: null });
  expect(soleTitleLeader(worldsLeaders)?.team).toBe(worldsLeaders[0]?.team);

  const tiedLeaders = countFranchiseTitles(
    [
      ...Array.from({ length: 3 }, () => ({ winner: "Karmine Corp Blue" })),
      ...Array.from({ length: 3 }, () => ({ winner: "Misfits Premier" })),
      ...Array.from({ length: 3 }, () => ({ winner: "Vitality.Bee" })),
      ...Array.from({ length: 3 }, () => ({ winner: "BK ROG Esports" })),
      ...Array.from({ length: 2 }, () => ({ winner: "GamersOrigin" })),
    ],
    franchises,
    {},
    {},
  );

  expect(soleTitleLeader(tiedLeaders)).toBeNull();
  expect(tiedLeaders.map((l) => l.team)).toEqual(["BK ROG Esports", "Karmine Corp Blue", "Misfits Premier", "Vitality.Bee", "GamersOrigin"]);

  const tiedSummary = standingsSummary("LFL", [{ year: 2019, winner: "Misfits Premier" }, { year: 2026, winner: "Vitality.Bee" }], tiedLeaders, "Vitality.Bee");

  expect(tiedSummary.fr).toContain("BK ROG Esports (3), Karmine Corp Blue (3), Misfits Premier (3), Vitality.Bee (3)");
  expect(tiedSummary.en).toContain("BK ROG Esports (3), Karmine Corp Blue (3), Misfits Premier (3), Vitality.Bee (3)");

  const worldsDominant = countFranchiseTitles(
    [
      ...Array.from({ length: 6 }, () => ({ winner: "T1" })),
      { winner: "Bilibili Gaming" },
      { winner: "Dplus Kia" },
      { winner: "DRX" },
      { winner: "EDward Gaming" },
      { winner: "Fnatic" },
    ],
    franchises,
    { T1: "t1.png" },
    {},
  );

  expect(worldsDominant.map((l) => l.team)).toEqual(["T1"]);

  const worldsSummary = standingsSummary("Worlds", [{ year: 2011, winner: "Fnatic" }, { year: 2026, winner: "T1" }], worldsDominant, "T1");

  expect(worldsSummary.fr).toContain("Plus titré : T1 (6).");
  expect(worldsSummary.en).toContain("Most titles: T1 (6).");

  expect(
    sliceAtTieBoundary(
      [
        { team: "RNG", titles: 3 },
        { team: "Gen.G", titles: 2 },
        { team: "T1", titles: 2 },
        { team: "EDG", titles: 1 },
        { team: "G2", titles: 1 },
        { team: "JDG", titles: 1 },
      ],
      3,
    ).map((l) => l.team),
  ).toEqual(["RNG", "Gen.G", "T1"]);
});

function stubAnswer(overrides: Partial<Answer> & { route?: Answer["meta"]["route"] } = {}): Answer {
  const { route = "champion_ranking", ...rest } = overrides;

  return {
    title: "Test",
    summary: "Summary",
    rows: [],
    table: {
      columns: ["rank", "champion", "picks", "bans", "presence", "winrate", "kda"],
      rows: [[1, "Azir", 42, 18, 60, 54.8, 4.12]],
    },
    timeline: null,
    scoreboard: null,
    versus: null,
    teams: null,
    roster: null,
    champion: null,
    pool: null,
    runes: null,
    series: null,
    icons: { Azir: "azir.png" },
    iconTones: {},
    teamLeagues: {},
    profiles: [],
    sources: [],
    followUps: [],
    notes: [],
    meta: {
      route,
      sqlAvailable: false,
      input: null,
      players: [],
      teams: [],
      champion: null,
      league: null,
      rowCount: 1,
      totals: {},
      ambiguities: [],
      attempts: 1,
      unread: [],
      empty: null,
    },
    ...rest,
  };
}

test("champion answer guards reject wrong routes and missing champion columns", () => {
  const valid = stubAnswer();

  expect(() => assertChampionAnswer(valid, "worlds", "presenceFr")).not.toThrow();
  expect(parseChampionRow(valid, valid.table!.rows[0]!, 1)).toEqual({
    rank: 1,
    champion: "Azir",
    icon: "azir.png",
    picks: 42,
    bans: 18,
    presence: 60,
    winrate: 54.8,
    kda: 4.12,
  });
  expect(highlightOf(valid)).toEqual({
    champion: "Azir",
    icon: "azir.png",
    picks: 42,
    bans: 18,
    presence: 60,
    winrate: 54.8,
  });

  const thinThenQualified = stubAnswer({
    table: {
      columns: ["rank", "champion", "picks", "bans", "presence", "winrate", "kda"],
      rows: [
        [1, "Gwen", 3, 2, 5.1, 100, 6.2],
        [2, "Orianna", 14, 10, 24.5, 71.4, 4.8],
      ],
    },
    icons: { Gwen: "gwen.png", Orianna: "orianna.png" },
  });

  expect(highlightOf(thinThenQualified, 10)).toEqual({
    champion: "Orianna",
    icon: "orianna.png",
    picks: 14,
    bans: 10,
    presence: 24.5,
    winrate: 71.4,
  });
  expect(highlightOf(thinThenQualified, 20)).toBeNull();
  expect(bestWinrateMinPicks(98)).toBe(10);
  expect(bestWinrateMinPicks(482)).toBe(10);
  expect(bestWinrateMinPicks(501)).toBe(11);
  expect(bestWinrateMinPicks(675)).toBe(14);

  const emptyValid = stubAnswer({ table: { columns: ["rank", "champion", "picks", "bans", "presence", "winrate", "kda"], rows: [] } });

  expect(() => assertChampionAnswer(emptyValid, "worlds", "bestWinrateFr")).not.toThrow();
  expect(highlightOf(emptyValid)).toBeNull();

  const wrongRoute = stubAnswer({ route: "sql" });

  expect(() => assertChampionAnswer(wrongRoute, "worlds", "mostPickedFr")).toThrow("mostPickedFr");

  const missingCol = stubAnswer({ table: { columns: ["rank", "player", "kills"], rows: [[1, "Faker", 10]] } });

  expect(() => assertChampionAnswer(missingCol, "worlds", "mostBannedFr")).toThrow("mostBannedFr");
  expect(() => parseChampionRow(missingCol, missingCol.table!.rows[0]!, 1)).toThrow('missing "champion" column');
  expect(() => highlightOf(missingCol)).toThrow('missing "champion" column');

  const noTable = stubAnswer({ table: null });

  expect(() => assertChampionAnswer(noTable, "worlds", "presenceEn")).toThrow("presenceEn");
  expect(() => highlightOf(noTable)).toThrow('missing "champion" column');
});

test("queryCompetitionCoverage filters coverage, seasons, and Riot counts to main competition stages", async () => {
  const queries: string[] = [];

  const mockDb = {
    // SAFETY: queryCompetitionCoverage only invokes db.query and never reads db.pool.
    pool: {} as Db["pool"],
    query: async (sql: string) => {
      queries.push(sql);

      if (sql.includes("GROUP BY league")) {
        return [
          { league: "LoL The Champions", games: 400, ingame: 0, year_from: 2012, year_to: 2015, first_ingame: null },
          { league: "LoL Champions Korea", games: 2100, ingame: 1900, year_from: 2016, year_to: 2026, first_ingame: 2016 },
        ];
      }

      if (sql.includes("COUNT(DISTINCT year)")) return [{ seasons: 15 }];

      if (sql.includes("blue_wins")) return [{ games: 2500, blue_wins: 1325, red_wins: 1175, avg_length_s: 1950 }];

      if (sql.includes("HAVING COUNT(*)")) return [{ year: 2026, games: 520 }];

      return [];
    },
  } satisfies Db;

  const lck = competitionSpec("lck")!;
  const result = await queryCompetitionCoverage(mockDb, lck);

  expect(queries).toHaveLength(4);

  for (const sql of queries) {
    expect(sql).toContain("FROM v_games");
    expect(sql).not.toContain("v_ingame_coverage");
    expect(sql).toContain("stage IN ('main_event', 'play_in', 'season', 'playoffs')");
  }

  expect(result.coverage).toEqual({
    yearFrom: 2012,
    yearTo: 2026,
    seasons: 15,
    games: 2500,
    ingameGames: 1900,
    firstIngameYear: 2016,
    mainStageGames: 2500,
    blueWins: 1325,
    redWins: 1175,
    avgLengthS: 1950,
    members: [
      { name: "LoL The Champions", short: "OGN Champions", games: 400, ingame: 0 },
      { name: "LoL Champions Korea", short: "LCK", games: 2100, ingame: 1900 },
    ],
  });
  expect(result.metaSeason).toBe(2026);
  expect(result.metaGames).toBe(520);
});
