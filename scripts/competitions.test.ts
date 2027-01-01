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
import { LEAGUES } from "../src/lib/domain/leagues";
import { LOCALES } from "../src/lib/locale";
import { countFranchiseTitles, dedupeSources, sliceAtTieBoundary, soleTitleLeader, standingsSummary } from "./competitions/build";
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

  const indexGraph = JSON.parse(indexRaw)["@graph"];
  const hubGraph = JSON.parse(hubRaw)["@graph"];

  expect(indexGraph.map((n: { "@type": string }) => n["@type"])).toEqual(["WebPage", "BreadcrumbList"]);
  expect(hubGraph.map((n: { "@type": string }) => n["@type"])).toEqual(["WebPage", "BreadcrumbList"]);
  expect(hubGraph[1].itemListElement).toHaveLength(3);
  expect(hubGraph[1].itemListElement[2].item).toBe(`https://askfarsight.com${competitionPath("en", "worlds")}`);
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
    ...Array.from({ length: 2 }, (_, i) => ({ year: 2020 + i, winner: "T1" })),
    ...Array.from({ length: 7 }, (_, i) => ({ year: 2022 + i, winner: "Gen.G" })),
  ];

  const lckLeaders = countFranchiseTitles(lckEditions, franchises, { T1: "t1.png", "Gen.G": "geng.png" }, {});
  const lckSole = soleTitleLeader(lckLeaders);

  expect(lckLeaders[0]).toEqual({ team: "T1", titles: 8, icon: "t1.png", tone: null });
  expect(lckSole?.team).toBe(lckLeaders[0]?.team);
  expect(lckSole?.titles).toBe(8);

  const summary = standingsSummary("LCK", lckEditions, lckLeaders, "Gen.G");

  expect(summary.fr).toContain("T1 (8), Gen.G (7)");
  expect(summary.en).toContain("T1 (8), Gen.G (7)");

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
      ...Array.from({ length: 3 }, () => ({ winner: "LDLC OL" })),
      ...Array.from({ length: 3 }, () => ({ winner: "Misfits Premier" })),
      ...Array.from({ length: 3 }, () => ({ winner: "Team-LDLC" })),
      ...Array.from({ length: 2 }, () => ({ winner: "GamersOrigin" })),
    ],
    franchises,
    {},
    {},
  );

  expect(soleTitleLeader(tiedLeaders)).toBeNull();
  expect(tiedLeaders.map((l) => l.team)).toEqual(["Karmine Corp Blue", "LDLC OL", "Misfits Premier", "Team-LDLC", "GamersOrigin"]);

  const lflSummary = standingsSummary("LFL", [{ year: 2019, winner: "LDLC OL" }, { year: 2026, winner: "Team-LDLC" }], tiedLeaders, "Team-LDLC");

  expect(lflSummary.fr).toContain("Karmine Corp Blue (3), LDLC OL (3), Misfits Premier (3), Team-LDLC (3)");
  expect(lflSummary.en).toContain("Karmine Corp Blue (3), LDLC OL (3), Misfits Premier (3), Team-LDLC (3)");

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
