import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import { Clock, Console, Context, Data, Effect, Layer } from "effect";
import { z } from "zod";
import { writeFileAtomic } from "../fs-atomic";
import { LEAGUEPEDIA_BASE } from "./wiki-url";

const EXPORT_URL = `${LEAGUEPEDIA_BASE}/wiki/Special:CargoExport`;

const API_URL = `${LEAGUEPEDIA_BASE}/api.php`;

export const USER_AGENT =
  process.env.LEAGUEPEDIA_USER_AGENT ||
  "farsight/0.4 (+https://askfarsight.com; portfolio research project; batch ingestion, one request at a time, at least 2 s apart)";

const MIN_DELAY_MS = 2000;

const DELAY_MS = Math.max(
  MIN_DELAY_MS,
  Number(process.env.LEAGUEPEDIA_DELAY_MS || 2500),
);

const MAX_ATTEMPTS = 6;

const REQUEST_TIMEOUT_MS = 60_000;
export const PAGE_SIZE = 5000;

function decodeEntities(value: string): string {
  return value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&amp;/g, "&");
}

const CargoText = z.string().transform(decodeEntities);

export const CargoValue = z.union([CargoText, z.number(), z.boolean(), z.null(), z.array(z.union([CargoText, z.number()]))]);

export type CargoValue = z.output<typeof CargoValue>;

export const CargoRow = z.record(z.string(), CargoValue);

export type CargoRow = z.output<typeof CargoRow>;

const CargoRows = z.array(CargoRow);

const StoredValue = z.union([z.string(), z.number(), z.boolean(), z.null(), z.array(z.union([z.string(), z.number()]))]);

export const StoredCargoRow = z.record(z.string(), StoredValue);
const CachedResponse = z.object({ rows: z.array(StoredCargoRow) });

export type CargoQuery = {
  tables: string;
  fields: string[];
  where?: string;
  joinOn?: string;
  orderBy?: string;
};

export type CargoOptions = {
  cacheDir: string;
  refresh?: boolean;
};

export class CargoQueryError extends Data.TaggedError("CargoQueryError")<{ readonly answer: string }> {
  override get message(): string {
    return `Cargo error: ${this.answer}`;
  }
}

export class WikiApiError extends Data.TaggedError("WikiApiError")<{ readonly code: string; readonly info: string }> {
  override get message(): string {
    return `MediaWiki API error: ${this.code} ${this.info}`;
  }
}

export class WikiUnavailable extends Data.TaggedError("WikiUnavailable")<{ readonly url: string }> {
  override get message(): string {
    return `Leaguepedia request failed after retries: ${this.url}`;
  }
}

class WikiSilence extends Data.TaggedError("WikiSilence")<{ readonly status: string; readonly retryAfterS: number }> {}

const isSilence = (error: unknown): error is WikiSilence => error instanceof WikiSilence;

const networkError = (cause: unknown) => `network error: ${cause instanceof Error ? cause.message : String(cause)}`;

export type WikiPage = { title: string; revid: number; timestamp: string; content: string } | { title: string; missing: true };

export type WikiStats = { requests: number; cached: number; bytes: number };

export const WikiFetch = Context.Reference<(url: string, init: RequestInit) => Promise<Response>>("farsight/sources/WikiFetch", {
  defaultValue: () => (url, init) => fetch(url, init),
});

type Reading<T, E> = Effect.Effect<T | null, E>;

const ApiError = z.object({ code: z.string(), info: z.string().optional() }).optional();

const ApiPages = z.object({
  query: z
    .object({
      pages: z.array(
        z.object({
          title: z.string(),
          missing: z.boolean().optional(),
          invalid: z.boolean().optional(),
          revisions: z
            .array(z.object({ revid: z.number(), timestamp: z.string(), slots: z.object({ main: z.object({ content: z.string() }) }) }))
            .optional(),
        }),
      ),
      normalized: z.array(z.object({ from: z.string(), to: z.string() })).optional(),
    })
    .optional(),
  error: ApiError,
});

const ApiFiles = z.object({
  query: z
    .object({
      pages: z.array(z.object({ title: z.string(), imageinfo: z.array(z.object({ width: z.number() })).optional() })),
      normalized: z.array(z.object({ from: z.string(), to: z.string() })).optional(),
      redirects: z.array(z.object({ from: z.string(), to: z.string() })).optional(),
    })
    .optional(),
  error: ApiError,
});

export const FILES_PER_REQUEST = 50;

