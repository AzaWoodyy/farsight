import { COMPETITION_INDEX_META, competitionPath, type CompetitionSpec } from "../competitions/catalog";
import { type Locale, PATHS } from "../i18n/locales";
import { SHELL } from "../i18n/shell";
import { absoluteUrl, SITE } from "./site";

const author = { "@type": "Person", "@id": "https://enzoneault.dev/#person", name: "Enzo Neault", url: "https://www.enzoneault.dev" };

const serialize = (data: Record<string, string | Record<string, string | number | boolean | Record<string, string | number | boolean> | Record<string, string | number | boolean | Record<string, string>>[]>[]>) =>
  JSON.stringify(data).replace(/</g, "\\u003c");

const jsonLd = (locale: Locale) => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE.url}/#website`,
      url: SITE.url,
      name: SITE.name,
      alternateName: [`${SITE.name} LoL`, `Ask ${SITE.name}`, new URL(SITE.url).host],
      description: SHELL[locale].description,
      sameAs: [SITE.repo],
      inLanguage: locale,
      author,
    },
    {
      "@type": "WebApplication",
      "@id": `${SITE.url}/#app`,
      name: SITE.name,
      alternateName: [`${SITE.name} LoL`, `Ask ${SITE.name}`],
      url: absoluteUrl(PATHS.home[locale]),
      description: SHELL[locale].description,
      sameAs: [SITE.repo],
      inLanguage: locale,
      applicationCategory: "ReferenceApplication",
      operatingSystem: "Web",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
      about: { "@type": "VideoGame", name: "League of Legends", alternateName: "LoL" },
      author,
      isBasedOn: {
        "@type": "Dataset",
        name: "Leaguepedia",
        description: SHELL[locale].dataset,
        url: "https://lol.fandom.com",
        creator: { "@type": "Organization", name: "Leaguepedia", url: "https://lol.fandom.com" },
        license: "https://creativecommons.org/licenses/by-sa/3.0/",
      },
    },
  ],
});

export const jsonLdScript = (locale: Locale) => JSON.stringify(jsonLd(locale)).replace(/</g, "\\u003c");

function breadcrumbItems(items: { name: string; url: string }[]) {
  return items.map((item, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: item.name,
    item: item.url,
  }));
}

export function competitionIndexJsonLd(locale: Locale): string {
  const url = absoluteUrl(competitionPath(locale));
  const meta = COMPETITION_INDEX_META[locale];

  return serialize({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${url}#webpage`,
        url,
        name: meta.title,
        description: meta.description,
        inLanguage: locale,
        isPartOf: { "@id": `${SITE.url}/#website` },
        breadcrumb: { "@id": `${url}#breadcrumb` },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${url}#breadcrumb`,
        itemListElement: breadcrumbItems([
          { name: SITE.name, url: absoluteUrl(PATHS.home[locale]) },
          { name: SHELL[locale].footer.competitions, url },
        ]),
      },
    ],
  });
}

export function competitionHubJsonLd(locale: Locale, spec: CompetitionSpec): string {
  const indexUrl = absoluteUrl(competitionPath(locale));
  const url = absoluteUrl(competitionPath(locale, spec.slug));

  return serialize({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${url}#webpage`,
        url,
        name: spec.metaTitle[locale],
        description: spec.metaDescription[locale],
        inLanguage: locale,
        isPartOf: { "@id": `${SITE.url}/#website` },
        breadcrumb: { "@id": `${url}#breadcrumb` },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${url}#breadcrumb`,
        itemListElement: breadcrumbItems([
          { name: SITE.name, url: absoluteUrl(PATHS.home[locale]) },
          { name: SHELL[locale].footer.competitions, url: indexUrl },
          { name: spec.short, url },
        ]),
      },
    ],
  });
}
