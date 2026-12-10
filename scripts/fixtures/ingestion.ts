import { Clock, Duration, Effect } from "effect";
import { Wiki, type WikiPage, WikiUnavailable } from "../../src/lib/sources/leaguepedia";

export function clockOf(now: () => number, sleep: (ms: number) => Promise<void> | void): Clock.Clock {
  const nanos = () => BigInt(now()) * BigInt(1_000_000);

  return {
    currentTimeMillisUnsafe: now,
    currentTimeMillis: Effect.sync(now),
    currentTimeNanosUnsafe: nanos,
    currentTimeNanos: Effect.sync(nanos),
    monotonicTimeNanosUnsafe: nanos,
    monotonicTimeNanos: Effect.sync(nanos),
    sleep: (duration) => Effect.promise(async () => sleep(Duration.toMillis(duration))),
  };
}

export type World = {
  fetchPages?: (titles: string[]) => Promise<Map<string, WikiPage>>;
  files?: (names: string[]) => Promise<Map<string, string | null>>;
  clock?: Clock.Clock;
};

const unscripted = (what: string) => () => Effect.die(new Error(`the test wiki has no ${what}`));

const asked = <A>(ask: () => Promise<A>) =>
  Effect.tryPromise({ try: ask, catch: (cause) => new WikiUnavailable({ url: `test wiki (${cause instanceof Error ? cause.message : String(cause)})` }) });

export function inWorld<A, E>(effect: Effect.Effect<A, E, Wiki>, world: World = {}): Promise<A> {
  const { fetchPages, files, clock } = world;

  const wiki = Wiki.of({
    stats: Effect.succeed({ requests: 0, cached: 0, bytes: 0 }),
    cargo: unscripted("Cargo table"),
    pages: fetchPages ? (titles) => asked(() => fetchPages(titles)) : unscripted("page"),
    files: files ? (names) => asked(() => files(names)) : unscripted("file"),
  });

  const provided = Effect.provideService(effect, Wiki, wiki);

  return Effect.runPromise(clock ? Effect.provideService(provided, Clock.Clock, clock) : provided);
}
