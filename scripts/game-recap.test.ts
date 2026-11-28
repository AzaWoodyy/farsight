import { afterAll, describe, expect, test } from "bun:test";
import { routeQuestion } from "../src/lib/agent/query";
import { understandQuestion } from "../src/lib/agent/understand";
import { testDb } from "./fixtures/test-db";

const SCHEMA = { v_games: ["game_id", "game_n"] };
const COVERAGE = { league: () => ({ games: 100, ingame: 100 }), player: () => ({ games: 100, ingame: 100 }), team: () => ({ games: 100, ingame: 100 }) };

describe("a game recap is a request, not the player Recap", async () => {
  const db = await testDb();

  await db.exec(`
    INSERT INTO players(id,page) VALUES (1,'Recap'),(2,'Faker');
    INSERT INTO player_aliases VALUES ('recap','Recap',1),('faker','Faker',2);
  `);

  afterAll(() => db.close());

  test.each([
    "Récap de la game 5 de la finale des Worlds 2024",
    "Recap of game 5 of the Worlds 2024 final",
    "récapitulatif de la partie 5 de la finale des Worlds 2024",
    "résumé de la game 5 de la finale des Worlds 2024",
    "game 5 recap of the Worlds 2024 final",
    "Recap of the fifth game of the Worlds 2024 final",
    "Récap de la cinquième game de la finale des Worlds 2024",
  ])("%s", async (q) => {
    const entities = (await understandQuestion(db, q, new Date("2026-11-28")))!.result;

    expect(entities.players).toEqual([]);
    const route = await routeQuestion(q, entities, SCHEMA, COVERAGE);

    expect(route).toMatchObject({
      kind: "tool",
      call: { tool: "game_timeline", input: { league: "World Championship", year: 2024, phase: "final", game: 5 } },
    });
    expect("unread" in route ? route.unread : undefined).toBeUndefined();
  });

  test("a match recap without a game number is not read as one game", async () => {
    const q = "Résumé du match de la finale des Worlds 2024";
    const route = await routeQuestion(q, (await understandQuestion(db, q, new Date("2026-11-28")))!.result, SCHEMA, COVERAGE);

    expect(route.kind === "tool" ? route.call.tool : route.kind).not.toBe("game_timeline");
  });

  test.each([
    "Recap of the last game of the Worlds 2024 final",
    "Récap de la dernière game de la finale des Worlds 2024",
    "Recap of the final game of the Worlds 2024 final",
    "dernière partie de la finale des Worlds 2024",
    "Récap de la dernière manche de la finale des Worlds 2024",
    "Récap de la dernière game d'un BO5 en finale des Worlds 2024",
  ])("%s → the last game of the series", async (q) => {
    const entities = (await understandQuestion(db, q, new Date("2026-11-28")))!.result;
    const route = await routeQuestion(q, entities, SCHEMA, COVERAGE);

    expect(entities.players).toEqual([]);
    expect(route).toMatchObject({ kind: "tool", call: { tool: "game_timeline", input: { league: "World Championship", year: 2024, phase: "final", game: "last" } } });
    expect("unread" in route ? route.unread : undefined).toBeUndefined();
  });

  test("the final game of a team is its last game, not one of a final", async () => {
    const q = "Recap of the final game of Gen.G at Worlds 2024";
    const entities = (await understandQuestion(db, q, new Date("2026-11-28")))!.result;
    const route = await routeQuestion(q, { ...entities, players: [], teams: [{ mention: "Gen.G", team: "Gen.G", members: ["Gen.G"] }] }, SCHEMA, COVERAGE);

    expect(route).toMatchObject({ kind: "tool", call: { tool: "game_timeline", input: { teamA: "Gen.G", phase: null, game: "last" } } });
  });

  test.each(["Worlds 2024 final game 2 recap", "Worlds 2024 final game n°2 recap"])("%s keeps the final and its game number", async (q) => {
    const route = await routeQuestion(q, (await understandQuestion(db, q, new Date("2026-11-28")))!.result, SCHEMA, COVERAGE);

    expect(route).toMatchObject({ kind: "tool", call: { tool: "game_timeline", input: { phase: "final", game: 2 } } });
  });

  test("a year after last game is not a game number", async () => {
    const q = "Gen.G last game 2024 timeline";
    const entities = (await understandQuestion(db, q, new Date("2026-11-28")))!.result;
    const route = await routeQuestion(q, { ...entities, players: [], teams: [{ mention: "Gen.G", team: "Gen.G", members: ["Gen.G"] }] }, SCHEMA, COVERAGE);

    expect(route).toMatchObject({ kind: "tool", call: { tool: "game_timeline", input: { teamA: "Gen.G", game: "last" } } });
  });

  test("a last game without a stage or a recap is not a timeline", async () => {
    const q = "dernière game de Faker";
    const route = await routeQuestion(q, (await understandQuestion(db, q, new Date("2026-11-28")))!.result, SCHEMA, COVERAGE);

    expect(route.kind === "tool" ? route.call.tool : route.kind).not.toBe("game_timeline");
  });

  test.each(["stats de Recap", "Recap aux Worlds", "Recap contre Faker", "Show every game Recap played at Worlds 2024"])("%s keeps the player", async (q) => {
    expect((await understandQuestion(db, q, new Date("2026-11-28")))!.result.players.map((p) => p.player)).toContain("Recap");
  });
});
