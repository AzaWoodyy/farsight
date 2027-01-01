import type { FetchLike } from "./io";

export type SitemapEntry = { loc: string; lastmod: string | null };

export type ParsedSitemap = {
  urls: SitemapEntry[];
  foreignUrls: number;
  latestLastmod: string | null;
};

export type UrlCheck = {
  url: string;
  status: number | null;
  ok: boolean;
  error: string | null;
};

export type TechnicalChecks = {
  siteUrl: string;
  robots: { url: string; status: number | null; ok: boolean; sitemaps: string[]; error: string | null };
  sitemap: {
    url: string;
    status: number | null;
    ok: boolean;
    urlCount: number;
    foreignUrls: number;
    latestLastmod: string | null;
    error: string | null;
  };
  llms: { url: string; status: number | null; ok: boolean; bytes: number; error: string | null };
  urls: UrlCheck[];
  allOk: boolean;
};

export function parseRobotsSitemaps(text: string): string[] {
  const sitemaps: string[] = [];

  for (const rawLine of text.split(/\r?\n/)) {
    const match = /^\s*sitemap\s*:\s*(\S+)/i.exec(rawLine);

    if (match) sitemaps.push(match[1]);
  }

  return [...new Set(sitemaps)];
}

function unescapeXml(value: string): string {
  return value
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&apos;", "'");
}

export function parseSitemap(xml: string, siteUrl: string): ParsedSitemap {
  const { host } = new URL(siteUrl);
  const seen = new Set<string>();
  const urls: SitemapEntry[] = [];
  let foreignUrls = 0;
  let latestLastmod: string | null = null;

  for (const block of xml.matchAll(/<url\b[^>]*>([\s\S]*?)<\/url>/gi)) {
    const content = block[1];
    const locMatch = /<loc>\s*([^<]+?)\s*<\/loc>/i.exec(content);

    if (!locMatch) continue;
    const loc = unescapeXml(locMatch[1]);
    let parsedUrl: URL;

    try {
      parsedUrl = new URL(loc);
    } catch {
      foreignUrls += 1;
      continue;
    }

    if (parsedUrl.host !== host) {
      foreignUrls += 1;
      continue;
    }

    if (seen.has(loc)) continue;
    seen.add(loc);

    const modMatch = /<lastmod>\s*([^<]+?)\s*<\/lastmod>/i.exec(content);
    const lastmod = modMatch ? unescapeXml(modMatch[1]) : null;

    if (lastmod && (!latestLastmod || lastmod > latestLastmod)) latestLastmod = lastmod;
    urls.push({ loc, lastmod });
  }

  return { urls, foreignUrls, latestLastmod };
}

async function fetchText(url: string, fetchImpl: FetchLike): Promise<{ status: number | null; text: string; error: string | null }> {
  try {
    const response = await fetchImpl(url, { redirect: "manual", signal: AbortSignal.timeout(15_000) });
    const text = await response.text();

    return { status: response.status, text, error: null };
  } catch (err) {
    return { status: null, text: "", error: err instanceof Error ? err.message : String(err) };
  }
}

export async function runTechnicalChecks(siteUrl: string, fetchImpl: FetchLike = fetch): Promise<TechnicalChecks> {
  const origin = siteUrl.replace(/\/+$/, "");
  const robotsUrl = `${origin}/robots.txt`;
  const sitemapUrl = `${origin}/sitemap.xml`;
  const llmsUrl = `${origin}/llms.txt`;

  const [robotsRes, sitemapRes, llmsRes] = await Promise.all([
    fetchText(robotsUrl, fetchImpl),
    fetchText(sitemapUrl, fetchImpl),
    fetchText(llmsUrl, fetchImpl),
  ]);

  const parsedSitemap = sitemapRes.status === 200 ? parseSitemap(sitemapRes.text, origin) : { urls: [], foreignUrls: 0, latestLastmod: null };
  const urlChecks: UrlCheck[] = [];

  for (const entry of parsedSitemap.urls) {
    try {
      const response = await fetchImpl(entry.loc, { redirect: "manual", signal: AbortSignal.timeout(15_000) });
      await response.body?.cancel();
      urlChecks.push({ url: entry.loc, status: response.status, ok: response.status === 200, error: null });
    } catch (err) {
      urlChecks.push({ url: entry.loc, status: null, ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  }

  const robotsSitemaps = robotsRes.status === 200 ? parseRobotsSitemaps(robotsRes.text) : [];
  const llmsBytes = llmsRes.status === 200 ? Buffer.byteLength(llmsRes.text, "utf8") : 0;
  const robotsOk = robotsRes.status === 200 && robotsSitemaps.length > 0;
  const sitemapOk = sitemapRes.status === 200 && parsedSitemap.urls.length > 0 && parsedSitemap.foreignUrls === 0;
  const llmsOk = llmsRes.status === 200 && llmsBytes > 0;
  const urlsOk = urlChecks.length > 0 && urlChecks.every((u) => u.ok);

  return {
    siteUrl: origin,
    robots: {
      url: robotsUrl,
      status: robotsRes.status,
      ok: robotsOk,
      sitemaps: robotsSitemaps,
      error: robotsRes.error,
    },
    sitemap: {
      url: sitemapUrl,
      status: sitemapRes.status,
      ok: sitemapOk,
      urlCount: parsedSitemap.urls.length,
      foreignUrls: parsedSitemap.foreignUrls,
      latestLastmod: parsedSitemap.latestLastmod,
      error: sitemapRes.error,
    },
    llms: {
      url: llmsUrl,
      status: llmsRes.status,
      ok: llmsOk,
      bytes: llmsBytes,
      error: llmsRes.error,
    },
    urls: urlChecks,
    allOk: robotsOk && sitemapOk && llmsOk && urlsOk,
  };
}
