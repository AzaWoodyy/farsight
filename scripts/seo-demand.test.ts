import { afterEach, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { EXAMPLES } from "../src/app/home-examples-data";
import { PROOF_QUESTIONS } from "../src/app/home-proofs-data";
import {
  aggregateDemand,
  builtInQuestionKeys,
  formatDemandMarkdown,
  type RootObservation,
  RootObservationSchema,
  type UnderstandObservation,
} from "./seo/demand";
import { checkReportDir, type FetchLike, pickReportFiles, writePrivateReport } from "./seo/io";
import { fetchLangfusePages } from "./seo/langfuse";

const tempDirs: string[] = [];

function makeTempDir(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  tempDirs.push(dir);

  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();

    if (dir) rmSync(dir, { recursive: true, force: true });
  }
});

const META = {
  generatedAt: "2026-12-31T12:00:00.000Z",
  environment: "production",
  since: "2026-12-01T12:00:00.000Z",
  days: 30,
  minCount: 2,
};

type RootInput = Partial<Omit<RootObservation, "metadata">> & {
  traceId: string;
  metadata?: Partial<RootObservation["metadata"]>;
};

function makeRoot(over: RootInput): RootObservation {
  return RootObservationSchema.parse({
    startTime: "2026-12-15T10:00:00Z",
    input: "synthetic question",
    output: "Synthetic answer in English with the games won.",
    ...over,
    metadata: { question: "", route: "player_event_history", locale: "en", ...over.metadata },
  });
}

describe("builtInQuestionKeys", () => {
  test("includes every home example and proof question in both locales", () => {
    const builtIn = builtInQuestionKeys();

    expect(builtIn.size).toBeGreaterThanOrEqual(EXAMPLES.fr.length + EXAMPLES.en.length);
    expect(builtIn.has("faker vs chovy")).toBe(true);
    expect(builtIn.has("caliste contre supa")).toBe(true);
    expect(builtIn.has("keystones de chovy en lck 2025")).toBe(true);
  });
});

