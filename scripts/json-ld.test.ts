import { expect, test } from "bun:test";
import { howJsonLdScript, jsonLdScript, pageJsonLdScript } from "../src/app/brand/json-ld";
import { absoluteUrl } from "../src/app/brand/site";
import { COMPARE } from "../src/app/compare/content";
import { LOCALES, PATHS } from "../src/app/i18n/locales";
import { SHELL } from "../src/app/i18n/shell";
import { STUDY } from "../src/app/study/content";

type GraphNode = {
  "@type": string;
  "@id"?: string;
  url?: string;
  name?: string;
  headline?: string;
  description?: string;
  image?: string;
  datePublished?: string;
  dateModified?: string;
  inLanguage?: string | string[];
  alternateName?: string[];
  author?: { "@id"?: string };
  publisher?: { "@id"?: string };
  sameAs?: string[];
  disambiguatingDescription?: string;
  featureList?: string[];
  softwareHelp?: { "@type": string; "@id": string; url: string; name: string };
  mainEntityOfPage?: { "@id": string };
  isPartOf?: { "@id": string };
  isBasedOn?: { "@type": string; name: string; license: string };
  about?: { "@id"?: string; "@type"?: string; name?: string };
  breadcrumb?: { "@id": string };
  itemListElement?: { "@type": string; position: number; name: string; item: string }[];
};

type GraphDoc = { "@context": string; "@graph": GraphNode[] };

const parse = (script: string): GraphDoc => JSON.parse(script);

test("home descriptions keep LoL and stay single-sentence under 150 characters", () => {
  for (const locale of LOCALES) {
    const { description } = SHELL[locale];

    expect(description).toContain("LoL");
    expect(description).toContain("LFL");
    expect(description).toContain("EMEA Masters");
    expect(description).toContain("2011");
    expect(description.length).toBeLessThan(150);
  }
});

test("compare and study descriptions stay under 150 characters and study meta titles stay concise", () => {
  for (const locale of LOCALES) {
    expect(COMPARE[locale].description.length).toBeLessThan(150);
    expect(STUDY[locale].description.length).toBeLessThan(150);
    expect(STUDY[locale].metaTitle.length).toBeLessThan(52);
  }
});

test("home JSON-LD deduplicates Person, separates locale app ids and disambiguates Farsight", () => {
  for (const locale of LOCALES) {
    const raw = jsonLdScript(locale);
    const doc = parse(raw);
    const persons = doc["@graph"].filter((n) => n["@type"] === "Person");
    const website = doc["@graph"].find((n) => n["@type"] === "WebSite");
    const app = doc["@graph"].find((n) => n["@type"] === "WebApplication");

    expect(raw).not.toContain("<");
    expect(raw).not.toContain("FAQPage");
    expect(raw).not.toContain("SearchAction");
    expect(persons).toHaveLength(1);
    expect(persons[0]?.["@id"]).toBe("https://www.enzoneault.dev/#person");
    expect(persons[0]?.sameAs).toEqual(["https://github.com/AzaWoodyy", "https://www.linkedin.com/in/enzoneault"]);
    expect(website?.inLanguage).toEqual(["fr", "en"]);
    expect(website?.alternateName).toContain("Farsight LoL");
    expect(website?.alternateName).toContain("askfarsight.com");
    expect(website?.author).toEqual({ "@id": "https://www.enzoneault.dev/#person" });
    expect(app?.["@id"]).toBe(`https://askfarsight.com/#app-${locale}`);
    expect(app?.author).toEqual({ "@id": "https://www.enzoneault.dev/#person" });
    expect(app?.disambiguatingDescription).toContain("Farsight Alteration");
    expect(app?.featureList?.length).toBeGreaterThanOrEqual(4);
    expect(app?.softwareHelp?.["@type"]).toBe("WebPage");
  }
});

test("how-it-works JSON-LD links WebPage and BreadcrumbList to the locale app and escapes <", () => {
  for (const locale of LOCALES) {
    const raw = howJsonLdScript(locale, "How <script>", "Description");
    const doc = parse(raw);
    const page = doc["@graph"].find((n) => n["@type"] === "WebPage");
    const breadcrumb = doc["@graph"].find((n) => n["@type"] === "BreadcrumbList");
    const home = parse(jsonLdScript(locale));
    const app = home["@graph"].find((n) => n["@type"] === "WebApplication");

    expect(raw).not.toContain("<");
    expect(raw).toContain("\\u003cscript>");
    expect(raw).not.toContain("FAQPage");
    expect(raw).not.toContain("SearchAction");
    expect(raw).not.toContain("dateModified");
    expect(page?.["@id"]).toBe(app?.softwareHelp?.["@id"]);
    expect(page?.isPartOf).toEqual({ "@id": "https://askfarsight.com/#website" });
    expect(page?.about).toEqual({ "@id": `https://askfarsight.com/#app-${locale}` });
    expect(breadcrumb?.["@id"]).toBeTruthy();
    expect(page?.breadcrumb?.["@id"]).toBe(breadcrumb?.["@id"]);
    expect(breadcrumb?.itemListElement?.map((i) => i.position)).toEqual([1, 2]);

    const datedDoc = parse(howJsonLdScript(locale, "How", "Description", "2027-01-01"));
    const datedPage = datedDoc["@graph"].find((n) => n["@type"] === "WebPage");

    expect(datedPage?.dateModified).toBe("2027-01-01");
  }
});