function apiAnswer<T extends { error?: z.output<typeof ApiError> }>(schema: z.ZodType<T>) {
  return (text: string): Reading<T, WikiApiError> => {
    const parsed = schema.safeParse(JSON.parse(text));

    if (!parsed.success || parsed.data.error?.code === "maxlag") return Effect.succeed(null);

    if (parsed.data.error) return Effect.fail(new WikiApiError({ code: parsed.data.error.code, info: parsed.data.error.info ?? "" }));

    return Effect.succeed(parsed.data);
  };
}

function cargoAnswer(text: string): Reading<CargoRow[], CargoQueryError> {
  if (text.trimStart().startsWith("[")) return Effect.succeed(CargoRows.parse(JSON.parse(text)));

  if (/^Error:|Error \d{4}|Unknown column/i.test(text.trimStart())) return Effect.fail(new CargoQueryError({ answer: text.slice(0, 300) }));

  return Effect.succeed(null);
}

function exportUrl(q: CargoQuery, offset: number): string {
  const params = new URLSearchParams({
    tables: q.tables,
    fields: q.fields.join(","),
    format: "json",
    limit: String(PAGE_SIZE),
    offset: String(offset),
  });

  if (q.where) params.set("where", q.where);

  if (q.joinOn) params.set("join on", q.joinOn);

  if (q.orderBy) params.set("order by", q.orderBy);

  return `${EXPORT_URL}?${params}`;
}

function cachedRows(cacheFile: string): CargoRow[] | null {
  try {
    return CachedResponse.parse(JSON.parse(readFileSync(cacheFile, "utf8"))).rows;
  } catch {
    return null;
  }
}

export function parseWikiFiles(names: string[], data: z.infer<typeof ApiFiles>): Map<string, string | null> {
  const step = (moves: { from: string; to: string }[] | undefined) => new Map((moves ?? []).map((m) => [m.from, m.to]));
  const normalized = step(data.query?.normalized);
  const redirected = step(data.query?.redirects);
  const pages = new Map((data.query?.pages ?? []).map((p) => [p.title, p]));
  const out = new Map<string, string | null>();

  for (const name of names) {
    const asked = `File:${name}`;
    const title = normalized.get(asked) ?? asked;
    const target = redirected.get(title) ?? title;
    const page = pages.get(target);

    if (!page) continue;
    out.set(name, page.imageinfo?.length ? page.title.replace(/^File:/, "") : null);
  }

  return out;
}

function parseWikiPages(data: z.infer<typeof ApiPages>): Map<string, WikiPage> {
  const renamed = new Map((data.query?.normalized ?? []).map((n) => [n.to, n.from]));
  const out = new Map<string, WikiPage>();

  for (const p of data.query?.pages ?? []) {
    const title = renamed.get(p.title) ?? p.title;
    const rev = p.revisions?.[0];

    if (rev) out.set(title, { title, revid: rev.revid, timestamp: rev.timestamp, content: rev.slots.main.content });
    else if (p.missing || p.invalid) out.set(title, { title, missing: true });
  }

  return out;
}

