import { afterEach, describe, expect, test } from "bun:test";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fetchBingSection, parseWcfDate, summarizeBingRows } from "./seo/bing";
import { parseRobotsSitemaps, parseSitemap, runTechnicalChecks } from "./seo/checks";
import {
  buildGscSummary,
  compareDimensionRows,
  dateWindows,
  deriveRegularMetrics,
  extractDailyRows,
  fetchGscSection,
  GSC_ENDPOINT_BASE,
  gscEndpoint,
  gscQueryBody,
} from "./seo/gsc";
import { checkReportDir, type FetchLike, loadEnv, pickReportFiles, writePrivateReport } from "./seo/io";
import { formatSeoReportMarkdown, type SeoReportPayload } from "./seo/report-markdown";

const tempDirs: string[] = [];

function makeTempDir(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  tempDirs.push(dir);

  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();

    if (dir) rmSync(dir, { recursive: true, force: true });
  }
});

describe("dateWindows", () => {
  test("computes two consecutive 28-day UTC windows behind the lag", () => {
    const w = dateWindows(new Date("2026-12-31T15:30:00Z"), 28, 3);

    expect(w.current).toEqual({ startDate: "2026-12-01", endDate: "2026-12-28" });
    expect(w.previous).toEqual({ startDate: "2026-11-03", endDate: "2026-11-30" });
  });
});

