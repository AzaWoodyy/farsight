import { afterEach, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { INDEXNOW_KEY } from "../src/app/brand/site";
import { read, sitemapUrls, submission } from "./indexnow";

const KEY_URL = `https://askfarsight.com/${INDEXNOW_KEY}.txt`;
const realFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = realFetch;
});

function serve(answer: (call: number) => Response) {
  const requested: string[] = [];
  globalThis.fetch = Object.assign(async (input: string | URL | Request) => {
    requested.push(String(input));

    return answer(requested.length);
  }, { preconnect: realFetch.preconnect });

  return requested;
}

function recordPauses() {
  const pauses: number[] = [];

  const pause = async (ms: number) => {
    pauses.push(ms);
  };

  return { pauses, pause };
}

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

test("a key file that answers 404 right after the deployment is read again until it is served", async () => {
  const requested = serve((call) => (call < 3 ? new Response("", { status: 404 }) : new Response(INDEXNOW_KEY)));
  const { pauses, pause } = recordPauses();

  expect(await read(KEY_URL, pause)).toBe(INDEXNOW_KEY);
  expect(requested).toEqual([KEY_URL, KEY_URL, KEY_URL]);
  expect(pauses).toEqual([10_000, 10_000]);
});

test("a page that is never served fails after six attempts with its last status", async () => {
  const requested = serve(() => new Response("", { status: 404 }));
  const { pauses, pause } = recordPauses();

  await expect(read(KEY_URL, pause)).rejects.toThrow(`${KEY_URL}: HTTP 404 after 6 attempts`);
  expect(requested).toHaveLength(6);
  expect(pauses).toEqual([10_000, 10_000, 10_000, 10_000, 10_000]);
});
