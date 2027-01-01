import { expect, test } from "bun:test";
import { howJsonLdScript, jsonLdScript, pageJsonLdScript } from "../src/app/brand/json-ld";
import { LOCALES } from "../src/app/i18n/locales";
import { SHELL } from "../src/app/i18n/shell";

type GraphNode = {
  "@type": string;
  "@id"?: string;
  inLanguage?: string | string[];
  alternateName?: string[];
  author?: { "@id"?: string };
  sameAs?: string[];
  disambiguatingDescription?: string;
  featureList?: string[];
  softwareHelp?: { "@type": string; "@id": string; url: string; name: string };
  isPartOf?: { "@id": string };
  about?: { "@id"?: string; "@type"?: string };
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
    expect(persons[0]?.["@id"]).toBe("https://enzoneault.dev/#person");
    expect(persons[0]?.sameAs).toEqual(["https://github.com/AzaWoodyy"]);
    expect(website?.inLanguage).toEqual(["fr", "en"]);
    expect(website?.alternateName).toContain("Farsight LoL");
    expect(website?.alternateName).toContain("askfarsight.com");
    expect(website?.author).toEqual({ "@id": "https://enzoneault.dev/#person" });
    expect(app?.["@id"]).toBe(`https://askfarsight.com/#app-${locale}`);
    expect(app?.author).toEqual({ "@id": "https://enzoneault.dev/#person" });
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
    expect(page?.["@id"]).toBe(app?.softwareHelp?.["@id"]);
    expect(page?.isPartOf).toEqual({ "@id": "https://askfarsight.com/#website" });
    expect(page?.about).toEqual({ "@id": `https://askfarsight.com/#app-${locale}` });
    expect(breadcrumb?.["@id"]).toBeTruthy();
    expect(page?.breadcrumb?.["@id"]).toBe(breadcrumb?.["@id"]);
    expect(breadcrumb?.itemListElement?.map((i) => i.position)).toEqual([1, 2]);
  }
});

test("compare and study JSON-LD emit WebPage and BreadcrumbList, add Article and Person on study, and escape <", () => {
  const compareRaw = pageJsonLdScript({
    locale: "en",
    page: "compare",
    title: "Farsight vs <script>",
    description: "Compare tools",
    dateModified: "2027-01-01",
  });

  expect(compareRaw).not.toContain("<");
  expect(compareRaw).toContain("\\u003cscript>");
  expect(compareRaw).not.toContain("FAQPage");
  expect(compareRaw).not.toContain("SearchAction");
  expect(parse(compareRaw)["@graph"].map((n) => n["@type"])).toEqual(["WebPage", "BreadcrumbList"]);

  const studyRaw = pageJsonLdScript({
    locale: "fr",
    page: "study",
    title: "Étude empirique",
    description: "Données Riot",
    dateModified: "2027-01-01",
    article: true,
  });

  expect(studyRaw).not.toContain("<");
  expect(studyRaw).not.toContain("FAQPage");
  expect(studyRaw).not.toContain("SearchAction");
  expect(parse(studyRaw)["@graph"].map((n) => n["@type"])).toEqual(["Person", "WebPage", "BreadcrumbList", "Article"]);
});
