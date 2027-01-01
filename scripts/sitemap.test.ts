import { expect, test } from "bun:test";
import { COMPARE_UPDATED } from "../src/app/compare/content";
import { COMPETITION_SLUGS } from "../src/app/competitions/catalog";
import { pageMetadata, sitemapEntries } from "../src/app/i18n/metadata";
import { LEGAL_UPDATED } from "../src/app/legal/content";
import robots from "../src/app/robots";
import sitemap from "../src/app/sitemap";

test("the sitemap dates each page with its own day and keeps its alternates", () => {
  const entries = sitemapEntries({
    home: "2026-11-17",
    competitions: "2026-11-17",
    how: "2026-11-17",
    compare: "2027-01-01",
    study: "2026-11-17",
    legal: "2026-11-15",
  });

  const byUrl = Object.fromEntries(entries.map((e) => [e.url, e]));

  const expectedHubUrls = COMPETITION_SLUGS.flatMap((slug) => [
    `https://askfarsight.com/competitions/${slug}`,
    `https://askfarsight.com/en/competitions/${slug}`,
  ]);

  expect(Object.keys(byUrl)).toEqual([
    "https://askfarsight.com",
    "https://askfarsight.com/en",
    "https://askfarsight.com/competitions",
    "https://askfarsight.com/en/competitions",
    "https://askfarsight.com/comment-ca-marche",
    "https://askfarsight.com/en/how-it-works",
    "https://askfarsight.com/comparatif",
    "https://askfarsight.com/en/compare",
    "https://askfarsight.com/etude",
    "https://askfarsight.com/en/study",
    "https://askfarsight.com/mentions-legales",
    "https://askfarsight.com/en/legal-notice",
    ...expectedHubUrls,
  ]);
  expect(byUrl["https://askfarsight.com"]?.lastModified).toBe("2026-11-17");
  expect(byUrl["https://askfarsight.com/competitions"]?.lastModified).toBe("2026-11-17");
  expect(byUrl["https://askfarsight.com/competitions/worlds"]?.lastModified).toBe("2026-11-17");
  expect(byUrl["https://askfarsight.com/en/competitions/lpl"]?.lastModified).toBe("2026-11-17");
  expect(byUrl["https://askfarsight.com/comparatif"]?.lastModified).toBe("2027-01-01");
  expect(byUrl["https://askfarsight.com/en/compare"]?.lastModified).toBe("2027-01-01");
  expect(byUrl["https://askfarsight.com/etude"]?.lastModified).toBe("2026-11-17");
  expect(byUrl["https://askfarsight.com/en/study"]?.lastModified).toBe("2026-11-17");
  expect(byUrl["https://askfarsight.com/mentions-legales"]?.lastModified).toBe("2026-11-15");
  expect(byUrl["https://askfarsight.com/en"]?.alternates?.languages).toEqual({
    fr: "https://askfarsight.com",
    en: "https://askfarsight.com/en",
    "x-default": "https://askfarsight.com/en",
  });
  expect(byUrl["https://askfarsight.com/comment-ca-marche"]?.alternates?.languages?.["x-default"]).toBe("https://askfarsight.com/en/how-it-works");
  expect(byUrl["https://askfarsight.com/comparatif"]?.alternates?.languages).toEqual({
    fr: "https://askfarsight.com/comparatif",
    en: "https://askfarsight.com/en/compare",
    "x-default": "https://askfarsight.com/en/compare",
  });
  expect(byUrl["https://askfarsight.com/etude"]?.alternates?.languages).toEqual({
    fr: "https://askfarsight.com/etude",
    en: "https://askfarsight.com/en/study",
    "x-default": "https://askfarsight.com/en/study",
  });
  expect(byUrl["https://askfarsight.com/mentions-legales"]?.alternates?.languages?.["x-default"]).toBe("https://askfarsight.com/en/legal-notice");
  expect(byUrl["https://askfarsight.com/competitions/lck"]?.alternates?.languages).toEqual({
    fr: "https://askfarsight.com/competitions/lck",
    en: "https://askfarsight.com/en/competitions/lck",
    "x-default": "https://askfarsight.com/en/competitions/lck",
  });
  expect(byUrl["https://askfarsight.com/en/competitions/lck"]?.alternates?.languages).toEqual({
    fr: "https://askfarsight.com/competitions/lck",
    en: "https://askfarsight.com/en/competitions/lck",
    "x-default": "https://askfarsight.com/en/competitions/lck",
  });
  expect(pageMetadata("fr", "home").alternates?.languages).toEqual({ fr: "/", en: "/en", "x-default": "/en" });

  for (const entry of entries) expect(entry).not.toHaveProperty("changeFrequency");
});

test("sitemap wires COMPARE_UPDATED and LEGAL_UPDATED across all routes", () => {
  const entries = sitemap();
  const byUrl = Object.fromEntries(entries.map((e) => [e.url, e]));

  expect(entries).toHaveLength(12 + COMPETITION_SLUGS.length * 2);
  expect(byUrl["https://askfarsight.com/comparatif"]?.lastModified).toBe(COMPARE_UPDATED);
  expect(byUrl["https://askfarsight.com/en/compare"]?.lastModified).toBe(COMPARE_UPDATED);
  expect(byUrl["https://askfarsight.com/mentions-legales"]?.lastModified).toBe(LEGAL_UPDATED);
  expect(byUrl["https://askfarsight.com/en/legal-notice"]?.lastModified).toBe(LEGAL_UPDATED);
});

test("pageMetadata preserves parent Open Graph images and sets article type when requested", () => {
  const parent = { openGraph: { images: [{ url: "https://askfarsight.com/opengraph-image" }] } };
  const studyMeta = pageMetadata("fr", "study", { title: "Study", description: "Desc" }, parent, "article");
  const compareMeta = pageMetadata("en", "compare", { title: "Compare", description: "Desc" }, parent);

  expect(studyMeta.openGraph).toMatchObject({ type: "article", url: "/etude", images: parent.openGraph.images });
  expect(compareMeta.openGraph).toMatchObject({ type: "website", url: "/en/compare", images: parent.openGraph.images });
});

test("a page without a known day gets no lastModified", () => {
  const entries = sitemapEntries({ legal: "2026-11-15" });

  expect(entries[0]?.lastModified).toBeUndefined();
  expect(entries.find((e) => e.url.endsWith("/competitions/worlds"))?.lastModified).toBeUndefined();
});

test("robots.txt lets a link preview fetch its image, and nothing else under /api/", () => {
  expect(robots().rules).toEqual({ userAgent: "*", allow: ["/", "/api/card"], disallow: "/api/" });
});
