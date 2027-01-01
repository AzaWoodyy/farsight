import { expect, mock, test } from "bun:test";
import { MockLanguageModelV4 } from "ai/test";
import * as llm from "../src/lib/agent/llm";
import { withLocale } from "../src/lib/agent/messages";
import { buildQuery, routeQuestion, toolPlan } from "../src/lib/agent/query";
import { execute } from "../src/lib/agent/run";
import { bindTool } from "../src/lib/agent/tools";
import type { Entities } from "../src/lib/agent/types";
import { readSchema } from "../src/lib/db";
import { LEAGUES } from "../src/lib/domain/leagues";
import type { Locale } from "../src/lib/locale";
import { testDb, type TestDb } from "./fixtures/test-db";

const WORLDS = "World Championship";
const LCK = "LoL Champions Korea";
const COVERAGE = { league: () => ({ games: 1, ingame: 1 }), player: () => ({ games: 1, ingame: 1 }), team: () => ({ games: 1, ingame: 1 }) };

async function seed(db: TestDb) {
  for (const [id, name] of [[1, WORLDS], [2, LCK]] as const) {
    const league = LEAGUES.find((l) => l.name === name)!;

    await db.run("INSERT INTO leagues VALUES(?,?,?,?,?)", id, league.name, league.short, league.region, +league.international);
  }

  await db.exec(`
    INSERT INTO tournaments(id,page,event_page,stage,name,league_id,year) VALUES
      (1,'2022 Season World Championship/Main Event','2022 Season World Championship','main_event','Worlds 2022',1,2022),
      (2,'LCK/2022 Season/Spring Season','LCK/2022 Season/Spring Season','season','LCK Spring 2022',2,2022),
      (3,'LCK/2023 Season/Spring Season','LCK/2023 Season/Spring Season','season','LCK Spring 2023',2,2023);
    INSERT INTO teams(id,name) VALUES(1,'T1'),(2,'Gen.G');
    INSERT INTO players(id,page,ign) VALUES(1,'Faker','Faker'),(2,'Chovy','Chovy');
    INSERT INTO champions(id,name) VALUES(1,'Akshan'),(2,'Azir');
    INSERT INTO games(id,tournament_id,blue_team_id,red_team_id,winner_side,length_s,played_at) VALUES
      (1,1,1,2,1,1800,1665000000),(2,2,1,2,1,1800,1645000000),(3,3,1,2,2,1800,1675000000);
    INSERT INTO game_players(game_id,player_id,team_id,side,role,champion_id,win,kills,deaths,assists) VALUES
      (1,1,1,1,'Mid',2,1,3,0,4),(2,1,1,1,'Mid',1,1,5,1,6),(2,2,2,2,'Mid',2,0,1,3,2),(3,1,1,1,'Mid',1,0,2,4,1);
  `);
}

const about = (champion: string, extra: Partial<Entities> = {}): Entities => ({
  players: [], teams: [], champion: { mention: champion, champion }, unresolved: [], league: null, leagueShort: null, leagueMention: null, yearFrom: null, yearTo: null, split: null, outOfScope: null,
  ...extra,
});

const AT_WORLDS = { league: WORLDS, leagueShort: "Worlds", leagueMention: "Worlds" } as const;

async function ask(question: string, entities: Entities, locale: Locale = "fr") {
  const db = await testDb();

  try {
    await seed(db);

    return await withLocale(locale, async () => {
      const route = await routeQuestion(question, entities, await readSchema(db), COVERAGE);

      if (route.kind !== "tool") throw new Error(`routed to ${route.kind}`);
      const notes = [...route.notes];
      const done = await execute(db, question, entities, toolPlan(await bindTool(db, route.call), 1), () => {}, notes);
      const answer = done.rows.length ? await done.plan.tool!.format(db, done.rows) : null;

      return { ...done, notes, answer };
    });
  } finally {
    await db.close();
  }
}