describe("GSC request and aggregation", () => {
  test("targets the official Search Analytics REST API and never the deprecated MCP endpoint", () => {
    const url = gscEndpoint("sc-domain:example.test");

    expect(url).toBe(`${GSC_ENDPOINT_BASE}/sc-domain%3Aexample.test/searchAnalytics/query`);
    expect(url).not.toContain("/mcp");

    const totalsReq = gscQueryBody({ startDate: "2026-12-01", endDate: "2026-12-28" }, "generativeAi", [], 1);

    expect(totalsReq).toEqual({
      startDate: "2026-12-01",
      endDate: "2026-12-28",
      type: "web",
      scope: "generativeAi",
      rowLimit: 1,
    });

    const pageReq = gscQueryBody({ startDate: "2026-12-01", endDate: "2026-12-28" }, "overall", ["page"], 250);

    expect(pageReq.dimensions).toEqual(["page"]);
  });

  test("subtracts generativeAi from overall instead of adding them and computes deltas", () => {
    const summary = buildGscSummary(
      "sc-domain:example.test",
      { rows: [{ keys: [], clicks: 120, impressions: 2000, ctr: 0.06, position: 8.2 }] },
      { rows: [{ keys: [], clicks: 100, impressions: 1600, ctr: 0.0625, position: 9.0 }] },
      { rows: [{ keys: [], clicks: 30, impressions: 500, ctr: 0.06 }] },
      { rows: [{ keys: [], clicks: 20, impressions: 400, ctr: 0.05 }] },
      { page: [], country: [], device: [], date: [] },
      { page: [], country: [], device: [], date: [] },
    );

    expect(summary.overall.delta.clicks).toBe(20);
    expect(summary.overall.delta.clicksPct).toBeCloseTo(20, 5);
    expect(summary.overall.delta.position).toBeCloseTo(-0.8, 5);

    expect(summary.generativeAi.empty).toBe(false);
    expect(summary.generativeAi.current.position).toBeNull();
    expect(summary.generativeAi.delta.clicks).toBe(10);
    expect(summary.generativeAi.delta.clicksPct).toBeCloseTo(50, 5);

    expect(summary.regularDerived.current).toEqual({ clicks: 90, impressions: 1500, ctr: 0.06, position: null });
    expect(summary.regularDerived.previous).toEqual({ clicks: 80, impressions: 1200, ctr: 80 / 1200, position: null });
    expect(summary.regularDerived.current.clicks + summary.generativeAi.current.clicks).toBe(summary.overall.current.clicks);

    expect(summary.aiShare.currentClicksPct).toBeCloseTo(25, 5);
    expect(summary.aiShare.currentImpressionsPct).toBeCloseTo(25, 5);
  });

  test("clamps derived regular metrics at zero when generativeAi exceeds overall", () => {
    const derived = deriveRegularMetrics(
      { clicks: 10, impressions: 100, ctr: 0.1, position: 5 },
      { clicks: 12, impressions: 110, ctr: 12 / 110, position: null },
    );

    expect(derived).toEqual({ clicks: 0, impressions: 0, ctr: 0, position: null });
  });

  test("handles empty generativeAi responses cleanly without querying AI breakdowns", async () => {
    const windows = dateWindows(new Date("2026-12-31T00:00:00Z"), 28, 3);
    const calls: { url: string; body: string }[] = [];

    const mockFetch: FetchLike = async (input, init) => {
      const url = String(input);
      const body = String(init?.body ?? "");
      calls.push({ url, body });

      if (url.includes("oauth2.googleapis.com/token")) {
        return new Response(JSON.stringify({ access_token: "fresh-token" }), { status: 200 });
      }

      const req = JSON.parse(body);

      if (req.scope === "generativeAi") return new Response(JSON.stringify({}), { status: 200 });

      if (!req.dimensions) {
        return new Response(JSON.stringify({ rows: [{ keys: [], clicks: 40, impressions: 800, ctr: 0.05, position: 7.5 }] }), { status: 200 });
      }

      return new Response(
        JSON.stringify({ rows: [{ keys: ["https://example.test/"], clicks: 40, impressions: 800, ctr: 0.05, position: 7.5 }] }),
        { status: 200 },
      );
    };

    const section = await fetchGscSection(
      {
        siteUrl: "https://example.test/",
        accessToken: "",
        clientId: "cid",
        clientSecret: "csecret",
        refreshToken: "rtoken",
      },
      windows,
      mockFetch,
    );

    expect(section.status).toBe("ok");

    if (section.status !== "ok") return;
    expect(section.generativeAi.empty).toBe(true);
    expect(section.generativeAi.current.impressions).toBe(0);
    expect(section.breakdowns.generativeAi.page).toEqual([]);
    expect(section.breakdowns.overall.page).toHaveLength(1);

    const gscBodies = calls.flatMap((c) => (c.url.includes("searchAnalytics/query") ? [JSON.parse(c.body)] : []));
    const aiBreakdownCalls = gscBodies.filter((b) => b.scope === "generativeAi" && b.dimensions);
    const prevDateCalls = gscBodies.filter((b) => b.dimensions?.includes("date") && b.startDate === windows.previous.startDate);

    expect(aiBreakdownCalls).toEqual([]);
    expect(prevDateCalls).toEqual([]);
    expect(gscBodies.some((b) => b.dimensions?.includes("query"))).toBe(false);
  });

  test("returns skipped with setup hint when credentials are missing", async () => {
    const windows = dateWindows(new Date("2026-12-31T00:00:00Z"), 28, 3);

    const section = await fetchGscSection(
      { siteUrl: "", accessToken: "", clientId: "", clientSecret: "", refreshToken: "" },
      windows,
    );

    expect(section.status).toBe("skipped");

    if (section.status === "skipped") expect(section.hint).toContain("GSC_SITE_URL");
  });

  test("sorts current daily rows ascending without previous-window deltas and sorts pages by clicks desc", () => {
    const dates = extractDailyRows(
      {
        rows: [
          { keys: ["2026-12-03"], clicks: 5, impressions: 50, ctr: 0.1, position: 4 },
          { keys: ["2026-12-01"], clicks: 20, impressions: 100, ctr: 0.2, position: 3 },
        ],
      },
      true,
    );

    expect(dates.map((r) => r.date)).toEqual(["2026-12-01", "2026-12-03"]);
    expect(dates[0]).toEqual({ date: "2026-12-01", clicks: 20, impressions: 100, ctr: 0.2, position: 3 });

    const pages = compareDimensionRows(
      {
        rows: [
          { keys: ["https://example.test/b"], clicks: 2, impressions: 100, ctr: 0.02 },
          { keys: ["https://example.test/a"], clicks: 15, impressions: 50, ctr: 0.3 },
        ],
      },
      { rows: [] },
      false,
    );

    expect(pages.map((r) => r.key)).toEqual(["https://example.test/a", "https://example.test/b"]);
    expect(pages[0].current.position).toBeNull();
  });
});

