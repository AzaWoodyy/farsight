# SEO and AEO reporting

Two local, read-only scripts track search performance and structured visitor demand without adding cookies, GA4, or changes to the app routes.

- `bun run seo:report` (`scripts/seo-report.ts`): queries the Google Search Console Search Analytics API (`scope: "overall"` and `scope: "generativeAi"`), optionally queries the Bing Webmaster API, and runs public technical checks against `askfarsight.com`.
- `bun run seo:demand` (`scripts/seo-demand.ts`): aggregates structured, non-PII demand counts from Langfuse `answer-question` and `understand-question` observations.

## Privacy and output safety

This repository is public.

- Reports are written outside the repository in `~/.farsight/seo/` (`0700` directory, `0600` files, created with `wx` so existing files or symlinks are never overwritten).
- Passing `--out` inside any git repository is refused unless `git check-ignore` ignores every output file.
- Never commit traffic counts, click or impression totals, visitor questions, trace IDs, session IDs, secrets, or private dashboard URLs. Keep them in `~/.farsight/seo/`.
- Neither script prints secrets, raw visitor questions, Search Console or Bing search queries, or traffic numbers to stdout. Stdout prints only compact status lines and structural counts.
- Public change notes belong in [seo-log.md](seo-log.md).

## Capture a manual baseline first

Before automating monthly snapshots, record a one-time baseline in your local `~/.farsight/seo/` folder.

1. Open Google Search Console, go to Performance > Search results, select the last 28 days, and export both the Overall view and the Generative AI view.
2. Open Bing Webmaster Tools, check Search Performance (pages and queries) for the last 28 days, and save the export in `~/.farsight/seo/`.
3. If you use Vercel Analytics or Speed Insights, note any baseline referrer or Core Web Vitals figures in the same local folder. Keep all exports outside git.

## Credentials setup

Both scripts read environment variables from `.env`, `.env.local`, or `~/.farsight/seo.env` (`seo:demand` also reads `~/.farsight/langfuse.env`). Keep private files at mode `600`:

```sh
mkdir -p ~/.farsight && chmod 700 ~/.farsight
touch ~/.farsight/seo.env && chmod 600 ~/.farsight/seo.env
```

### Google Search Console OAuth (`webmasters.readonly`)

`seo:report` calls the official REST endpoint `POST https://www.googleapis.com/webmasters/v3/sites/{siteUrl}/searchAnalytics/query` with `type: "web"` across `scope: "overall"` and `scope: "generativeAi"`. It never uses the deprecated `/mcp` endpoint.

1. Open Google Cloud Console and enable the **Google Search Console API**.
2. Create an OAuth 2.0 Client ID (Desktop app) and configure the OAuth consent screen for your own Google account.
3. Authorize the single read-only scope `https://www.googleapis.com/auth/webmasters.readonly` and obtain a refresh token (for example via Google OAuth Playground with your own client credentials, or a local OAuth flow).
4. Add the variables to `~/.farsight/seo.env` (or `.env`):

```sh
GSC_SITE_URL=sc-domain:askfarsight.com
GSC_CLIENT_ID=...
GSC_CLIENT_SECRET=...
GSC_REFRESH_TOKEN=...
```

For a quick one-off run, you can set `GSC_ACCESS_TOKEN=...` instead of the refresh-token triple. If Google credentials are absent, `seo:report` prints a setup hint, skips the Google section, and still runs the other sections.

Reading the Google Search Console numbers:

- `overall` already includes `generativeAi`. Never add them together. The report computes regular search as `overall - generativeAi` (clamped at 0).
- Under `scope: "overall"`, the script queries `page`, `query`, `country`, `device`, and `date` (including a page-2 query filter for positions 10–20 in the private markdown report). Google omits average position and the `query` dimension under `scope: "generativeAi"`, so the script queries only `page`, `country`, `device`, and `date` there.
- When generative AI impressions are below Google's reporting threshold, Google returns empty rows. The script marks the section as empty and skips AI dimension calls.

### Bing Webmaster Tools (optional)

1. In Bing Webmaster Tools, open Settings > API Access and generate an API key.
2. Add `BING_WEBMASTER_API_KEY=...` to `~/.farsight/seo.env` (or `.env`).

The script uses `SITE_URL` (`https://askfarsight.com` by default) for Bing's `GetPageStats` and `GetQueryStats` endpoints. If the key is unset, the Bing section is skipped.

### Langfuse (`seo:demand`)

`seo:demand` uses the same read-only variables as [eval-candidates.md](eval-candidates.md): `LANGFUSE_PUBLIC_KEY`, `LANGFUSE_SECRET_KEY`, and `LANGFUSE_BASE_URL` (from `.env`, `.env.local`, `~/.farsight/langfuse.env`, or `~/.farsight/seo.env`).

It reads `answer-question` and `understand-question` observations via `GET /api/public/v2/observations` and aggregates six structured dimensions: `route`, `locale`, `league`, `team`, `player`, and `year`. Questions matching `EXAMPLES` (`src/app/home-examples-data.ts`) or `PROOF_QUESTIONS` (`src/app/home-proofs-data.ts`) are excluded so built-in suggestions do not inflate demand. Values appearing fewer than `--min` times (default `2`) are filtered out.

## Running the scripts

```sh
# Full report (last 28 days vs previous 28 days, 3-day GSC lag)
bun run seo:report

# Public technical checks only (robots.txt, sitemap.xml, llms.txt, HTTP 200 on sitemap URLs)
bun run seo:report --checks-only

# Custom window, lag, target site, or output directory
bun run seo:report --days=28 --lag=3 --site=https://askfarsight.com --out=/tmp/seo-check

# Skip public technical checks
bun run seo:report --no-checks

# Langfuse demand aggregation (last 30 days, production, min count 2)
bun run seo:demand

# Custom window, threshold, or Langfuse environment
bun run seo:demand --days=90 --min=3 --env=production
```

Outputs are saved as:

- `~/.farsight/seo/report-YYYY-MM-DD.json` and `report-YYYY-MM-DD.md`
- `~/.farsight/seo/demand-YYYY-MM-DD.json` and `demand-YYYY-MM-DD.md`

Running a script twice on the same day writes `-2` rather than overwriting the first snapshot.

## Monthly cadence

Run both scripts once a month (for example on the first Monday of the month, after the 3-day Search Console lag settles):

1. Run `bun run seo:report` and inspect `~/.farsight/seo/report-YYYY-MM-DD.md` for technical regressions, `overall` vs `generativeAi` shifts, and top pages.
2. Run `bun run seo:demand --days=30 --min=2` and inspect `~/.farsight/seo/demand-YYYY-MM-DD.md` for recurring competitions, teams, players, and routes visitors actually ask about.
3. Review entries in [seo-log.md](seo-log.md) whose 28-day review date has passed, and update their public status without copying private metrics into git.
