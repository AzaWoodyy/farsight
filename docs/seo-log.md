# SEO and AEO change log

This file records public search and crawlability changes made to `askfarsight.com` so each change can be reviewed after 28 days.

## Privacy boundary

This repository is public. Never put private numbers or visitor data in this file:

- No click counts, impression counts, CTR figures, or traffic charts.
- No visitor questions, search queries, trace IDs, or session IDs.
- No private Search Console, Bing, Langfuse, or Vercel dashboard URLs.

Keep raw metrics and snapshots in `~/.farsight/seo/` using `bun run seo:report` and `bun run seo:demand` (see [seo-reporting.md](seo-reporting.md)).

## Entry format

Add one row per shipped SEO or AEO change:

- **Date**: UTC date the change reached production (`YYYY-MM-DD`).
- **PR / commit**: PR number or commit SHA on `main`.
- **URLs touched**: public paths or patterns affected (for example `/`, `/en`, `/sitemap.xml`).
- **Change summary**: concrete description of what changed in code, metadata, or crawlable assets.
- **Expected signal**: observable outcome to check locally (for example "URLs indexed in Search Console", "higher share of `generativeAi` impressions on `/en`", "HTTP 200 without redirect").
- **28-day review date**: `Date + 31 days` (28-day window plus 3-day Search Console lag).
- **Status**: `pending`, `reviewed (kept)`, `reviewed (iterated)`, or `reverted`.

## Log

| Date | PR / commit | URLs touched | Change summary | Expected signal | 28-day review date | Status |
|---|---|---|---|---|---|---|
| _YYYY-MM-DD_ | _#PR_ | _/path_ | _Short factual description of the change_ | _Observable signal checked in local report_ | _YYYY-MM-DD_ | _pending_ |
