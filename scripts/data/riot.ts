import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname } from "node:path";
import { constants, zstdCompressSync, zstdDecompressSync } from "node:zlib";
import { Clock, Console, Data, Effect, Result } from "effect";
import { z } from "zod";
import {
  type CargoOptions,
  type CargoQueryError,
  type CargoRow,
  type Wiki,
  type WikiApiError,
  type WikiUnavailable,
  cargoQuery,
  cargoString,
  wikiPages,
  wikiStats,
} from "../../src/lib/sources/leaguepedia";
import { RAW_GAME_CONTENT_TYPE, RAW_GAME_FORMAT, type RawGame, decodeRawGame, encodeRawGame, rawGameKey } from "../../src/lib/sources/riot";
import { FsStore, type ObjectStore } from "../../src/lib/storage";
import { DERIVE_VERSION, IngameLine, summarizeGame } from "./ingame";
import { INGAME_FILE, LEAGUES, RIOT_CACHE_DIR } from "./scope";

const MISSING_RETRY_DAYS = 30;

export const localRiotStore = () => new FsStore(RIOT_CACHE_DIR);

const RIOT_FIELDS = [
  "P.RiotPlatformGameId=Key",
  "P.GameId=GameId",
  "P.StatsPage=StatsPage",
  "P.TimelinePage=TimelinePage",
  "P.RiotVersion=Version",
  "P.OverviewPage=Page",
];

export const RiotGameRow = z.object({
  Key: z.string().min(1),
  GameId: z.string().min(1),
  StatsPage: z.string().min(1),
  TimelinePage: z.string().nullable(),
  Version: z.number().int(),
  Page: z.string(),
  League: z.string(),
});

export type RiotGameRow = z.infer<typeof RiotGameRow>;

const text = (v: CargoRow[string] | undefined) => (v == null || v === "" ? null : String(v));

const reason = (cause: unknown) => (cause instanceof Error ? cause.message : String(cause));

export class StoreError extends Data.TaggedError("StoreError")<{
  readonly store: string;
  readonly action: "read" | "write" | "list";
  readonly key: string;
  readonly cause: unknown;
}> {
  override get message(): string {
    return reason(this.cause);
  }
}

const read = (store: ObjectStore, key: string) =>
  Effect.tryPromise({ try: () => store.get(key), catch: (cause) => new StoreError({ store: store.label, action: "read", key, cause }) });

const write = (store: ObjectStore, key: string, body: Uint8Array, contentType: string) =>
  Effect.tryPromise({ try: () => store.put(key, body, contentType), catch: (cause) => new StoreError({ store: store.label, action: "write", key, cause }) });

const list = (store: ObjectStore, prefix: string) =>
  Effect.tryPromise({ try: () => store.list(prefix), catch: (cause) => new StoreError({ store: store.label, action: "list", key: prefix, cause }) });

export const fetchRiotGameList = Effect.fn("fetchRiotGameList")(function* (opts: CargoOptions): Effect.fn.Return<RiotGameRow[], CargoQueryError | WikiUnavailable, Wiki> {
  const rows: RiotGameRow[] = [];
  let skipped = 0;

  for (const league of LEAGUES) {
    const raw = yield* cargoQuery(
      {
        tables: "PostgameJsonMetadata=P,Tournaments=T",
        joinOn: "P.OverviewPage=T.OverviewPage",
        fields: RIOT_FIELDS,
        where: `T.League=${cargoString(league.name)}`,
        orderBy: "P.GameId",
      },
      opts,
    );

    for (const r of raw) {
      const parsed = RiotGameRow.safeParse({
        Key: text(r.Key) ?? text(r.StatsPage)?.replace(/^V\d data:/, "").replace(/ /g, "_"),
        GameId: text(r.GameId),
        StatsPage: text(r.StatsPage),
        TimelinePage: text(r.TimelinePage),
        Version: Number(r.Version) || 0,
        Page: text(r.Page) ?? "",
        League: league.name,
      });

      if (parsed.success) rows.push(parsed.data);
      else skipped++;
    }
  }

  const seen = new Set<string>();
  const unique = rows.filter((r) => !seen.has(r.Key) && seen.add(r.Key));

  if (skipped) yield* Console.log(`  riot: ${skipped} PostgameJsonMetadata rows without a key or stats page skipped`);

  return unique;
});

