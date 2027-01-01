import { describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { LOCALES } from "../src/app/i18n/locales";
import { studyContent } from "../src/app/study/content";
import { parseStudyData, STUDY_DATA_FILE } from "../src/app/study/data";
import { testDb } from "./fixtures/test-db";
import { computeStudy } from "./study/query";

const DATA_MODULE = resolve(import.meta.dirname, "../src/app/study/data.ts");

function runReadStudyData(cwd: string) {
  return Bun.spawnSync(
    [
      process.execPath,
      "-e",
      `import { readStudyData } from ${JSON.stringify(DATA_MODULE)}; console.log(JSON.stringify(readStudyData()));`,
    ],
    { cwd, stderr: "pipe", stdout: "pipe" },
  );
}

describe("computeStudy", () => {
  test("returns zeroed valid study data on an empty database", async () => {
    const db = await testDb();

    try {
      const data = await computeStudy(db);

      expect(data.totalGames).toBe(0);
      expect(data.totalIngameGames).toBe(0);
      expect(data.releaseDay).toBeNull();
      expect(data.side.overall).toEqual({ games: 0, blueWins: 0, redWins: 0 });
      expect(data.side.leagues).toEqual([]);
      expect(data.dragons.souls).toEqual([]);
      expect(data.goldAt15.buckets.every((b) => b.games === 0)).toBe(true);
      expect(data.firstObjectives.every((o) => o.games === 0)).toBe(true);

      for (const locale of LOCALES) {
        const rendered = studyContent(locale, data);
        const html = rendered.sections.map((section) => renderToStaticMarkup(section.body)).join("\n");

        expect(html).not.toContain("entre  et ");
        expect(html).not.toContain("from  to ");
        expect(html).not.toContain("0,0 %");
        expect(html).not.toContain("0,0\u00a0%");
        expect(html).not.toContain("0.0%");
      }
    } finally {
      await db.close();
    }
  });

  test("aggregates side winrates, dragon souls, elder dragons, gold diff @15, first objectives and coverage", async () => {
    const db = await testDb();

    try {
      await db.exec(`
        INSERT INTO leagues (id, name, short_name, region, is_international) VALUES
          (1, 'World Championship', 'Worlds', 'International', 1),
          (2, 'Tencent LoL Pro League', 'LPL', 'China', 0),
          (3, 'LoL EMEA Championship', 'LEC', 'Europe', 0),
          (4, 'LoL Japan League', 'LJL', 'Japan', 0);

        INSERT INTO teams (id, name) VALUES
          (1, 'T1'), (2, 'Gen.G'), (3, 'Bilibili Gaming'), (4, 'G2 Esports');

        INSERT INTO tournaments (id, page, event_page, stage, name, league_id, year) VALUES
          (1, 'Worlds 2024/Main Event', 'Worlds 2024', 'main_event', 'Worlds 2024', 1, 2024),
          (2, 'Worlds 2024/Qualifier', 'Worlds 2024', 'qualifier', 'Worlds 2024 Qualifier', 1, 2024),
          (3, 'LPL 2024 Summer', 'LPL 2024 Summer', 'season', 'LPL 2024 Summer', 2, 2024),
          (4, 'LEC 2024 Spring', 'LEC 2024 Spring', 'playoffs', 'LEC 2024 Spring', 3, 2024),
          (5, 'Worlds 2014/Main Event', 'Worlds 2014', 'main_event', 'Worlds 2014', 1, 2014),
          (6, 'LJL 2024 Spring', 'LJL 2024 Spring', 'season', 'LJL 2024 Spring', 4, 2024),
          (7, 'Worlds 2016/Main Event', 'Worlds 2016', 'main_event', 'Worlds 2016', 1, 2016);

        INSERT INTO games (id, tournament_id, blue_team_id, red_team_id, winner_side, played_at) VALUES
          (1, 1, 1, 2, 1, 1730000000),
          (2, 1, 2, 1, 2, 1730003600),
          (3, 2, 1, 2, 1, 1729000000),
          (4, 3, 3, 4, 1, 1720000000),
          (5, 4, 4, 1, 1, 1712000000),
          (6, 5, 1, 2, 2, 1412000000),
          (7, 6, 1, 4, 1, 1710000000),
          (8, 7, 1, 2, 1, 1453000000),
          (9, 7, 1, 2, 1, 1475000000),
          (10, 1, 1, 2, NULL, 1730007200),
          (11, 1, 1, 2, 1, 1730010800);

        INSERT INTO game_riot (game_id, riot_key, stats_page, json_version, has_timeline, side_swapped) VALUES
          (1, 'r1', 'V5 data:1', 5, 1, 0),
          (2, 'r2', 'V5 data:2', 5, 1, 0),
          (3, 'r3', 'V5 data:3', 5, 1, 0),
          (5, 'r5', 'V5 data:5', 5, 1, 0),
          (6, 'r6', 'V4 data:6', 4, 1, 0),
          (7, 'r7', 'V5 data:7', 5, 1, 0),
          (8, 'r8', 'V4 data:8', 4, 1, 0),
          (9, 'r9', 'V4 data:9', 4, 1, 0),
          (11, 'r11', 'V5 data:11', 5, 1, 0);

        INSERT INTO game_team_stats
          (game_id, side, first_blood, first_tower, first_dragon, first_herald, first_baron, gold_diff_15, elder_dragons, dragon_soul, soul) VALUES
          (1, 1, 1, 1, 1, 1, 1, 2500, 1, 1, 'hextech'),
          (1, 2, 0, 0, 0, 0, 0, -2500, 0, 0, NULL),
          (2, 1, 1, 0, 0, 1, 0, 500, 1, 0, NULL),
          (2, 2, 0, 1, 1, 0, 1, -500, 1, 1, 'infernal'),
          (3, 1, 1, 1, 1, 1, 1, 6000, 1, 1, 'chemtech'),
          (3, 2, 0, 0, 0, 0, 0, -6000, 0, 0, NULL),
          (5, 1, 0, 1, 1, 0, 1, 0, 0, 1, NULL),
          (5, 2, 1, 0, 0, 1, 0, 0, 0, 0, NULL),
          (6, 1, 1, 0, 1, NULL, 0, -5000, 0, NULL, NULL),
          (6, 2, 0, 1, 0, NULL, 1, 5000, 0, NULL, NULL),
          (7, 1, 0, 1, 0, 1, 1, 3500, 0, 0, NULL),
          (7, 2, 1, 0, 1, 0, 0, -3500, 0, 0, NULL),
          (8, 1, 1, 1, 1, 1, 1, 1000, 0, NULL, NULL),
          (8, 2, 0, 0, 0, 0, 0, -1000, 0, NULL, NULL),
          (9, 1, 1, 1, 1, 1, 1, 1500, 0, NULL, NULL),
          (9, 2, 0, 0, 0, 0, 0, -1500, 0, NULL, NULL),
          (11, 1, 0, 1, 0, 0, 1, 4000, 0, 0, NULL),
          (11, 2, 1, 0, 1, 1, 0, -4000, 1, 1, 'infernal');

        INSERT INTO game_dragons (game_id, seq, team_seq, side, kind, time_s) VALUES
          (1, 5, 5, 1, 'elder', 2100),
          (2, 5, 1, 1, 'elder', 2200),
          (2, 6, 5, 2, 'elder', 2600),
          (3, 5, 5, 1, 'elder', 2000),
          (8, 1, 1, 1, NULL, 600),
          (9, 1, 1, 1, 'infernal', 600),
          (11, 5, 5, 2, 'elder', 2150);

        INSERT INTO ingest_runs (kind, started_at, finished_at, schema_version, row_counts, details) VALUES
          ('build', '2026-12-01T05:00:00.000Z', '2026-12-01T05:10:00.000Z', 12, '{}', '{}');
      `);

      const data = await computeStudy(db);

      expect(data.releaseDay).toBe("2026-12-01");
      expect([data.allDbGames, data.allDbIngameGames, data.qualifierGames]).toEqual([11, 9, 1]);
      expect([data.totalGames, data.totalIngameGames]).toEqual([10, 8]);
      expect([data.yearMin, data.yearMax, data.firstIngameYear]).toEqual([2014, 2024, 2014]);

      expect(data.side.overall).toEqual({ games: 9, blueWins: 7, redWins: 2 });
      expect(data.side.leagues).toEqual([
        { short: "Worlds", name: "World Championship", yearMin: 2014, yearMax: 2024, games: 6, blueWins: 4, redWins: 2 },
        { short: "LEC", name: "LoL EMEA Championship", yearMin: 2024, yearMax: 2024, games: 1, blueWins: 1, redWins: 0 },
        { short: "LPL", name: "Tencent LoL Pro League", yearMin: 2024, yearMax: 2024, games: 1, blueWins: 1, redWins: 0 },
      ]);

      expect(data.dragons.soulEligibleGames).toBe(5);
      expect(data.dragons.soulGames).toBe(4);
      expect(data.dragons.soulWins).toBe(3);
      expect(data.dragons.souls).toEqual([
        { kind: "hextech", games: 1, wins: 1 },
        { kind: "infernal", games: 2, wins: 1 },
      ]);
      expect(data.dragons.elder).toEqual({
        timelineGames: 6,
        games: 3,
        firstWins: 1,
        bothSidesGames: 1,
        soleSideGames: 2,
        soleSideWins: 1,
      });

      expect(data.goldAt15.games).toBe(8);
      expect(data.goldAt15.tiedGames).toBe(1);
      expect(data.goldAt15.buckets.reduce((sum, b) => sum + b.games, 0) + data.goldAt15.tiedGames).toBe(data.goldAt15.games);
      expect(data.goldAt15.buckets.find((b) => b.key === "1_999")).toMatchObject({ games: 1, wins: 0 });
      expect(data.goldAt15.buckets.find((b) => b.key === "1000_1999")).toMatchObject({ games: 2, wins: 2 });
      expect(data.goldAt15.buckets.find((b) => b.key === "2000_2999")).toMatchObject({ games: 1, wins: 1 });
      expect(data.goldAt15.buckets.find((b) => b.key === "3000_3999")).toMatchObject({ games: 1, wins: 1 });
      expect(data.goldAt15.buckets.find((b) => b.key === "4000_4999")).toMatchObject({ games: 1, wins: 1 });
      expect(data.goldAt15.buckets.find((b) => b.key === "5000_plus")).toMatchObject({ games: 1, wins: 1 });

      expect(data.firstObjectives).toEqual([
        { key: "first_blood", games: 8, wins: 3 },
        { key: "first_dragon", games: 8, wins: 5 },
        { key: "first_herald", games: 7, wins: 4 },
        { key: "first_tower", games: 8, wins: 8 },
        { key: "first_baron", games: 8, wins: 8 },
      ]);

      expect(data.coverage.lplGames).toBe(1);
      expect(data.coverage.pre2016).toEqual({ games: 1, ingame: 1 });
      expect(data.coverage.from2016NonLpl).toEqual({ games: 8, ingame: 7 });
      expect(data.coverage.eras).toEqual([
        { key: "2011_2013", games: 0, ingame: 0 },
        { key: "2014_2015", games: 1, ingame: 1 },
        { key: "2016_2019", games: 2, ingame: 2 },
        { key: "2020_plus", games: 7, ingame: 5 },
      ]);
      expect(data.coverage.majorLeagues).toEqual([
        { short: "Worlds", name: "World Championship", games: 7, ingame: 6 },
        { short: "LEC", name: "LoL EMEA Championship", games: 1, ingame: 1 },
        { short: "LPL", name: "Tencent LoL Pro League", games: 1, ingame: 0 },
      ]);
      expect(data.coverage.otherLeagues).toEqual({ count: 1, games: 1, ingame: 1 });
    } finally {
      await db.close();
    }
  });

  test("gates 2016 Elder timeline eligibility on numeric patch 6.9+ and never promotes a 2nd Elder past a NULL-side 1st Elder", async () => {
    const db = await testDb();

    try {
      await db.exec(`
        INSERT INTO leagues (id, name, short_name, region, is_international) VALUES
          (1, 'Mid-Season Invitational', 'MSI', 'International', 1),
          (2, 'LoL Champions Korea', 'LCK', 'Korea', 0);

        INSERT INTO teams (id, name) VALUES
          (1, 'T1'), (2, 'Gen.G');

        INSERT INTO tournaments (id, page, event_page, stage, name, league_id, year) VALUES
          (1, 'MSI 2016/Main Event', 'MSI 2016', 'main_event', 'MSI 2016', 1, 2016),
          (2, 'LCK 2016 Summer', 'LCK 2016 Summer', 'season', 'LCK 2016 Summer', 2, 2016),
          (3, 'LCK 2024 Summer', 'LCK 2024 Summer', 'season', 'LCK 2024 Summer', 2, 2024);

        INSERT INTO games (id, tournament_id, blue_team_id, red_team_id, winner_side, patch, played_at) VALUES
          (1, 2, 1, 2, 1, '6.9', 1463000000),
          (2, 1, 1, 2, 1, '6.8', 1463500000),
          (3, 2, 1, 2, 1, '6.10', 1462000000),
          (4, 2, 1, 2, 1, '6.8.1', 1464000000),
          (5, 2, 1, 2, 1, NULL, 1464500000),
          (6, 2, 1, 2, 1, 'unparseable', 1461000000),
          (7, 3, 1, 2, 1, '14.12', 1720000000),
          (8, 3, 1, 2, 2, '14.12', 1720003600);

        INSERT INTO game_riot (game_id, riot_key, stats_page, json_version, has_timeline, side_swapped) VALUES
          (1, 'r1', 'V4 data:1', 4, 1, 0),
          (2, 'r2', 'V4 data:2', 4, 1, 0),
          (3, 'r3', 'V4 data:3', 4, 1, 0),
          (4, 'r4', 'V4 data:4', 4, 1, 0),
          (5, 'r5', 'V4 data:5', 4, 1, 0),
          (6, 'r6', 'V4 data:6', 4, 1, 0),
          (7, 'r7', 'V5 data:7', 5, 1, 0),
          (8, 'r8', 'V5 data:8', 5, 1, 0);

        INSERT INTO game_team_stats (game_id, side, elder_dragons) VALUES
          (1, 1, 0), (1, 2, 0),
          (2, 1, 0), (2, 2, 0),
          (3, 1, 0), (3, 2, 0),
          (4, 1, 0), (4, 2, 0),
          (5, 1, 0), (5, 2, 0),
          (6, 1, 0), (6, 2, 0),
          (7, 1, 1), (7, 2, 0),
          (8, 1, 0), (8, 2, 1);

        INSERT INTO game_dragons (game_id, seq, team_seq, side, kind, time_s) VALUES
          (1, 1, 1, 1, 'infernal', 600),
          (7, 5, NULL, NULL, 'elder', 2100),
          (7, 6, 1, 1, 'elder', 2500),
          (8, 5, 1, 2, 'elder', 2200);
      `);

      const data = await computeStudy(db);

      expect(data.dragons.elder.timelineGames).toBe(5);
      expect(data.dragons.elder.games).toBe(1);
      expect(data.dragons.elder.firstWins).toBe(1);
    } finally {
      await db.close();
    }
  });
});

describe("parseStudyData and readStudyData", () => {
  test("parses valid study JSON and rejects malformed JSON", async () => {
    const db = await testDb();

    try {
      const valid = await computeStudy(db);

      expect(parseStudyData(JSON.stringify(valid))).toEqual(valid);
      expect(() => parseStudyData(JSON.stringify({ broken: true }))).toThrow();
    } finally {
      await db.close();
    }
  });

  test("returns null when the generated file is missing, reads valid JSON, and throws on corrupt JSON", async () => {
    const db = await testDb();
    const dir = mkdtempSync(join(tmpdir(), "farsight-study-test-"));

    try {
      const missing = runReadStudyData(dir);

      expect(missing.exitCode).toBe(0);
      expect(missing.stdout.toString().trim()).toBe("null");

      const valid = await computeStudy(db);
      const target = join(dir, STUDY_DATA_FILE);

      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, JSON.stringify(valid));

      const present = runReadStudyData(dir);

      expect(present.exitCode).toBe(0);
      expect(JSON.parse(present.stdout.toString())).toEqual(valid);

      writeFileSync(target, "{not valid json");

      const corrupt = runReadStudyData(dir);

      expect(corrupt.exitCode).not.toBe(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
      await db.close();
    }
  });

  test("caches parsed StudyData in memory across repeated readStudyData calls", () => {
    const dir = mkdtempSync(join(tmpdir(), "farsight-study-cache-"));

    const sample = {
      built: null,
      releaseDay: null,
      yearMin: null,
      yearMax: null,
      totalGames: 0,
      totalIngameGames: 0,
      allDbGames: 0,
      allDbIngameGames: 0,
      qualifierGames: 0,
      firstIngameYear: null,
      side: { overall: { games: 0, blueWins: 0, redWins: 0 }, leagues: [] },
      dragons: {
        soulEligibleGames: 0,
        soulGames: 0,
        soulWins: 0,
        souls: [],
        elder: { timelineGames: 0, games: 0, firstWins: 0, bothSidesGames: 0, soleSideGames: 0, soleSideWins: 0 },
      },
      goldAt15: { games: 0, tiedGames: 0, buckets: [] },
      firstObjectives: [],
      coverage: {
        lplGames: 0,
        pre2016: { games: 0, ingame: 0 },
        from2016NonLpl: { games: 0, ingame: 0 },
        eras: [],
        majorLeagues: [],
        otherLeagues: { count: 0, games: 0, ingame: 0 },
      },
    };

    try {
      const target = join(dir, STUDY_DATA_FILE);

      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, JSON.stringify(sample));

      const proc = Bun.spawnSync(
        [
          process.execPath,
          "-e",
          `import { rmSync } from "node:fs";
           import { readStudyData } from ${JSON.stringify(DATA_MODULE)};
           const first = readStudyData();
           rmSync(${JSON.stringify(target)});
           const second = readStudyData();
           console.log(JSON.stringify({ sameRef: first === second, nonNull: first !== null }));`,
        ],
        { cwd: dir, stderr: "pipe", stdout: "pipe" },
      );

      expect(proc.exitCode).toBe(0);
      expect(JSON.parse(proc.stdout.toString())).toEqual({ sameRef: true, nonNull: true });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("renders hub links and statistical caveats in both locales without claiming a soul leads", () => {
    const sample = parseStudyData(
      JSON.stringify({
        built: "2027-01-01T05:00:00.000Z",
        releaseDay: "2027-01-01",
        yearMin: 2011,
        yearMax: 2026,
        totalGames: 100,
        totalIngameGames: 80,
        allDbGames: 105,
        allDbIngameGames: 82,
        qualifierGames: 5,
        firstIngameYear: 2014,
        side: {
          overall: { games: 100, blueWins: 53, redWins: 47 },
          leagues: [
            { short: "Worlds", name: "World Championship", yearMin: 2011, yearMax: 2026, games: 60, blueWins: 32, redWins: 28 },
            { short: "LCS", name: "League of Legends Championship Series", yearMin: 2019, yearMax: 2026, games: 40, blueWins: 21, redWins: 19 },
          ],
        },
        dragons: {
          soulEligibleGames: 80,
          soulGames: 40,
          soulWins: 34,
          souls: [
            { kind: "hextech", games: 20, wins: 17 },
            { kind: "infernal", games: 20, wins: 17 },
          ],
          elder: { timelineGames: 80, games: 10, firstWins: 8, bothSidesGames: 1, soleSideGames: 9, soleSideWins: 7 },
        },
        goldAt15: { games: 0, tiedGames: 0, buckets: [] },
        firstObjectives: [],
        coverage: {
          lplGames: 10,
          pre2016: { games: 10, ingame: 2 },
          from2016NonLpl: { games: 80, ingame: 78 },
          eras: [],
          majorLeagues: [
            { short: "Worlds", name: "World Championship", games: 60, ingame: 55 },
            { short: "LCS", name: "League of Legends Championship Series", games: 40, ingame: 25 },
          ],
          otherLeagues: { count: 0, games: 0, ingame: 0 },
        },
      }),
    );

    const frHtml = studyContent("fr", sample).sections.map((s) => renderToStaticMarkup(s.body)).join("\n");
    const enHtml = studyContent("en", sample).sections.map((s) => renderToStaticMarkup(s.body)).join("\n");

    expect(frHtml).toContain('href="/competitions/worlds"');
    expect(frHtml).toContain('href="/competitions/lcs"');
    expect(frHtml).toContain("LTA North");
    expect(frHtml).not.toContain("arrive en tête");
    expect(frHtml).toContain("hextech et chemtech");
    expect(frHtml).toContain("bruit d&#x27;échantillonnage");

    expect(enHtml).toContain('href="/en/competitions/worlds"');
    expect(enHtml).toContain('href="/en/competitions/lcs"');
    expect(enHtml).toContain("LTA North");
    expect(enHtml).not.toContain("leads at");
    expect(enHtml).toContain("Hextech and Chemtech");
    expect(enHtml).toContain("sampling noise");
  });
});
