import { type Locale, type PageKey, PATHS } from "../i18n/locales";
import { SHELL } from "../i18n/shell";
import { absoluteUrl, SITE } from "./site";

const author = { "@type": "Person", "@id": "https://enzoneault.dev/#person", name: "Enzo Neault", url: "https://www.enzoneault.dev" };

const game = { "@type": "VideoGame", name: "League of Legends", alternateName: "LoL" };

const leaguepediaDataset = (locale: Locale) => ({
  "@type": "Dataset",
  name: "Leaguepedia",
  description: SHELL[locale].dataset,
  url: "https://lol.fandom.com",
  creator: { "@type": "Organization", name: "Leaguepedia", url: "https://lol.fandom.com" },
  license: "https://creativecommons.org/licenses/by-sa/3.0/",
});

const escapeScript = (json: string) => json.replace(/</g, "\\u003c");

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
      about: game,
      author,
      isBasedOn: leaguepediaDataset(locale),
    },
  ],
});

export const jsonLdScript = (locale: Locale) => escapeScript(JSON.stringify(jsonLd(locale)));

export type PageJsonLdInput = {
  locale: Locale;
  page: PageKey;
  title: string;
  description: string;
  dateModified?: string;
  article?: boolean;
};

export function pageJsonLdScript({ locale, page, title, description, dateModified, article = false }: PageJsonLdInput): string {
  const url = absoluteUrl(PATHS[page][locale]);
  const homeUrl = absoluteUrl(PATHS.home[locale]);

  const webPage = {
    "@type": "WebPage",
    "@id": `${url}#webpage`,
    url,
    name: title,
    description,
    inLanguage: locale,
    isPartOf: { "@id": `${SITE.url}/#website` },
    breadcrumb: { "@id": `${url}#breadcrumb` },
    dateModified,
  };

  const breadcrumb = {
    "@type": "BreadcrumbList",
    "@id": `${url}#breadcrumb`,
    itemListElement: [
      { "@type": "ListItem", position: 1, name: SITE.name, item: homeUrl },
      { "@type": "ListItem", position: 2, name: title, item: url },
    ],
  };

  const articleNode = {
    "@type": "Article",
    "@id": `${url}#article`,
    headline: title,
    description,
    url,
    inLanguage: locale,
    mainEntityOfPage: { "@id": `${url}#webpage` },
    isPartOf: { "@id": `${SITE.url}/#website` },
    author,
    publisher: author,
    about: game,
    isBasedOn: leaguepediaDataset(locale),
    dateModified,
  };

  const graph = article ? [webPage, breadcrumb, articleNode] : [webPage, breadcrumb];

  return escapeScript(JSON.stringify({ "@context": "https://schema.org", "@graph": graph }));
}