function politeWiki(send: (url: string, init: RequestInit) => Promise<Response>) {
  const stats: WikiStats = { requests: 0, cached: 0, bytes: 0 };
  let lastRequestAt = 0;

  const request = Effect.fnUntraced(function* (url: string) {
    const wait = lastRequestAt + DELAY_MS - (yield* Clock.currentTimeMillis);

    if (wait > 0) yield* Effect.sleep(wait);
    lastRequestAt = yield* Clock.currentTimeMillis;
    stats.requests++;

    return yield* Effect.tryPromise({
      try: async (interrupted) => {
        const res = await send(url, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.any([interrupted, AbortSignal.timeout(REQUEST_TIMEOUT_MS)]) });
        const text = await res.text();
        stats.bytes += text.length;

        return { ok: res.ok, status: res.status, text, retryAfterS: Number(res.headers.get("retry-after")) || 0 };
      },
      catch: (cause) => new WikiSilence({ status: networkError(cause), retryAfterS: 0 }),
    });
  });

  const get = <T, E>(url: string, read: (text: string) => Reading<T, E>): Effect.Effect<T, E | WikiUnavailable> => {
    const once: Effect.Effect<T, E | WikiSilence> = Effect.gen(function* () {
      const { ok, status, text, retryAfterS } = yield* request(url);

      if (!ok) return yield* new WikiSilence({ status: `HTTP ${status}`, retryAfterS });

      const value = yield* Effect.flatten(Effect.try({ try: () => read(text), catch: (cause) => new WikiSilence({ status: networkError(cause), retryAfterS }) }));

      if (value === null) return yield* new WikiSilence({ status: `unexpected answer (${text.slice(0, 120).replace(/\s+/g, " ")})`, retryAfterS });

      return value;
    });

    const from = (attempt: number): Effect.Effect<T, E | WikiUnavailable> =>
      Effect.catchIf(once, isSilence, (silence) =>
        Effect.gen(function* () {
          const backoff = Math.max(DELAY_MS * 2 ** (attempt + 1), silence.retryAfterS * 1000);

          yield* Console.warn(`  leaguepedia: ${silence.status}, retrying in ${Math.round(backoff / 1000)}s`);
          yield* Effect.sleep(backoff);

          return yield* attempt + 1 < MAX_ATTEMPTS ? from(attempt + 1) : Effect.fail(new WikiUnavailable({ url }));
        }),
      );

    return from(0);
  };

  const cargoPage = Effect.fnUntraced(function* (q: CargoQuery, offset: number, opts: CargoOptions) {
    const url = exportUrl(q, offset);

    mkdirSync(opts.cacheDir, { recursive: true });
    const key = createHash("sha1").update(url).digest("hex").slice(0, 20);
    const cacheFile = resolve(opts.cacheDir, `${key}.json`);

    if (!opts.refresh && existsSync(cacheFile)) {
      const rows = cachedRows(cacheFile);

      if (rows) {
        stats.cached++;

        return rows;
      }

      yield* Console.warn(`  leaguepedia: unreadable cache file ${basename(cacheFile)}, fetching again`);
    }

    const rows = yield* get(url, cargoAnswer);

    writeFileAtomic(cacheFile, JSON.stringify({ url, fetchedAt: new Date().toISOString(), rows }));

    return rows;
  });

  return {
    stats: Effect.sync((): WikiStats => ({ ...stats })),

    cargo: Effect.fn("Wiki.cargo")(function* (q: CargoQuery, opts: CargoOptions) {
      const all: CargoRow[] = [];

      for (let offset = 0; ; offset += PAGE_SIZE) {
        const page = yield* cargoPage(q, offset, opts);
        all.push(...page);

        if (page.length < PAGE_SIZE) return all;
      }
    }),

    pages: Effect.fn("Wiki.pages")(function* (titles: string[]) {
      const params = new URLSearchParams({
        action: "query",
        format: "json",
        formatversion: "2",
        prop: "revisions",
        rvprop: "ids|timestamp|content",
        rvslots: "main",
        maxlag: "5",
        titles: titles.join("|"),
      });

      return parseWikiPages(yield* get(`${API_URL}?${params}`, apiAnswer(ApiPages)));
    }),

    files: Effect.fn("Wiki.files")(function* (names: string[]) {
      const params = new URLSearchParams({
        action: "query",
        format: "json",
        formatversion: "2",
        redirects: "1",
        prop: "imageinfo",
        iiprop: "size",
        maxlag: "5",
        titles: names.map((n) => `File:${n}`).join("|"),
      });

      return parseWikiFiles(names, yield* get(`${API_URL}?${params}`, apiAnswer(ApiFiles)));
    }),
  };
}

export class Wiki extends Context.Service<
  Wiki,
  {
    readonly stats: Effect.Effect<WikiStats>;
    cargo(q: CargoQuery, opts: CargoOptions): Effect.Effect<CargoRow[], CargoQueryError | WikiUnavailable>;
    pages(titles: string[]): Effect.Effect<Map<string, WikiPage>, WikiApiError | WikiUnavailable>;
    files(names: string[]): Effect.Effect<Map<string, string | null>, WikiApiError | WikiUnavailable>;
  }
>()("farsight/sources/Wiki") {
  static readonly layer = Layer.effect(
    Wiki,
    Effect.gen(function* () {
      return politeWiki(yield* WikiFetch);
    }),
  );
}

export const wikiStats = Wiki.use((wiki) => wiki.stats);

export const cargoQuery = (q: CargoQuery, opts: CargoOptions) => Wiki.use((wiki) => wiki.cargo(q, opts));

export const wikiPages = (titles: string[]) => Wiki.use((wiki) => wiki.pages(titles));

export const wikiFiles = (names: string[]) => Wiki.use((wiki) => wiki.files(names));

export function cargoString(value: string): string {
  return `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

export function cargoIn(field: string, values: string[]): string {
  return `${field} IN (${values.map(cargoString).join(",")})`;
}