export function loadIngame(file = INGAME_FILE): Map<string, IngameLine> {
  const out = new Map<string, IngameLine>();

  if (!existsSync(file)) return out;
  let broken = 0;

  for (const line of readFileSync(file, "utf8").split("\n")) {
    if (!line.trim()) continue;

    try {
      const parsed = IngameLine.parse(JSON.parse(line));
      out.set(parsed.key, parsed);
    } catch {
      broken++;
    }
  }

  if (broken) console.warn(`  ingame: ${broken} unreadable line(s) in ${file} ignored`);

  return out;
}

export const SUMMARIES_KEY = "derived/ingame.jsonl.zst";

const SUMMARIES_CONTENT_TYPE = "application/zstd";

const sha256 = (body: Uint8Array) => createHash("sha256").update(body).digest("hex");

const LineHead = z.object({ key: z.string(), status: z.string(), derive: z.number().optional() });

function latestLines(text: string): Map<string, { raw: string; current: boolean }> {
  const out = new Map<string, { raw: string; current: boolean }>();

  for (const raw of text.split("\n")) {
    if (!raw.trim()) continue;

    try {
      const line = LineHead.parse(JSON.parse(raw));
      out.set(line.key, { raw, current: line.status === "ok" && line.derive === DERIVE_VERSION });
    } catch {
    }
  }

  return out;
}

export type PulledSummaries = {
  stored: number;
  taken: number;
  sha256: string | null;
};

export const pullSummaries = Effect.fn("pullSummaries")(function* (remote: ObjectStore, file: string = INGAME_FILE): Effect.fn.Return<PulledSummaries, StoreError> {
  const body = yield* read(remote, SUMMARIES_KEY);

  if (!body) return { stored: 0, taken: 0, sha256: null };

  const text = yield* Effect.try({ try: () => zstdDecompressSync(body), catch: reason }).pipe(
    Effect.catch((why) => Effect.as(Console.warn(`  ingame: ${SUMMARIES_KEY} in ${remote.label} is unreadable (${why}), ignored`), null)),
  );

  if (!text) return { stored: 0, taken: 0, sha256: null };

  const theirs = latestLines(text.toString("utf8"));
  const mine = existsSync(file) ? latestLines(readFileSync(file, "utf8")) : new Map<string, { current: boolean }>();
  const taken: string[] = [];

  for (const [key, line] of theirs) {
    const local = mine.get(key);

    if (!local || (line.current && !local.current)) taken.push(line.raw);
  }

  if (taken.length) {
    mkdirSync(dirname(file), { recursive: true });
    appendFileSync(file, `\n${taken.join("\n")}\n`);
  }

  return { stored: theirs.size, taken: taken.length, sha256: sha256(text) };
});

export const pushSummaries = Effect.fn("pushSummaries")(function* (remote: ObjectStore, pulled: PulledSummaries | null, file: string = INGAME_FILE): Effect.fn.Return<boolean> {
  const lines = existsSync(file) ? [...latestLines(readFileSync(file, "utf8")).values()] : [];
  const text = Buffer.from(lines.map((line) => `${line.raw}\n`).join(""));

  if (!lines.length || sha256(text) === pulled?.sha256) return true;

  const compressed = Effect.try({
    try: () => zstdCompressSync(text, { params: { [constants.ZSTD_c_compressionLevel]: 10 } }),
    catch: (cause) => new StoreError({ store: remote.label, action: "write", key: SUMMARIES_KEY, cause }),
  });

  return yield* compressed.pipe(
    Effect.flatMap((body) => write(remote, SUMMARIES_KEY, body, SUMMARIES_CONTENT_TYPE)),
    Effect.andThen(Console.log(`riot: ${lines.length} in-game summaries written to ${remote.label}`)),
    Effect.as(true),
    Effect.catch((error) => Effect.as(Console.warn(`  ingame: upload of ${SUMMARIES_KEY} failed (${error.message}), the next run recomputes what it lacks`), false)),
  );
});