describe("aggregateDemand", () => {
  test("excludes built-in EXAMPLES and PROOF_QUESTIONS even with punctuation or case changes", () => {
    const frExample = EXAMPLES.fr[0].question.toUpperCase() + " ???";
    const enProof = `  ${PROOF_QUESTIONS.duel.en.toLowerCase()}! `;

    const roots: RootObservation[] = [
      makeRoot({ traceId: "builtin-1", input: frExample, metadata: { question: "", route: "player_event_history", locale: "fr" } }),
      makeRoot({ traceId: "builtin-2", input: enProof, metadata: { question: "", route: "player_comparison", locale: "en" } }),
      makeRoot({ traceId: "real-1", input: "Alpha stats LCK 2025", metadata: { question: "", route: "player_event_history", locale: "en" } }),
      makeRoot({ traceId: "real-2", input: "Alpha stats LCK 2025 again", metadata: { question: "", route: "player_event_history", locale: "en" } }),
    ];

    const understands: UnderstandObservation[] = [
      { traceId: "builtin-1", output: { players: [{ player: "Chovy" }], teams: [], league: "World Championship", yearFrom: null, yearTo: null } },
      { traceId: "real-1", output: { players: [{ player: "Alpha" }], teams: [{ team: "TeamA" }], league: "LoL Champions Korea", yearFrom: 2025, yearTo: 2025 } },
      { traceId: "real-2", output: JSON.stringify({ players: [{ player: "Alpha" }], teams: [{ team: "TeamA" }], league: "LoL Champions Korea", yearFrom: 2025, yearTo: 2025 }) },
    ];

    const report = aggregateDemand(roots, understands, META);

    expect(report.totals).toEqual({ observations: 4, excludedBuiltIn: 2, analyzed: 2 });
    expect(report.dimensions.player.buckets).toEqual([{ value: "Alpha", count: 2 }]);
    expect(report.dimensions.team.buckets).toEqual([{ value: "TeamA", count: 2 }]);
    expect(report.dimensions.league.buckets).toEqual([{ value: "LoL Champions Korea", count: 2 }]);
    expect(report.dimensions.year.buckets).toEqual([{ value: "2025", count: 2 }]);
    expect(report.dimensions.route.buckets).toEqual([{ value: "player_event_history", count: 2 }]);
    expect(report.dimensions.locale.buckets).toEqual([{ value: "en", count: 2 }]);
  });

  test("applies minimum count threshold and deduplicates repeated understand spans in one trace", () => {
    const roots: RootObservation[] = [
      makeRoot({ traceId: "t1", input: "chat turn one", metadata: { question: "", route: "team_history", locale: "fr" } }),
      makeRoot({ traceId: "t2", input: "question two", metadata: { question: "", route: "team_history", locale: "fr" } }),
      makeRoot({ traceId: "t3", input: "rare question", metadata: { question: "", route: "champion_stats", locale: "en" } }),
    ];

    const understands: UnderstandObservation[] = [
      { traceId: "t1", output: { players: [{ player: "SoloOnce" }], teams: [{ team: "TeamOne" }], league: "LoL EMEA Championship", yearFrom: 2023, yearTo: 2025 } },
      { traceId: "t1", output: { players: [{ player: "SoloOnce" }], teams: [{ team: "TeamOne" }], league: "LoL EMEA Championship", yearFrom: 2023, yearTo: 2025 } },
      { traceId: "t2", output: { players: [], teams: [{ team: "TeamOne" }], league: "LoL EMEA Championship", yearFrom: 2023, yearTo: 2025 } },
      { traceId: "t3", output: { players: [{ player: "RarePlayer" }], teams: [{ team: "RareTeam" }], league: "World Championship", yearFrom: 2026, yearTo: 2026 } },
    ];

    const report = aggregateDemand(roots, understands, { ...META, minCount: 2 });

    expect(report.dimensions.team).toEqual({ buckets: [{ value: "TeamOne", count: 2 }], belowThreshold: 1 });
    expect(report.dimensions.player).toEqual({ buckets: [], belowThreshold: 2 });
    expect(report.dimensions.year).toEqual({ buckets: [{ value: "2023-2025", count: 2 }], belowThreshold: 1 });
    expect(report.dimensions.route).toEqual({ buckets: [{ value: "team_history", count: 2 }], belowThreshold: 1 });
    expect(report.dimensions.locale).toEqual({ buckets: [{ value: "fr", count: 2 }], belowThreshold: 1 });
  });

  test("keeps open-ended periods distinct from single-year buckets", () => {
    const roots: RootObservation[] = [
      makeRoot({ traceId: "o1", input: "since 2024 a" }),
      makeRoot({ traceId: "o2", input: "since 2024 b" }),
      makeRoot({ traceId: "o3", input: "exact 2024" }),
      makeRoot({ traceId: "o4", input: "until 2015 a" }),
      makeRoot({ traceId: "o5", input: "until 2015 b" }),
    ];

    const understands: UnderstandObservation[] = [
      { traceId: "o1", output: { players: [], teams: [], league: null, yearFrom: 2024, yearTo: null } },
      { traceId: "o2", output: { players: [], teams: [], league: null, yearFrom: 2024, yearTo: null } },
      { traceId: "o3", output: { players: [], teams: [], league: null, yearFrom: 2024, yearTo: 2024 } },
      { traceId: "o4", output: { players: [], teams: [], league: null, yearFrom: null, yearTo: 2015 } },
      { traceId: "o5", output: { players: [], teams: [], league: null, yearFrom: null, yearTo: 2015 } },
    ];

    const report = aggregateDemand(roots, understands, { ...META, minCount: 2 });

    expect(report.dimensions.year).toEqual({
      buckets: [
        { value: "<=2015", count: 2 },
        { value: "2024+", count: 2 },
      ],
      belowThreshold: 1,
    });
  });

  test("falls back to closed allow-list league and 4-digit years when understand span is absent, without leaking raw text", () => {
    const privateQuestion = "contact me at private.user@example.test about MSI 2024 secretword";

    const roots: RootObservation[] = [
      makeRoot({ traceId: "trace-secret-id-1", input: privateQuestion, output: "No games won.", metadata: { question: "", route: "sql", locale: "en" } }),
      makeRoot({ traceId: "trace-secret-id-2", input: `${privateQuestion} twice`, output: "No games won.", metadata: { question: "", route: "sql", locale: "en" } }),
    ];

    const report = aggregateDemand(roots, [], META);
    const json = JSON.stringify(report);
    const md = formatDemandMarkdown(report);

    expect(report.dimensions.league.buckets).toEqual([{ value: "Mid-Season Invitational", count: 2 }]);
    expect(report.dimensions.year.buckets).toEqual([{ value: "2024", count: 2 }]);
    expect(report.dimensions.player.buckets).toEqual([]);
    expect(report.dimensions.team.buckets).toEqual([]);

    for (const output of [json, md]) {
      expect(output).not.toContain("private.user");
      expect(output).not.toContain("secretword");
      expect(output).not.toContain("trace-secret-id");
    }
  });
});

