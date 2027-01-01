import { type Locale, type PageKey, PATHS, PUBLIC_LOCALES } from "../i18n/locales";
import { SHELL } from "../i18n/shell";
import { absoluteUrl, SITE } from "./site";

const PERSON_ID = "https://enzoneault.dev/#person";
const WEBSITE_ID = `${SITE.url}/#website`;
const appId = (locale: Locale) => `${SITE.url}/#app-${locale}`;
const howPageId = (locale: Locale) => `${absoluteUrl(PATHS.how[locale])}#webpage`;

const authorNode = {
  "@type": "Person",
  "@id": PERSON_ID,
  name: "Enzo Neault",
  url: "https://www.enzoneault.dev",
  sameAs: ["https://github.com/AzaWoodyy"],
};

const authorRef = { "@id": PERSON_ID };

const gameNode = { "@type": "VideoGame", name: "League of Legends", alternateName: "LoL" };

const leaguepediaDataset = (locale: Locale) => ({
  "@type": "Dataset",
  name: "Leaguepedia",
  description: SHELL[locale].dataset,
  url: "https://lol.fandom.com",
  creator: { "@type": "Organization", name: "Leaguepedia", url: "https://lol.fandom.com" },
  license: "https://creativecommons.org/licenses/by-sa/3.0/",
});

const APP_DETAILS: Record<Locale, { disambiguatingDescription: string; featureList: string[] }> = {
  fr: {
    disambiguatingDescription:
      "Agent de recherche web gratuit sur les statistiques de l'esport League of Legends (askfarsight.com), distinct de la relique Altération divinatoire (Farsight Alteration) du jeu et de toute entreprise ou organisation nommée Farsight.",
    featureList: [
      "Recherche en langage naturel sur l'esport League of Legends depuis 2011 (français et anglais)",
      "Parcours de joueurs et d'équipes, duels en tête-à-tête, séries en BO et classements de tournois",
      "Statistiques de champions (picks, bans, winrate, items, runes) et statistiques en partie issues des fichiers Riot (or, CS, XP à 10/15/20 min, dragons, courbes d'or)",
      "Couverture des tournois internationaux (Worlds, MSI, First Stand, EWC) et ligues majeures et régionales (LCK, LPL, LEC, LCS, LFL, EMEA Masters)",
      "Tableaux triables avec citations vers Leaguepedia, mis à jour chaque jour, gratuit et sans compte",
    ],
  },
  en: {
    disambiguatingDescription:
      "Free web research tool for professional League of Legends esports statistics (askfarsight.com), distinct from Riot Games' Farsight Alteration in-game trinket and unrelated companies or organizations named Farsight.",
    featureList: [
      "Natural-language search over professional League of Legends esports since 2011 (French and English)",
      "Player and team track records, head-to-head duels, best-of series and tournament standings",
      "Champion statistics (picks, bans, win rate, items, runes) and Riot in-game stats (gold, CS, XP at 10/15/20 min, dragons, gold curves)",
      "Coverage of international events (Worlds, MSI, First Stand, EWC) and major and regional leagues (LCK, LPL, LEC, LCS, LFL, EMEA Masters)",
      "Sortable tables citing Leaguepedia source pages, updated daily, free with no account required",
    ],
  },
};

const homeJsonLd = (locale: Locale) => ({
  "@context": "https://schema.org",
  "@graph": [
    authorNode,
    {
      "@type": "WebSite",
      "@id": WEBSITE_ID,
      url: SITE.url,
      name: SITE.name,
      alternateName: [`${SITE.name} LoL`, `Ask ${SITE.name}`, new URL(SITE.url).host],
      description: SHELL[locale].description,
      sameAs: [SITE.repo],
      inLanguage: [...PUBLIC_LOCALES],
      author: authorRef,
    },
    {
      "@type": "WebApplication",
      "@id": appId(locale),
      name: SITE.name,
      alternateName: [`${SITE.name} LoL`, `Ask ${SITE.name}`],
      url: absoluteUrl(PATHS.home[locale]),
      description: SHELL[locale].description,
      disambiguatingDescription: APP_DETAILS[locale].disambiguatingDescription,
      sameAs: [SITE.repo],
      inLanguage: locale,
      applicationCategory: "ReferenceApplication",
      operatingSystem: "Web",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
      featureList: APP_DETAILS[locale].featureList,
      softwareHelp: {
        "@type": "WebPage",
        "@id": howPageId(locale),
        url: absoluteUrl(PATHS.how[locale]),
        name: SHELL[locale].footer.how,
      },
      about: gameNode,
      author: authorRef,
      isBasedOn: leaguepediaDataset(locale),
    },
  ],
});

const howJsonLd = (locale: Locale, title: string, description: string) => {
  const howUrl = absoluteUrl(PATHS.how[locale]);
  const homeUrl = absoluteUrl(PATHS.home[locale]);

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": howPageId(locale),
        url: howUrl,
        name: title,
        description,
        inLanguage: locale,
        isPartOf: { "@id": WEBSITE_ID },
        about: { "@id": appId(locale) },
        breadcrumb: { "@id": `${howUrl}#breadcrumb` },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${howUrl}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE.name, item: homeUrl },
          { "@type": "ListItem", position: 2, name: title, item: howUrl },
        ],
      },
    ],
  };
};

export type PageJsonLdInput = {
  locale: Locale;
  page: PageKey;
  title: string;
  description: string;
  dateModified?: string;
  article?: boolean;
};

const pageJsonLd = ({ locale, page, title, description, dateModified, article = false }: PageJsonLdInput) => {
  const url = absoluteUrl(PATHS[page][locale]);
  const homeUrl = absoluteUrl(PATHS.home[locale]);

  const webPage = {
    "@type": "WebPage",
    "@id": `${url}#webpage`,
    url,
    name: title,
    description,
    inLanguage: locale,
    isPartOf: { "@id": WEBSITE_ID },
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
    isPartOf: { "@id": WEBSITE_ID },
    author: authorRef,
    publisher: authorRef,
    about: gameNode,
    isBasedOn: leaguepediaDataset(locale),
    dateModified,
  };

  return {
    "@context": "https://schema.org",
    "@graph": article ? [authorNode, webPage, breadcrumb, articleNode] : [webPage, breadcrumb],
  };
};

const serialize = (graph: ReturnType<typeof homeJsonLd> | ReturnType<typeof howJsonLd> | ReturnType<typeof pageJsonLd>) =>
  JSON.stringify(graph).replace(/</g, "\\u003c");

export const jsonLdScript = (locale: Locale) => serialize(homeJsonLd(locale));

export const howJsonLdScript = (locale: Locale, title: string, description: string) =>
  serialize(howJsonLd(locale, title, description));

export const pageJsonLdScript = (input: PageJsonLdInput) => serialize(pageJsonLd(input));
