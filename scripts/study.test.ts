import { describe, expect, test } from "bun:test";
import { parseStudyData } from "../src/app/study/data";
import { testDb } from "./fixtures/test-db";
import { computeStudy } from "./study/query";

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
          (9, 7, 1, 2, 1, 1475000000);

        INSERT INTO game_riot (game_id, riot_key, stats_page, json_version, has_timeline, side_swapped) VALUES
          (1, 'r1', 'V5 data:1', 5, 1, 0),
          (2, 'r2', 'V5 data:2', 5, 1, 0),
          (3, 'r3', 'V5 data:3', 5, 1, 0),
          (5, 'r5', 'V5 data:5', 5, 1, 0),
          (6, 'r6', 'V4 data:6', 4, 1, 0),
          (7, 'r7', 'V5 data:7', 5, 1, 0),
          (8, 'r8', 'V4 data:8', 4, 1, 0),
          (9, 'r9', 'V4 data:9', 4, 1, 0);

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
          (6, 1, 1, 0, 1, NULL, 0, -5200, 0, NULL, NULL),
          (6, 2, 0, 1, 0, NULL, 1, 5200, 0, NULL, NULL),
          (7, 1, 0, 1, 0, 1, 1, 3500, 0, 0, NULL),
          (7, 2, 1, 0, 1, 0, 0, -3500, 0, 0, NULL),
          (8, 1, 1, 1, 1, 1, 1, 1500, 0, NULL, NULL),
          (8, 2, 0, 0, 0, 0, 0, -1500, 0, NULL, NULL),
          (9, 1, 1, 1, 1, 1, 1, 1500, 0, NULL, NULL),
          (9, 2, 0, 0, 0, 0, 0, -1500, 0, NULL, NULL);

        INSERT INTO game_dragons (game_id, seq, team_seq, side, kind, time_s) VALUES
          (1, 5, 5, 1, 'elder', 2100),
          (2, 5, 1, 1, 'elder', 2200),
          (2, 6, 5, 2, 'elder', 2600),
          (3, 5, 5, 1, 'elder', 2000),
          (8, 1, 1, 1, NULL, 600),
          (9, 1, 1, 1, 'infernal', 600);

        INSERT INTO ingest_runs (kind, started_at, finished_at, schema_version, row_counts, details) VALUES
          ('build', '2026-12-01T05:00:00.000Z', '2026-12-01T05:10:00.000Z', 12, '{}', '{}');
      `);

      const data = await computeStudy(db);

      expect(data.releaseDay).toBe("2026-12-01");
      expect([data.allDbGames, data.allDbIngameGames, data.qualifierGames]).toEqual([9, 8, 1]);
      expect([data.totalGames, data.totalIngameGames]).toEqual([8, 7]);
      expect([data.yearMin, data.yearMax, data.firstIngameYear]).toEqual([2014, 2024, 2014]);

      expect(data.side.overall).toEqual({ games: 8, blueWins: 6, redWins: 2 });
      expect(data.side.leagues).toEqual([
        { short: "Worlds", name: "World Championship", yearMin: 2014, yearMax: 2024, games: 5, blueWins: 3, redWins: 2 },
        { short: "LEC", name: "LoL EMEA Championship", yearMin: 2024, yearMax: 2024, games: 1, blueWins: 1, redWins: 0 },
        { short: "LPL", name: "Tencent LoL Pro League", yearMin: 2024, yearMax: 2024, games: 1, blueWins: 1, redWins: 0 },
      ]);

      expect(data.dragons.soulEligibleGames).toBe(4);
      expect(data.dragons.soulGames).toBe(3);
      expect(data.dragons.soulWins).toBe(3);
      expect(data.dragons.souls).toEqual([
        { kind: "hextech", games: 1, wins: 1 },
        { kind: "infernal", games: 1, wins: 1 },
      ]);
      expect(data.dragons.elder).toEqual({
        timelineGames: 5,
        games: 2,
        firstWins: 1,
        bothSidesGames: 1,
        soleSideGames: 1,
        soleSideWins: 1,
      });

      expect(data.goldAt15.games).toBe(7);
      expect(data.goldAt15.tiedGames).toBe(1);
      expect(data.goldAt15.buckets.reduce((sum, b) => sum + b.games, 0) + data.goldAt15.tiedGames).toBe(data.goldAt15.games);
      expect(data.goldAt15.buckets.find((b) => b.key === "1_999")).toMatchObject({ games: 1, wins: 0 });
      expect(data.goldAt15.buckets.find((b) => b.key === "1000_1999")).toMatchObject({ games: 2, wins: 2 });
      expect(data.goldAt15.buckets.find((b) => b.key === "2000_2999")).toMatchObject({ games: 1, wins: 1 });
      expect(data.goldAt15.buckets.find((b) => b.key === "3000_3999")).toMatchObject({ games: 1, wins: 1 });
      expect(data.goldAt15.buckets.find((b) => b.key === "5000_plus")).toMatchObject({ games: 1, wins: 1 });

      expect(data.firstObjectives).toEqual([
        { key: "first_blood", games: 7, wins: 3 },
        { key: "first_dragon", games: 7, wins: 5 },
        { key: "first_herald", games: 6, wins: 4 },
        { key: "first_tower", games: 7, wins: 7 },
        { key: "first_baron", games: 7, wins: 7 },
      ]);

      expect(data.coverage.lplGames).toBe(1);
      expect(data.coverage.pre2016).toEqual({ games: 1, ingame: 1 });
      expect(data.coverage.from2016NonLpl).toEqual({ games: 6, ingame: 6 });
      expect(data.coverage.otherLeagues).toEqual({ count: 1, games: 1, ingame: 1 });
    } finally {
      await db.close();
    }
  });
});

describe("parseStudyData", () => {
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
});