test("a champion never seen at Worlds is shown over every competition when the question names none", async () => {
  const out = await ask("akshan", about("Akshan"));

  expect(out.problem).toBeNull();
  expect(out.plan.relaxed).toEqual(["league"]);
  expect(out.plan.tool?.call.input).toMatchObject({ champion: "Akshan", league: null });
  expect(out.notes).toEqual([
    "Aucune compétition précisée : recherche sur les Worlds.",
    "Akshan n'a été ni pické ni banni aux Worlds (qualifications exclues) : affichage de toutes les compétitions.",
  ]);
  expect(out.answer).toMatchObject({ title: "Akshan — toutes compétitions", totals: { picks: 2, wins: 1, games: 3, events: 2 } });
  expect(out.answer?.facts).toStartWith("Akshan toutes compétitions confondues (2022–2023) : 2 picks et 0 bans sur les 3 parties du périmètre");
  expect(out.answer?.followUps).toContain("Résultats de Faker");
});

test("the same in English", async () => {
  const out = await ask("akshan", about("Akshan"), "en");

  expect(out.notes).toEqual([
    "No competition given: search over Worlds.",
    "Akshan was neither picked nor banned at Worlds (qualifiers excluded): showing all competitions.",
  ]);
  expect(out.answer?.title).toBe("Akshan — all competitions");
  expect(out.answer?.facts).toStartWith("Akshan across all competitions (2022–2023): 2 picks and 0 bans over the 3 games of the scope");
  expect(out.answer?.followUps).toContain("Faker's results");
});

test("the year of the question is kept when the default competition is dropped", async () => {
  const out = await ask("Akshan 2022", about("Akshan", { yearFrom: 2022, yearTo: 2022 }));

  expect(out.plan.tool?.call.input).toMatchObject({ league: null, yearFrom: 2022, yearTo: 2022 });
  expect(out.notes.at(-1)).toBe("Akshan n'a été ni pické ni banni aux Worlds en 2022 (qualifications exclues) : affichage de toutes les compétitions.");
  expect(out.answer?.totals).toMatchObject({ picks: 1, events: 1 });
});

test("a competition the question names is never widened", async () => {
  const out = await ask("Akshan aux Worlds", about("Akshan", AT_WORLDS));

  expect(out.rows).toEqual([]);
  expect(out.plan.relaxed).toEqual([]);
  expect(out.empty?.summary).toBe("Aucune partie d'Akshan aux Worlds dans la base.");
});

test("a champion played at Worlds keeps the Worlds by default", async () => {
  const out = await ask("Azir", about("Azir"));

  expect(out.plan.attempt).toBe(1);
  expect(out.plan.tool?.call.input).toMatchObject({ league: WORLDS });
  expect(out.notes).toEqual(["Aucune compétition précisée : recherche sur les Worlds."]);
  expect(out.answer).toMatchObject({ title: "Azir — Worlds", totals: { picks: 1, games: 1 } });
});

test.each([[null, []], [WORLDS, ["Aucune compétition précisée : recherche sur les Worlds."]]])("the note on the default competition follows the competition the model picks (%p)", async (league, notes) => {
  const model = new MockLanguageModelV4({
    doGenerate: async () => ({
      content: [{ type: "tool-call", toolCallId: "1", toolName: "champion_event_stats", input: JSON.stringify({ champion: "Akshan", league, yearFrom: null, yearTo: null, focus: null }) }],
      finishReason: { unified: "tool-calls", raw: "tool_calls" },
      usage: { inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 1, text: 1, reasoning: 0 } },
      warnings: [],
    }),
  });

  const real = { ...llm };

  await mock.module("../src/lib/agent/llm", () => ({ ...real, getLlm: () => ({ model, id: "mock" }) }));
  const db = await testDb();

  try {
    await seed(db);
    const entities = about("Akshan");
    const route = await routeQuestion("akshan", entities, await readSchema(db), COVERAGE);

    if (route.kind !== "tool") throw new Error(`routed to ${route.kind}`);
    const built = await buildQuery({ db, question: "akshan", entities, route: { ...route, confidence: 0.5 } });

    expect(built?.level).toBe("llm");
    expect(built?.result.plan?.tool?.call.input).toMatchObject({ league });
    expect(built?.result.notes).toEqual(notes);
  } finally {
    await db.close();
    await mock.module("../src/lib/agent/llm", () => real);
  }
});