describe("Bing Webmaster API", () => {
  test("parses WCF dates and aggregates current vs previous 28d windows", () => {
    expect(parseWcfDate("/Date(1764547200000-0700)/")).toBe("2025-12-01");
    expect(parseWcfDate("/Date(1764547200000)/")).toBe("2025-12-01");
    expect(parseWcfDate("not-a-date")).toBeNull();

    const windows = dateWindows(new Date("2026-12-31T00:00:00Z"), 28, 3);
    const ms = (day: string) => `/Date(${Date.parse(`${day}T00:00:00Z`)}-0800)/`;

    const summary = summarizeBingRows(
      [
        { Query: "https://example.test/", Clicks: 10, Impressions: 100, Date: ms("2026-12-10") },
        { Query: "https://example.test/", Clicks: 5, Impressions: 50, Date: ms("2026-12-20") },
        { Query: "https://example.test/", Clicks: 10, Impressions: 100, Date: ms("2026-11-15") },
        { Query: "https://example.test/old", Clicks: 99, Impressions: 999, Date: ms("2026-10-01") },
      ],
      windows,
    );

    expect(summary.current).toEqual({ clicks: 15, impressions: 150, ctr: 0.1 });
    expect(summary.previous).toEqual({ clicks: 10, impressions: 100, ctr: 0.1 });
    expect(summary.delta.clicks).toBe(5);
    expect(summary.delta.clicksPct).toBeCloseTo(50, 5);
    expect(summary.items.map((i) => i.key)).toEqual(["https://example.test/"]);
  });

  test("never leaks the API key when Bing returns an HTTP error", async () => {
    const secret = "bing-super-secret-key-999";
    const windows = dateWindows(new Date("2026-12-31T00:00:00Z"), 28, 3);
    const mockFetch: FetchLike = async () => new Response("Unauthorized", { status: 401 });

    const section = await fetchBingSection("https://example.test", secret, windows, mockFetch);

    expect(section.status).toBe("error");

    if (section.status === "error") {
      expect(section.error).toContain("HTTP 401");
      expect(section.error).not.toContain(secret);
    }
  });
});

