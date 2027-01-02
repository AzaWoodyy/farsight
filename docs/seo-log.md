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
| 2027-01-01 | #235 | `/`, `/en`, `/comment-ca-marche`, `/en/how-it-works`, `/llms.txt`, `/sitemap.xml` | P0 SEO/AEO fixes: `x-default` to `/en`, deduplicated `Person` + `WebApplication` disambiguation JSON-LD, bilingual `/llms.txt`, freshness alignment. | Clean indexing and hreflang validation; higher `generativeAi` impressions on `/en`. | 2027-02-01 | pending |
| 2027-01-01 | #237 | `/?q=…`, `/en?q=…`, `/q`, `/en/q` | Server-rendered deterministic answers in `/q` and `/en/q` HTML while keeping home canonical and rules-only execution. | AI crawlers and link previews read full answer HTML with HTTP 200 and zero LLM cost. | 2027-02-01 | pending |
| 2027-01-01 | #238 | `/comparatif`, `/en/compare`, `/etude`, `/en/study`, `/sitemap.xml` | Added bilingual tool comparison page and build-time win-rate data study (blue side, dragon souls, Elder, gold at 15 min, first objectives). | Indexing of all four URLs in Search Console and Bing; non-brand impressions on comparison and study topics. | 2027-02-01 | pending |
| 2027-01-01 | #239 | `/competitions`, `/en/competitions`, `/competitions/[slug]`, `/en/competitions/[slug]`, `/sitemap.xml` | Added 10 curated bilingual static competition hubs (Worlds, MSI, First Stand, EWC, LCK, LEC, LPL, LCS, LFL, EMEA Masters) with JSON-LD and IndexNow submission. | Indexing of all 22 competition URLs; impressions on competition winners, meta and records queries. | 2027-02-01 | pending |
| 2027-01-01 | #243 | `/etude`, `/en/study`, `/competitions/*`, `/comparatif`, `/en/compare`, `/comment-ca-marche`, `/en/how-it-works` | Cross-linked study and competition hubs, tightened statistical caveats, added `dateModified` to JSON-LD and aligned docs. | Improved crawl discovery across content pages and valid structured data timestamps. | 2027-02-01 | pending |
| 2027-01-01 | #244 | `/`, `/en` | Added persistent top navigation plus competition hubs and data study discovery bands on both home pages. | Lower crawl depth to hubs and study; higher internal clicks from home pages. | 2027-02-01 | pending |