export type RiotFetchOptions = {
  budgetMinutes: number | null;
  remote: ObjectStore | null;
  rederive: boolean;
  local?: ObjectStore;
  ingameFile?: string;
};

export type RiotFetchCounts = {
  listed: number;
  current: number;
  from_cache: number;
  from_r2: number;
  from_wiki: number;
  missing: number;
  invalid: number;
  r2_errors: number;
  uploaded: number;
  upload_errors: number;
  left: number;
};

export type SummaryState = { kind: "current" } | { kind: "checked"; status: "missing" | "invalid" } | { kind: "stale" };

export function summaryState(line: IngameLine | undefined, rederive: boolean, now = Date.now()): SummaryState {
  if (!line) return { kind: "stale" };

  if (line.status === "ok") return line.derive === DERIVE_VERSION && !rederive ? { kind: "current" } : { kind: "stale" };

  return now - Date.parse(line.checkedAt) < MISSING_RETRY_DAYS * 86400_000 ? { kind: "checked", status: line.status } : { kind: "stale" };
}

const R2_CONCURRENCY = 16;

type Summaries = { file: string; index: Map<string, IngameLine> };

function append(line: IngameLine, summaries: Summaries) {
  appendFileSync(summaries.file, `${JSON.stringify(line)}\n`);
  summaries.index.set(line.key, line);
}

function summarize(raw: RawGame, summaries: Summaries, counts: RiotFetchCounts) {
  try {
    append(summarizeGame(raw), summaries);

    return true;
  } catch (err) {
    counts.invalid++;
    append(
      { status: "invalid", key: raw.key, gameId: raw.gameId, checkedAt: new Date().toISOString(), reason: err instanceof Error ? err.message.slice(0, 300) : String(err) },
      summaries,
    );

    return false;
  }
}

function readRaw(body: Uint8Array | null): RawGame | null {
  if (!body) return null;

  try {
    return decodeRawGame(body);
  } catch {
    return null;
  }
}

const GAMES_PER_REQUEST = Math.min(4, Math.max(1, Number(process.env.RIOT_GAMES_PER_REQUEST || 2)));

const OUTAGE_PAUSE_MS = 5 * 60_000;
const MAX_OUTAGE_PAUSES = 6;

type Downloaded = { row: RiotGameRow; result: RawGame | { missing: string } | { invalid: string } | null };

const download = Effect.fnUntraced(function* (rows: RiotGameRow[]) {
  const titles = rows.flatMap((r) => [r.StatsPage, ...(r.TimelinePage ? [r.TimelinePage] : [])]);
  const pages = yield* wikiPages(titles);

  return rows.map((row): Downloaded => {
    const stats = pages.get(row.StatsPage);
    const tl = row.TimelinePage ? pages.get(row.TimelinePage) : undefined;

    if (!stats || (row.TimelinePage && !tl)) return { row, result: null };

    if ("missing" in stats) return { row, result: { missing: `no page ${row.StatsPage}` } };
    const timeline = tl && !("missing" in tl) ? tl : null;

    try {
      const parse = (s: string) => z.json().parse(JSON.parse(s));

      return {
        row,
        result: {
          format: RAW_GAME_FORMAT,
          key: row.Key,
          gameId: row.GameId,
          version: row.Version,
          statsPage: row.StatsPage,
          timelinePage: timeline?.title ?? null,
          statsRevid: stats.revid,
          timelineRevid: timeline?.revid ?? null,
          fetchedAt: new Date().toISOString(),
          stats: parse(stats.content),
          timeline: timeline ? parse(timeline.content) : null,
        },
      };
    } catch (err) {
      return { row, result: { invalid: `unreadable JSON: ${err instanceof Error ? err.message.slice(0, 200) : String(err)}` } };
    }
  });
});