describe("technical checks", () => {
  test("parses robots, sitemap with lastmod, llms.txt, and verifies HTTP 200 on sitemap URLs", async () => {
    const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://example.test</loc><lastmod>2026-12-20</lastmod></url>
  <url><loc>https://example.test/en</loc><lastmod>2026-12-24</lastmod></url>
  <url><loc>https://other.test/ignored</loc><lastmod>2026-12-29</lastmod></url>
</urlset>`;

    expect(parseRobotsSitemaps("User-agent: *\nSitemap: https://example.test/sitemap.xml\n")).toEqual([
      "https://example.test/sitemap.xml",
    ]);

    const parsed = parseSitemap(sitemapXml, "https://example.test");

    expect(parsed.urls).toHaveLength(2);
    expect(parsed.foreignUrls).toBe(1);
    expect(parsed.latestLastmod).toBe("2026-12-24");

    const mockFetch: FetchLike = async (input) => {
      const url = String(input);

      if (url.endsWith("/robots.txt")) return new Response("User-agent: *\nSitemap: https://example.test/sitemap.xml", { status: 200 });

      if (url.endsWith("/sitemap.xml")) return new Response(sitemapXml, { status: 200 });

      if (url.endsWith("/llms.txt")) return new Response("# Example\n", { status: 200 });

      if (url === "https://example.test" || url === "https://example.test/en") return new Response("ok", { status: 200 });

      return new Response("not found", { status: 404 });
    };

    const result = await runTechnicalChecks("https://example.test/", mockFetch);

    expect(result.allOk).toBe(true);
    expect(result.sitemap.urlCount).toBe(2);
    expect(result.sitemap.latestLastmod).toBe("2026-12-24");
    expect(result.llms.ok).toBe(true);
    expect(result.urls.every((u) => u.status === 200)).toBe(true);
  });
});

describe("report directory safety guard and file permissions", () => {
  test("refuses an output directory inside this git repository", () => {
    const repoPath = resolve(import.meta.dirname, "..", "docs");

    expect(() => checkReportDir(repoPath, ["report-2026-12-31.json", "report-2026-12-31.md"])).toThrow(/inside a git repository/);
  });

  test("refuses a symlink pointing inside this git repository", () => {
    const outside = makeTempDir("seo-symlink-");
    const link = join(outside, "escape");
    symlinkSync(resolve(import.meta.dirname, "..", "docs"), link);

    expect(() => checkReportDir(link, ["report-2026-12-31.json"])).toThrow(/inside a git repository/);
  });

  test("allows a git-ignored directory inside a git repo", () => {
    const repo = makeTempDir("seo-ignored-repo-");
    execFileSync("git", ["-C", repo, "init"], { stdio: "ignore" });
    writeFileSync(join(repo, ".gitignore"), "private-seo/\n");
    const ignored = join(repo, "private-seo");

    expect(checkReportDir(ignored, ["report-2026-12-31.json", "report-2026-12-31.md"])).toContain("private-seo");
  });

  test("writes 0700 directory and 0600 files outside git and avoids same-day collisions", () => {
    const parent = makeTempDir("seo-out-");
    const target = join(parent, "reports");
    const firstFiles = pickReportFiles(target, "report", "2026-12-31");

    expect(firstFiles).toEqual({ json: "report-2026-12-31.json", md: "report-2026-12-31.md" });

    const written1 = writePrivateReport(target, firstFiles, "{}", "# ok");

    expect(statSync(written1.dir).mode & 0o777).toBe(0o700);
    expect(statSync(written1.jsonPath).mode & 0o777).toBe(0o600);
    expect(statSync(written1.mdPath).mode & 0o777).toBe(0o600);

    const secondFiles = pickReportFiles(target, "report", "2026-12-31");

    expect(secondFiles).toEqual({ json: "report-2026-12-31-2.json", md: "report-2026-12-31-2.md" });
  });

  test("loads credentials from env first and falls back to env file", () => {
    const dir = makeTempDir("seo-env-");
    const envFile = join(dir, "seo.env");
    writeFileSync(envFile, 'GSC_SITE_URL="sc-domain:example.test"\nexport BING_WEBMASTER_API_KEY=from-file\n');

    const loaded = loadEnv(["GSC_SITE_URL", "BING_WEBMASTER_API_KEY"], [envFile], { BING_WEBMASTER_API_KEY: "from-env" });

    expect(Object.fromEntries(loaded)).toEqual({ GSC_SITE_URL: "sc-domain:example.test", BING_WEBMASTER_API_KEY: "from-env" });
  });
});

describe("markdown rendering", () => {
  test("renders overall, generativeAi, regular derived, and threshold note clearly", () => {
    const windows = dateWindows(new Date("2026-12-31T00:00:00Z"), 28, 3);

    const gsc = buildGscSummary(
      "sc-domain:example.test",
      { rows: [{ keys: [], clicks: 50, impressions: 1000, ctr: 0.05, position: 6.0 }] },
      { rows: [{ keys: [], clicks: 40, impressions: 800, ctr: 0.05, position: 6.5 }] },
      { rows: [] },
      { rows: [] },
      {
        page: [],
        country: [],
        device: [],
        date: [{ date: "2026-12-28", clicks: 12, impressions: 200, ctr: 0.06, position: 5.5 }],
      },
      { page: [], country: [], device: [], date: [] },
    );

    const payload: SeoReportPayload = {
      generatedAt: "2026-12-31T12:00:00.000Z",
      siteUrl: "https://example.test",
      windows,
      gsc,
      bing: { status: "skipped", reason: "BING_WEBMASTER_API_KEY not configured", hint: "Set key" },
      checks: { status: "skipped", reason: "--no-checks requested" },
    };

    const md = formatSeoReportMarkdown(payload);

    expect(md).toContain("Never sum them");
    expect(md).toContain("below Google's reporting threshold");
    expect(md).toContain("Regular (derived: overall - AI)");
    expect(md).toContain("| Date | Clicks | Impressions | CTR | Position |");
    expect(md).toContain("| 2026-12-28 | 12 | 200 | 6.00% | 5.5 |");
    expect(md).not.toContain("12 (+12)");
  });
});
