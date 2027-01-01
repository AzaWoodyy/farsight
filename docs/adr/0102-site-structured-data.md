# Structured data of the site

`src/app/brand/json-ld.ts` writes static schema.org JSON-LD scripts for the home pages (`jsonLdScript`), the how-it-works pages (`howJsonLdScript`), and the compare and study pages (`pageJsonLdScript`).

## Rules

- The structured data is static and covers only the site's stable pages: no answer has its own canonical URL (the canonical of a link to an answer stays the home page), so there is nothing per question to describe.
- Home pages (`/`, `/en`) emit a `@graph` with three nodes: a single deduplicated `Person` (`https://enzoneault.dev/#person`, with `sameAs: ["https://github.com/AzaWoodyy"]`) referenced by `@id` from the other nodes, `WebSite` (`#website`, `inLanguage: ["fr", "en"]`), and `WebApplication` with a distinct `@id` per locale (`#app-fr`, `#app-en`).
- `WebSite.name` is the name Google may show in results instead of the bare domain, and `alternateName` lists the accepted alternatives: the brand as it is searched (`"Farsight LoL"`, for the query "farsight lol") and the domain. Keep both; they are what Google's site-name feature reads.
- `WebApplication` includes `disambiguatingDescription` (distinguishing Farsight from Riot Games' Farsight Alteration trinket and unrelated organizations named Farsight), localized `featureList`, and `softwareHelp` pointing to the locale's how-it-works `#webpage`.
- How-it-works pages (`/comment-ca-marche`, `/en/how-it-works`) emit a `@graph` with `WebPage` (linking `isPartOf` to `#website`, `about` to `#app-<locale>`, and `breadcrumb` to `#breadcrumb`) and `BreadcrumbList`. Do not add `FAQPage` or `SearchAction`, both retired by Google.
- Compare (`/comparatif`, `/en/compare`) and study (`/etude`, `/en/study`) pages use `pageJsonLdScript` to emit `WebPage` and `BreadcrumbList`; the study pages also include the deduplicated `Person` and an `Article` node linking `mainEntityOfPage` to `#webpage` and `isBasedOn` to Leaguepedia.
- All serializers escape every `<` as `\u003c` after `JSON.stringify`: the result is an inline script body, and no string in it (a description, a catalog text) may be able to close the script tag.