describe("Langfuse read-only pagination client", () => {
  test("paginates via cursor using GET only and hides credentials on HTTP error", async () => {
    const seenMethods: string[] = [];
    let call = 0;

    const mockFetch: FetchLike = async (_input, init) => {
      seenMethods.push(init?.method ?? "GET");
      call += 1;

      if (call === 1) {
        return new Response(
          JSON.stringify({
            data: [{ traceId: "t1", startTime: "2026-12-01T00:00:00Z", input: "q1", output: "", metadata: {} }],
            meta: { cursor: "next-page" },
          }),
          { status: 200 },
        );
      }

      return new Response(
        JSON.stringify({
          data: [{ traceId: "t2", startTime: "2026-12-02T00:00:00Z", input: "q2", output: "", metadata: {} }],
          meta: { cursor: null },
        }),
        { status: 200 },
      );
    };

    const creds = { publicKey: "pk-synthetic", secretKey: "sk-synthetic-secret", baseUrl: "https://langfuse.test" };

    const items = await fetchLangfusePages(
      creds,
      "/api/public/v2/observations",
      [["name", "answer-question"]],
      RootObservationSchema,
      mockFetch,
    );

    expect(items).toHaveLength(2);
    expect(seenMethods).toEqual(["GET", "GET"]);

    const failFetch: FetchLike = async () => new Response("Forbidden", { status: 403 });

    let caught = "";

    try {
      await fetchLangfusePages(creds, "/api/public/v2/observations", [], RootObservationSchema, failFetch);
    } catch (err) {
      caught = err instanceof Error ? err.message : String(err);
    }

    expect(caught).toBe("Langfuse /api/public/v2/observations: HTTP 403");
    expect(caught).not.toContain("sk-synthetic-secret");
  });
});

describe("demand output safety guard", () => {
  test("refuses writing demand files inside the repository and writes 0700/0600 outside it", () => {
    const repoDir = resolve(import.meta.dirname, "..", "scripts");

    expect(() => checkReportDir(repoDir, ["demand-2026-12-31.json", "demand-2026-12-31.md"])).toThrow(/inside a git repository/);

    const parent = makeTempDir("seo-demand-out-");
    const target = join(parent, "seo");
    const files = pickReportFiles(target, "demand", "2026-12-31");
    const written = writePrivateReport(target, files, "{}", "# demand");

    expect(statSync(written.dir).mode & 0o777).toBe(0o700);
    expect(statSync(written.jsonPath).mode & 0o777).toBe(0o600);
    expect(statSync(written.mdPath).mode & 0o777).toBe(0o600);
  });
});
