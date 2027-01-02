# Competition hubs are build-time snapshots outside the API bundles

Ten curated competitions have bilingual static hub pages (`/competitions`, `/en/competitions`, `/competitions/[slug]`, `/en/competitions/[slug]`) with coverage, title history, champion meta, single-game records, map sides, dragon stats and curated follow-ups. Like every other static page (ADR 0116), they never open Postgres while rendering.

## Rules

- The catalog (`src/app/competitions/catalog.ts`) stays bounded to the curated set (10 hubs); league family membership is derived from `LEAGUES`, and `hasRiotData` is set by hand per entry to pick the fifth curated question.
- `scripts/competitions/build.ts` (`bun run competitions:build`, run before `next build`) computes each hub through `rulesOnly(() => runAgent(...))` plus targeted coverage queries and writes JSON snapshots under `src/app/competitions/.generated/` (gitignored). Without `DATABASE_URL`, it writes empty fallback snapshots so the build and `pages:check` still pass.
- Snapshots live as files read by `src/app/competitions/data.ts` and traced via `outputFileTracingIncludes` for the four competition routes alone in `next.config.ts` — never inlined through `next.config.ts` `env`, so `/api/*` function traces stay untouched.
- Dynamic routes use `generateStaticParams` with `export const ensureStatic = "navigation"` and call `notFound()` for unknown slugs (`dynamicParams = false` is rejected when `cacheComponents: true`).
- The build fails when deterministic routing breaks for standings, champion meta, records, or dragon stats (on competitions with Riot data). Hubs render every recorded edition (no 12-edition cap), and the "highest win rate" highlight requires at least 10 picks (`BEST_WINRATE_MIN_PICKS`) so small-sample 100% outliers are omitted. Franchise title counts are merged through `renamedTeams` and sliced only at tie boundaries so index cards, hub badges and summaries agree. `HUB_TITLE_LINEAGES` in `scripts/competitions/build.ts` folds historical title lineages (`SK Telecom T1 2` / `SK Telecom T1 K` into `T1`, and `Team-LDLC` into `LDLC OL`) for hub roll-of-honour counts only, leaving `FRANCHISES` untouched so agent query resolution and sister-team history stay unchanged.
- Competition hubs refresh on deploy (`bun run build`), not on the daily `Postgres update` database load.
- `scripts/pages-without-db.ts` expands dynamic `[slug]` routes from `.next/prerender-manifest.json` so `bun run pages:check` requests every generated competition page without a database and checks 404 on unknown slugs.
