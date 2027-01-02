import { wikiUrl } from "@/lib/sources/wiki-url";
import { COMPETITION_INDEX_META, competitionPath, type CompetitionSpec } from "../competitions/catalog";
import { type Locale, type PageKey, PATHS, PUBLIC_LOCALES } from "../i18n/locales";
import { SHELL } from "../i18n/shell";
import { absoluteUrl, SITE } from "./site";

const PERSON_ID = "https://www.enzoneault.dev/#person";
const WEBSITE_ID = `${SITE.url}/#website`;
const appId = (locale: Locale) => `${SITE.url}/#app-${locale}`;
const howPageId = (locale: Locale) => `${absoluteUrl(PATHS.how[locale])}#webpage`;

const authorNode = {
  "@type": "Person",
  "@id": PERSON_ID,
  name: "Enzo Neault",
  url: "https://www.enzoneault.dev",
  sameAs: ["https://github.com/AzaWoodyy", "https://www.linkedin.com/in/enzoneault"],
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

function breadcrumbList(id: string, items: { name: string; url: string }[]) {
  return {
    "@type": "BreadcrumbList",
    "@id": id,
    itemListElement: items.map((entry, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: entry.name,
      item: entry.url,
    })),
  };
}

type AboutNode =
  | { "@id": string }
  | typeof gameNode
  | { "@type": "Thing"; name: string; alternateName: string; sameAs: string };

type PageAbout = AboutNode | AboutNode[];

const pageWithBreadcrumb = (
  locale: Locale,
  id: string,
  url: string,
  name: string,
  description: string,
  trail: { name: string; url: string }[],
  about: PageAbout,
  dateModified?: string | null,
) => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": id,
      url,
      name,
      description,
      inLanguage: locale,
      isPartOf: { "@id": WEBSITE_ID },
      about,
      breadcrumb: { "@id": `${url}#breadcrumb` },
      dateModified: dateModified || undefined,
    },
    breadcrumbList(`${url}#breadcrumb`, trail),
  ],
});

export type PageJsonLdInput = {
  locale: Locale;
  page: PageKey;
  title: string;
  description: string;
  datePublished?: string;
  dateModified?: string;
  article?: boolean;
};

const pageJsonLd = ({ locale, page, title, description, datePublished, dateModified, article = false }: PageJsonLdInput) => {
  const url = absoluteUrl(PATHS[page][locale]);
  const homeUrl = absoluteUrl(PATHS.home[locale]);
  const imageUrl = absoluteUrl(locale === "fr" ? "/opengraph-image" : "/en/opengraph-image");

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

  const breadcrumb = breadcrumbList(`${url}#breadcrumb`, [
    { name: SITE.name, url: homeUrl },
    { name: title, url },
  ]);

  const articleNode = {
    "@type": "Article",
    "@id": `${url}#article`,
    headline: title,
    description,
    url,
    image: imageUrl,
    inLanguage: locale,
    mainEntityOfPage: { "@id": `${url}#webpage` },
    isPartOf: { "@id": WEBSITE_ID },
    author: authorRef,
    publisher: authorRef,
    about: gameNode,
    isBasedOn: leaguepediaDataset(locale),
    datePublished,
    dateModified,
  };

  return {
    "@context": "https://schema.org",
    "@graph": article ? [authorNode, webPage, breadcrumb, articleNode] : [webPage, breadcrumb],
  };
};

const serialize = (graph: ReturnType<typeof homeJsonLd> | ReturnType<typeof pageWithBreadcrumb> | ReturnType<typeof pageJsonLd>) =>
  JSON.stringify(graph).replace(/</g, "\\u003c");

export const jsonLdScript = (locale: Locale) => serialize(homeJsonLd(locale));

export const howJsonLdScript = (locale: Locale, title: string, description: string, dateModified?: string | null) => {
  const howUrl = absoluteUrl(PATHS.how[locale]);

  return serialize(
    pageWithBreadcrumb(
      locale,
      howPageId(locale),
      howUrl,
      title,
      description,
      [
        { name: SITE.name, url: absoluteUrl(PATHS.home[locale]) },
        { name: title, url: howUrl },
      ],
      { "@id": appId(locale) },
      dateModified,
    ),
  );
};

export const pageJsonLdScript = (input: PageJsonLdInput) => serialize(pageJsonLd(input));

export function competitionIndexJsonLd(locale: Locale, dateModified?: string | null): string {
  const url = absoluteUrl(competitionPath(locale));
  const meta = COMPETITION_INDEX_META[locale];

  return serialize(
    pageWithBreadcrumb(
      locale,
      `${url}#webpage`,
      url,
      meta.title,
      meta.description,
      [
        { name: SITE.name, url: absoluteUrl(PATHS.home[locale]) },
        { name: SHELL[locale].footer.competitions, url },
      ],
      gameNode,
      dateModified,
    ),
  );
}

export function competitionHubJsonLd(locale: Locale, spec: CompetitionSpec, dateModified?: string | null): string {
  const indexUrl = absoluteUrl(competitionPath(locale));
  const url = absoluteUrl(competitionPath(locale, spec.slug));

  return serialize(
    pageWithBreadcrumb(
      locale,
      `${url}#webpage`,
      url,
      spec.metaTitle[locale],
      spec.metaDescription[locale],
      [
        { name: SITE.name, url: absoluteUrl(PATHS.home[locale]) },
        { name: SHELL[locale].footer.competitions, url: indexUrl },
        { name: spec.short, url },
      ],
      [
        {
          "@type": "Thing",
          name: spec.name[locale],
          alternateName: spec.short,
          sameAs: wikiUrl(spec.wikiPage),
        },
        gameNode,
      ],
      dateModified,
    ),
  );
}