test("compare and study JSON-LD link nodes, omit unset dateModified and escape < across locales", () => {
  for (const locale of LOCALES) {
    const homeUrl = absoluteUrl(PATHS.home[locale]);
    const compareUrl = absoluteUrl(PATHS.compare[locale]);

    const compareRaw = pageJsonLdScript({
      locale,
      page: "compare",
      title: "Farsight vs <script>",
      description: "Compare tools",
      dateModified: "2027-01-01",
    });

    const compareDoc = parse(compareRaw);
    const comparePage = compareDoc["@graph"].find((n) => n["@type"] === "WebPage");
    const compareBreadcrumb = compareDoc["@graph"].find((n) => n["@type"] === "BreadcrumbList");

    expect(compareRaw).not.toContain("<");
    expect(compareRaw).toContain("\\u003cscript>");
    expect(compareRaw).not.toContain("FAQPage");
    expect(compareRaw).not.toContain("SearchAction");
    expect(compareDoc["@graph"].map((n) => n["@type"])).toEqual(["WebPage", "BreadcrumbList"]);
    expect(comparePage?.["@id"]).toBe(`${compareUrl}#webpage`);
    expect(comparePage?.url).toBe(compareUrl);
    expect(comparePage?.inLanguage).toBe(locale);
    expect(comparePage?.isPartOf).toEqual({ "@id": "https://askfarsight.com/#website" });
    expect(comparePage?.breadcrumb).toEqual({ "@id": `${compareUrl}#breadcrumb` });
    expect(comparePage?.dateModified).toBe("2027-01-01");
    expect(compareBreadcrumb?.["@id"]).toBe(`${compareUrl}#breadcrumb`);
    expect(compareBreadcrumb?.itemListElement?.map((i) => [i.position, i.item])).toEqual([
      [1, homeUrl],
      [2, compareUrl],
    ]);

    const studyUrl = absoluteUrl(PATHS.study[locale]);

    const studyRaw = pageJsonLdScript({
      locale,
      page: "study",
      title: "Study <title>",
      description: "Win rates",
      datePublished: "2027-01-01",
      article: true,
    });

    const studyDoc = parse(studyRaw);
    const person = studyDoc["@graph"].find((n) => n["@type"] === "Person");
    const studyPage = studyDoc["@graph"].find((n) => n["@type"] === "WebPage");
    const studyBreadcrumb = studyDoc["@graph"].find((n) => n["@type"] === "BreadcrumbList");
    const article = studyDoc["@graph"].find((n) => n["@type"] === "Article");

    expect(studyRaw).not.toContain("<");
    expect(studyRaw).toContain("\\u003ctitle>");
    expect(studyRaw).not.toContain("FAQPage");
    expect(studyRaw).not.toContain("SearchAction");
    expect(studyDoc["@graph"].map((n) => n["@type"])).toEqual(["Person", "WebPage", "BreadcrumbList", "Article"]);
    expect(person?.["@id"]).toBe("https://www.enzoneault.dev/#person");
    expect(studyPage?.["@id"]).toBe(`${studyUrl}#webpage`);
    expect(studyPage?.dateModified).toBeUndefined();
    expect(studyRaw).not.toContain("dateModified");
    expect(studyBreadcrumb?.itemListElement?.map((i) => [i.position, i.item])).toEqual([
      [1, homeUrl],
      [2, studyUrl],
    ]);
    expect(article?.["@id"]).toBe(`${studyUrl}#article`);
    expect(article?.headline).toBe("Study <title>");
    expect(article?.url).toBe(studyUrl);
    expect(article?.image).toBe(absoluteUrl(locale === "fr" ? "/opengraph-image" : "/en/opengraph-image"));
    expect(article?.datePublished).toBe("2027-01-01");
    expect(article?.inLanguage).toBe(locale);
    expect(article?.mainEntityOfPage).toEqual({ "@id": `${studyUrl}#webpage` });
    expect(article?.isPartOf).toEqual({ "@id": "https://askfarsight.com/#website" });
    expect(article?.author).toEqual({ "@id": "https://www.enzoneault.dev/#person" });
    expect(article?.publisher).toEqual({ "@id": "https://www.enzoneault.dev/#person" });
    expect(article?.about?.name).toBe("League of Legends");
    expect(article?.isBasedOn?.name).toBe("Leaguepedia");
  }
});
