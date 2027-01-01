import { expect, test } from "bun:test";
import { pageJsonLdScript } from "../src/app/brand/json-ld";
import { sitemapEntries } from "../src/app/i18n/metadata";
import robots from "../src/app/robots";

test("the sitemap dates each page with its own day and keeps its alternates", () => {
  const entries = sitemapEntries({
    home: "2026-11-17",
    how: "2026-11-17",
    compare: "2027-01-01",
    study: "2026-11-17",
    legal: "2026-11-15",
  });

  const byUrl = Object.fromEntries(entries.map((e) => [e.url, e]));

  expect(Object.keys(byUrl)).toEqual([
    "https://askfarsight.com",
    "https://askfarsight.com/en",
    "https://askfarsight.com/comment-ca-marche",
    "https://askfarsight.com/en/how-it-works",
    "https://askfarsight.com/comparatif",
    "https://askfarsight.com/en/compare",
    "https://askfarsight.com/etude",
    "https://askfarsight.com/en/study",
    "https://askfarsight.com/mentions-legales",
    "https://askfarsight.com/en/legal-notice",
  ]);
  expect(entries.map((e) => e.lastModified)).toEqual([
    "2026-11-17",
    "2026-11-17",
    "2026-11-17",
    "2026-11-17",
    "2027-01-01",
    "2027-01-01",
    "2026-11-17",
    "2026-11-17",
    "2026-11-15",
    "2026-11-15",
  ]);
  expect(byUrl["https://askfarsight.com/en"]?.alternates?.languages).toEqual({
    fr: "https://askfarsight.com",
    en: "https://askfarsight.com/en",
    "x-default": "https://askfarsight.com",
  });
  expect(byUrl["https://askfarsight.com/en/compare"]?.alternates?.languages).toEqual({
    fr: "https://askfarsight.com/comparatif",
    en: "https://askfarsight.com/en/compare",
    "x-default": "https://askfarsight.com/comparatif",
  });
  expect(byUrl["https://askfarsight.com/en/study"]?.alternates?.languages).toEqual({
    fr: "https://askfarsight.com/etude",
    en: "https://askfarsight.com/en/study",
    "x-default": "https://askfarsight.com/etude",
  });

  for (const entry of entries) expect(entry).not.toHaveProperty("changeFrequency");
});

test("a page without a known day gets no lastModified", () => {
  expect(sitemapEntries({ legal: "2026-11-15" })[0]?.lastModified).toBeUndefined();
});

test("page JSON-LD emits WebPage and BreadcrumbList, adds Article on study, and escapes <", () => {
  const compareJson = pageJsonLdScript({
    locale: "en",
    page: "compare",
    title: "Farsight vs <script>",
    description: "Compare tools",
    dateModified: "2027-01-01",
  });

  expect(compareJson).not.toContain("<");
  expect(compareJson).toContain("\\u003cscript>");
  expect(compareJson).not.toContain("FAQPage");
  expect(compareJson).not.toContain("SearchAction");

  const compareGraph = JSON.parse(compareJson)["@graph"];

  expect(compareGraph.map((n: { "@type": string }) => n["@type"])).toEqual(["WebPage", "BreadcrumbList"]);

  const studyJson = pageJsonLdScript({
    locale: "fr",
    page: "study",
    title: "Étude empirique",
    description: "Données Riot",
    dateModified: "2027-01-01",
    article: true,
  });

  const studyGraph = JSON.parse(studyJson)["@graph"];

  expect(studyGraph.map((n: { "@type": string }) => n["@type"])).toEqual(["WebPage", "BreadcrumbList", "Article"]);
  expect(studyJson).not.toContain("FAQPage");
  expect(studyJson).not.toContain("SearchAction");
});

test("robots.txt lets a link preview fetch its image, and nothing else under /api/", () => {
  expect(robots().rules).toEqual({ userAgent: "*", allow: ["/", "/api/card"], disallow: "/api/" });
});
