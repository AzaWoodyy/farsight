# Farsight

Open-source natural-language research agent for professional League of Legends (LoL) esports statistics, live at [askfarsight.com](https://askfarsight.com/en) ([version française](https://askfarsight.com)).

Free, ad-free and no account required. Ask a question in English or French such as [Chovy's results at every Worlds](https://askfarsight.com/en?q=Chovy%27s+results+at+every+Worlds), [Faker vs Chovy](https://askfarsight.com/en?q=Faker+vs+Chovy) or [Azir stats at Worlds 2025](https://askfarsight.com/en?q=Azir+stats+at+Worlds+2025). The interface shows four steps: resolving entities and aliases, building a guarded query, executing with self-correction on empty or failing queries, and formatting a sortable table, one-sentence summary and links to Leaguepedia source pages. A game timeline also plots minute-by-minute gold and objectives when Riot game files exist. Every answer has a shareable URL (`/?q=...` or `/en?q=...`) that renders server-side with a summary card computed without the LLM.

## Key pages

- [Competition hubs](https://askfarsight.com/en/competitions): full title history, champion meta, single-game records and dragon stats for Worlds, MSI, First Stand, EWC, LCK, LEC, LPL, LCS, LFL and EMEA Masters
- [Win-rate study](https://askfarsight.com/en/study): measured win rates for blue vs red side, dragon souls, Elder Dragon, gold leads at 15 minutes and first objectives
- [Tool comparison](https://askfarsight.com/en/compare): factual comparison of Farsight with Leaguepedia, Liquipedia, gol.gg, Oracle's Elixir, DPM.lol and Bo3.gg
- [How it works](https://askfarsight.com/en/how-it-works): pipeline architecture, coverage and data limits

## Stack

Next.js App Router and React, TypeScript, AI SDK 7 with OpenRouter, Postgres (Neon in production) and Node **26** on Vercel. Bun manages dependencies and local scripts. Langfuse is optional; Cloudflare R2 stores the raw Riot game JSON used for timelines.

Common questions run through typed, parameterized SQL tools. The language model steps in only when deterministic rules do not cover the question. Generated SQL goes through a static guard (single `SELECT`, allow-listed views and columns, no server functions, forced `LIMIT`), then runs in Postgres inside a `READ ONLY` transaction as `farsight_sql` (which can read only the `v_*` views) under a 4-second `statement_timeout` with server-side row and byte caps. Errors and missing data return distinct messages.

## Run locally

Install the Bun version pinned in `package.json`, Node 26, `zstd`, `psql`, authenticated `gh`, and Docker (or a local Postgres 18 server), then run:

```sh
bun install --frozen-lockfile
cp .env.example .env
bun scripts/ci/data.ts
docker run -d --name farsight-pg --shm-size=1g -p 5432:5432 -e POSTGRES_PASSWORD=postgres -e POSTGRES_INITDB_ARGS="--locale=C.UTF-8" postgres:18
until pg_isready -h localhost -p 5432; do sleep 1; done
psql postgres://postgres:postgres@localhost:5432/postgres -c "CREATE DATABASE farsight_test"
psql postgres://postgres:postgres@localhost:5432/postgres -v app_password="'local'" -f db/roles.sql
DATABASE_OWNER_URL=postgres://postgres:postgres@localhost:5432/postgres bun run db:load
export DATABASE_URL=postgres://farsight_app:local@localhost:5432/postgres
bun run dev
```

The app reads Postgres at `DATABASE_URL` as the read-only role `farsight_app` and fails on the first query if unset. `db:load` derives rows from the raw cache in `data/raw` (`scripts/data/derive.ts`) and loads them: `bun scripts/ci/data.ts` restores the pinned CI snapshot ([ci/data.json](ci/data.json)); `bun run data:fetch` rebuilds the raw cache from Leaguepedia. See [docs/postgres.md](docs/postgres.md) for drivers, roles, migrations and production setup.

Without an OpenRouter key, deterministic tools still work and the text-to-SQL fallback reports itself unavailable. To enable the model, set a capped `OPENROUTER_API_KEY`; `OPENROUTER_MODEL` overrides the default model. Keep secrets in `.env` only and never commit them.

Optional environment variables are documented in [.env.example](.env.example). The three `LANGFUSE_*` variables enable tracing; `FEEDBACK_SECRET` (at least 32 random characters) signs feedback submissions. The app uses read-only `R2_READ_*` keys; write keys are restricted to ingestion.

## Data and sources

- [Leaguepedia](https://lol.fandom.com/wiki/League_of_Legends_Esports_Wiki) provides tournaments, scoreboards, players, aliases, standings and links to Riot game JSON under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Every answer links back to its source pages. The database and derived fixtures retain this attribution and license.
- [Data Dragon](https://developer.riotgames.com/docs/lol#data-dragon) provides champion, item and rune names and icons. League of Legends and all associated properties belong to Riot Games; this independent project is not affiliated with or endorsed by Riot Games.
- Exact coverage is defined in [leagues.ts](src/lib/domain/leagues.ts): international tournaments (Worlds, MSI, First Stand, Esports World Cup), major leagues (LCK with OGN Champions and KeSPA Cup, LPL, LEC with EU LCS, LCS with NA LCS), regional and tier-2 leagues (LJL, PCS, VCS, LCP, LTA North and South, CBLOL, LCK CL, EMEA Masters and EU Masters, LFL, LFL Div 2, Spain's LES / SuperLiga / SuperLiga Orange and 2nd Division). Queries spanning a league rename include historical names and display a note.

The daily "Postgres update" workflow fetches new matches and loads Neon (`db:load`); production reads updated data within five minutes without redeploying. To rebuild locally from sources:

```sh
bun run data:fetch
bun run db:load
```

`data:fetch` respects the Leaguepedia throttle and resumes from disk cache. `bun run db:load` validates derived rows before loading Postgres. Full details live in [AGENTS.md](AGENTS.md), [docs/postgres.md](docs/postgres.md) and [docs/deploy.md](docs/deploy.md). Schema migrations (`db/migrations/NNNN_name.sql`) are additive and checksummed; changing in-game stat definitions requires bumping `DERIVE_VERSION` and recomputing summaries.

## Verify changes

```sh
export TEST_DATABASE_URL=postgres://postgres:postgres@localhost:5432/farsight_test
bun run verify
```

`bun run verify` runs `verify:code` (lint, typecheck, normal and randomized tests, production build, database-free page checks) and `verify:answers` (deterministic eval excluding timelines) in parallel. Both require Postgres: `TEST_DATABASE_URL` for tests, `DATABASE_URL` for the eval and build ([docs/postgres.md](docs/postgres.md)). To run on every push: `git config core.hooksPath .githooks` (optional; `git push --no-verify` bypasses once).

Tests run server-side. The eval reads [eval/questions.json](eval/questions.json) with a pinned date and snapshot expectations. Cases requiring an LLM are marked unverified in deterministic mode; timeline cases require local JSON or R2 and are excluded from secret-free CI. `bun run eval:candidates` proposes new eval cases from production Langfuse traces in a private local report outside the repository ([docs/eval-candidates.md](docs/eval-candidates.md)): visitor text never enters git.

PR CI selects checks from changed paths and loads an offline Postgres from the [pinned snapshot](ci/data.json). Branch protection requires `PR checks`.

## Limits and privacy

Coverage depends on Leaguepedia and is neither exhaustive nor live. In-game stats cover only games with Riot JSON files; **no Riot in-game data exists for the LPL** in this source. Farsight reports that gap instead of fabricating a figure. Years before 2011 and future years return an explicit message. Ambiguous names may require clarification, and relaxed filters are noted.

Questions may be sent to OpenRouter and the model provider, and to Langfuse when enabled. Tracing masks common personal data; avoid entering personal information. No visitor ID or IP address is stored in traces. Feedback tokens carry an expiring signature, and per-instance rate limits complement Vercel firewall rules.

Bundle checks (`bun run size`) keep every server function below 250 MB uncompressed and ensure no SQLite file ships. Hobby quotas and key caps can temporarily disable the LLM fallback. Numerical summaries are conservative: any LLM wording that drops or alters measured figures falls back to the deterministic summary.

## License

Code is under the [MIT license](LICENSE). The Geist Mono font used for share cards (`src/app/brand/fonts`) is under the [SIL Open Font License 1.1](src/app/brand/fonts/OFL.txt). The database and fixtures derived from Leaguepedia remain under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) with attribution to Leaguepedia. League of Legends names and icons belong to Riot Games and are excluded from these licenses.

## Audits

[docs/audits/](docs/audits/) and [docs/audits/cleanup.md](docs/audits/cleanup.md) record past audits, exclusions and verification decisions.

---

## Français

Farsight ([askfarsight.com](https://askfarsight.com)) est un agent de recherche open source (licence MIT), gratuit, sans publicité et sans compte pour explorer les statistiques de l'esport League of Legends depuis 2011 : Worlds, MSI, First Stand, EWC, LCK, LPL, LEC, LCS, LFL, LFL Div 2 et EMEA Masters.

Chaque question en français ou en anglais passe par quatre étapes visibles (compréhension des noms et alias, requête SQL typée ou générée en lecture seule, exécution avec correction éventuelle, tableau triable avec synthèse et citations Leaguepedia). Voir aussi les [fiches compétitions](https://askfarsight.com/competitions), l'[étude sur les taux de victoire](https://askfarsight.com/etude), le [comparatif des outils](https://askfarsight.com/comparatif) et [Comment Farsight fonctionne](https://askfarsight.com/comment-ca-marche).