const readFromR2 = Effect.fnUntraced(function* (todo: RiotGameRow[], remote: ObjectStore, local: ObjectStore, summaries: Summaries, counts: RiotFetchCounts) {
  const absent = new Set<string>();
  const started = Date.now();
  let seen = 0;

  const readOne = Effect.fnUntraced(function* (row: RiotGameRow) {
    const key = rawGameKey(row.Key);

    const body = yield* read(remote, key).pipe(
      Effect.catch((error) => {
        counts.r2_errors++;

        return Effect.as(counts.r2_errors <= 5 ? Console.warn(`  riot: R2 read of ${key} failed (${error.message}), falling back to the wiki`) : Effect.void, null);
      }),
    );

    const raw = readRaw(body);

    if (body && raw) {
      yield* write(local, key, body, RAW_GAME_CONTENT_TYPE);

      if (summarize(raw, summaries, counts)) counts.from_r2++;
    } else absent.add(row.Key);

    if (++seen % 2000 === 0) yield* Console.log(`  riot R2 ${seen}/${todo.length} · ${counts.from_r2} read · ${((Date.now() - started) / 60_000).toFixed(1)} min`);
  });

  yield* Effect.forEach(todo, readOne, { concurrency: R2_CONCURRENCY, discard: true });

  yield* Console.log(
    `riot: ${counts.from_r2} games read from ${remote.label} in ${((Date.now() - started) / 60_000).toFixed(1)} min, ${absent.size} not there` +
      (counts.r2_errors ? `, ${counts.r2_errors} read errors` : ""),
  );

  return todo.filter((r) => absent.has(r.Key));
});

