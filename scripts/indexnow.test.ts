import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { INDEXNOW_KEY } from "../src/app/brand/site";
import { sitemapUrls, submission } from "./indexnow";

const SITEMAP = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
<url>
<loc>https://askfarsight.com</loc>
<xhtml:link rel="alternate" hreflang="en" href="https://askfarsight.com/en" />
<lastmod>2026-11-28</lastmod>
</url>
<url>
<loc>https://askfarsight.com/en</loc>
</url>
<url>
<loc>https://askfarsight.com/en</loc>
</url>
<url>
<loc>https://elsewhere.example/page?a=1&amp;b=2</loc>
</url>
</urlset>`;

test("IndexNow gets each page of the sitemap once, never an alternate or another host", () => {
  expect(sitemapUrls(SITEMAP, "https://askfarsight.com")).toEqual(["https://askfarsight.com", "https://askfarsight.com/en"]);
});

test("the submission points at the key file the site serves", () => {
  expect(submission("https://askfarsight.com", ["https://askfarsight.com"])).toEqual({
    host: "askfarsight.com",
    key: INDEXNOW_KEY,
    keyLocation: `https://askfarsight.com/${INDEXNOW_KEY}.txt`,
    urlList: ["https://askfarsight.com"],
  });
  expect(readFileSync(resolve(import.meta.dirname, "../public", `${INDEXNOW_KEY}.txt`), "utf8")).toBe(INDEXNOW_KEY);
});
