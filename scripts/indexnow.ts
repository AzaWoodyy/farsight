import { INDEXNOW_KEY, SITE } from "../src/app/brand/site";

const ENDPOINT = "https://api.indexnow.org/indexnow";
const ACCEPTED = new Set([200, 202]);

export function sitemapUrls(xml: string, site: string): string[] {
  const { host } = new URL(site);
  const urls = [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((match) => match[1]!.replaceAll("&amp;", "&"));

  return [...new Set(urls)].filter((url) => new URL(url).host === host);
}

export function submission(site: string, urlList: string[]) {
  const { host, origin } = new URL(site);

  return { host, key: INDEXNOW_KEY, keyLocation: `${origin}/${INDEXNOW_KEY}.txt`, urlList };
}

const ATTEMPTS = 6;
const PAUSE_MS = 10_000;

export async function read(url: string, pause: (ms: number) => Promise<void> = Bun.sleep): Promise<string> {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });

    if (response.ok) return response.text();

    if (attempt === ATTEMPTS) throw new Error(`${url}: HTTP ${response.status} after ${ATTEMPTS} attempts`);

    await pause(PAUSE_MS);
  }
}

async function main(): Promise<void> {
  const site = SITE.url;
  const body = submission(site, sitemapUrls(await read(`${site}/sitemap.xml`), site));

  if (body.urlList.length === 0) throw new Error(`${site}/sitemap.xml lists no page of ${body.host}`);

  if ((await read(body.keyLocation)).trim() !== INDEXNOW_KEY) throw new Error(`${body.keyLocation} does not hold the IndexNow key`);

  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(30_000),
  });

  if (!ACCEPTED.has(response.status)) throw new Error(`IndexNow refused the submission: HTTP ${response.status} ${await response.text()}`);

  console.log(`IndexNow: ${body.urlList.length} pages of ${body.host} submitted (HTTP ${response.status})`);
}

if (import.meta.main) await main();