export const fetchRiotGames = Effect.fn("fetchRiotGames")(function* (
  rows: RiotGameRow[],
  opts: RiotFetchOptions,
): Effect.fn.Return<RiotFetchCounts, StoreError | WikiApiError | WikiUnavailable, Wiki> {
  const local = opts.local ?? localRiotStore();
  const remote = opts.remote;
  const file = opts.ingameFile ?? INGAME_FILE;
  const summaries: Summaries = { file, index: loadIngame(file) };
  const index = summaries.index;

  const counts: RiotFetchCounts = {
    listed: rows.length, current: 0, from_cache: 0, from_r2: 0, from_wiki: 0, missing: 0, invalid: 0, r2_errors: 0, uploaded: 0, upload_errors: 0, left: 0,
  };

  const upload = Effect.fnUntraced(function* (key: string, body: Uint8Array) {
    if (!remote) return true;

    return yield* write(remote, key, body, RAW_GAME_CONTENT_TYPE).pipe(
      Effect.map(() => {
        counts.uploaded++;

        return true;
      }),
      Effect.catch((error) => {
        counts.upload_errors++;

        return Effect.as(Console.warn(`  riot: upload of ${key} failed (${error.message}), left for the next run`), false);
      }),
    );
  });

  let remoteKeys: Set<string> | null = null;

  const onRemote = Effect.fnUntraced(function* (key: string, body: Uint8Array) {
    if (!remote) return true;
    remoteKeys ??= new Set(yield* list(remote, "games/"));

    return remoteKeys.has(key) || (yield* upload(key, body));
  });

  const cached = new Set(yield* list(local, "games"));
  let todo: RiotGameRow[] = [];

  for (const row of rows) {
    const state = summaryState(index.get(row.Key), opts.rederive);

    if (state.kind === "current") {
      counts.current++;
      continue;
    }

    const key = rawGameKey(row.Key);
    const body = cached.has(key) ? yield* read(local, key) : null;
    const raw = readRaw(body);

    if (body && raw) {
      if (!(yield* onRemote(key, body))) counts.left++;
      else if (summarize(raw, summaries, counts)) counts.from_cache++;
      continue;
    }

    if (state.kind === "checked") counts[state.status]++;
    else todo.push(row);
  }

  yield* Console.log(
    `riot: ${rows.length} games with Riot JSON in scope, ${counts.current} up to date, ${counts.from_cache} derived from the local cache, ` +
      `${todo.length} to fetch${remote ? ` (${remote.label} first)` : ""}`,
  );

  if (remote && todo.length) todo = yield* readFromR2(todo, remote, local, summaries, counts);

  if (todo.length) yield* Console.log(`riot: ${todo.length} games to download from the wiki (${GAMES_PER_REQUEST} per request)`);

  const deadline = opts.budgetMinutes == null ? Infinity : (yield* Clock.currentTimeMillis) + opts.budgetMinutes * 60_000;
  const started = Date.now();
  const total = todo.length;
  const retries: RiotGameRow[] = [];
  const retried = new Set<string>();
  let done = 0;
  let lastLog = 0;
  let failures = 0;

  const store = Effect.fnUntraced(function* (raw: RawGame, body: Uint8Array) {
    const key = rawGameKey(raw.key);
    yield* write(local, key, body, RAW_GAME_CONTENT_TYPE);

    return yield* upload(key, body);
  });

  while (todo.length || retries.length) {
    if ((yield* Clock.currentTimeMillis) > deadline) {
      const pending = todo.length + retries.length;
      counts.left += pending;
      yield* Console.log(`riot: time budget reached, ${pending} games left for the next run`);
      break;
    }

    const single = retries.length > 0;
    const batch = single ? retries.splice(0, 1) : todo.splice(0, GAMES_PER_REQUEST);
    const downloaded = yield* Effect.result(download(batch));

    if (Result.isFailure(downloaded)) {
      (single ? retries : todo).unshift(...batch);

      if (++failures >= MAX_OUTAGE_PAUSES) return yield* Effect.fail(downloaded.failure);
      yield* Console.warn(`  riot: ${downloaded.failure.message}; pausing ${OUTAGE_PAUSE_MS / 60_000} min (${failures}/${MAX_OUTAGE_PAUSES})`);
      yield* Effect.sleep(OUTAGE_PAUSE_MS);
      continue;
    }

    failures = 0;

    for (const { row, result } of downloaded.success) {
      if (result === null) {
        if (retried.has(row.Key)) counts.left++;
        else {
          retried.add(row.Key);
          retries.push(row);
        }

        continue;
      }

      done++;

      if ("missing" in result || "invalid" in result) {
        const status = "missing" in result ? "missing" : "invalid";
        counts[status]++;
        append({ status, key: row.Key, gameId: row.GameId, checkedAt: new Date().toISOString(), reason: "missing" in result ? result.missing : result.invalid }, summaries);
        continue;
      }

      if (!(yield* store(result, encodeRawGame(result)))) {
        counts.left++;
        continue;
      }

      counts.from_wiki++;
      summarize(result, summaries, counts);
    }

    if (done - lastLog >= 100 || !(todo.length || retries.length)) {
      lastLog = done;
      const perGame = (Date.now() - started) / Math.max(1, done);
      const eta = ((todo.length + retries.length) * perGame) / 3_600_000;
      yield* Console.log(
        `  riot wiki ${done}/${total} (${batch[0].League}) · ${counts.from_wiki} downloaded, ${counts.missing} missing, ${counts.invalid} invalid · ` +
          `${(perGame / 1000).toFixed(2)} s/game, about ${eta.toFixed(1)} h left · ${(yield* wikiStats).requests} requests · ${new Date().toISOString().slice(11, 16)} UTC`,
      );
    }
  }

  yield* Console.log(
    `riot: done · ${counts.current} up to date, ${counts.from_cache} from the local cache, ${counts.from_r2} from R2, ${counts.from_wiki} from the wiki ` +
      `(${counts.missing} missing, ${counts.invalid} invalid, ${counts.left} left for the next run)`,
  );

  return counts;
});
