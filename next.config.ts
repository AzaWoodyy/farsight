import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { withBotId } from "botid/next/config";
import type { NextConfig } from "next";
import pg from "pg";
import { clerkHost } from "./src/lib/auth/chat-config";

if (process.env.VERCEL === "1" && !process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set for the build (see docs/postgres.md).");

async function howFacts(): Promise<string> {
  if (!process.env.DATABASE_URL) return "";
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });

  await client.connect();

  try {
    const built = (await client.query("SELECT finished_at FROM ingest_runs WHERE kind = 'build' ORDER BY id DESC LIMIT 1")).rows[0]?.finished_at ?? null;

    const [leagues, official] = await Promise.all([
      client.query(
        `SELECT league, SUM(games)::integer AS games, SUM(ingame_games)::integer AS ingame, MIN(CASE WHEN ingame_games > 0 THEN year END) AS first_ingame
         FROM v_ingame_coverage GROUP BY league`,
      ),
      client.query(
        `SELECT league, COUNT(*)::integer AS games
         FROM v_games
         WHERE stage IN ('main_event', 'play_in', 'season', 'playoffs')
         GROUP BY league`,
      ),
    ]);

    const officialByLeague = new Map(official.rows.map((r) => [r.league, r.games]));

    return JSON.stringify({
      built,
      leagues: leagues.rows.map((r) => ({ ...r, official: officialByLeague.get(r.league) ?? 0 })),
    });
  } finally {
    await client.end();
  }
}

function homeProofs(): string {
  if (!process.env.DATABASE_URL) return "";
  const dir = mkdtempSync(join(tmpdir(), "farsight-home-"));

  try {
    const file = join(dir, "proofs.json");

    execFileSync("bun", ["scripts/home/proofs.ts", file], { stdio: ["ignore", "inherit", "inherit"] });

    return readFileSync(file, "utf8");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const CARD_ROUTES = ["/api/card", "/q", "/en/q"];

const nextConfig: NextConfig = {
  headers() {
    const dev = process.env.NODE_ENV === "development";

    const csp = [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: https://ddragon.leagueoflegends.com https://static.wikia.nocookie.net",
      "font-src 'self'",
      `connect-src 'self'${dev ? " ws: wss:" : ""}`,
      "worker-src 'self' blob:",
      "frame-src 'self'",
      "frame-ancestors 'none'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; ");

    const clerk = clerkHost(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);
    const clerkOrigin = clerk ? ` https://${clerk}` : "";

    const chatCsp = csp
      .replace("script-src 'self'", `script-src 'self'${clerkOrigin} https://cdn.protect.clerk.com https://challenges.cloudflare.com`)
      .replace("connect-src 'self'", `connect-src 'self'${clerkOrigin} https://*.protect.clerk.com https://*.client.protect.clerk.com:* https://clerk-telemetry.com`)
      .replace("img-src 'self'", "img-src 'self' https://img.clerk.com")
      .replace("frame-src 'self'", "frame-src 'self' https://challenges.cloudflare.com");

    return [{ source: "/:path*", headers: [
      { key: "Content-Security-Policy", value: csp },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
      { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
      { key: "Referrer-Policy", value: "strict-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    ] }, ...["/chat", "/en/chat"].map((source) => ({ source, headers: [{ key: "Content-Security-Policy", value: chatCsp }] }))];
  },
  rewrites: async () => ({
    beforeFiles: [
      { source: "/", has: [{ type: "query", key: "q" }], destination: "/q" },
      { source: "/en", has: [{ type: "query", key: "q" }], destination: "/en/q" },
    ],
    afterFiles: [],
    fallback: [],
  }),
  experimental: { globalNotFound: true },
  cacheComponents: true,
  partialPrefetching: true,
  outputFileTracingIncludes: {
    ...Object.fromEntries(
      ["/competitions", "/en/competitions", "/competitions/[slug]", "/en/competitions/[slug]"].map((route) => [
        route,
        ["./src/app/competitions/.generated/*.json"],
      ]),
    ),
    ...Object.fromEntries(["/etude", "/en/study"].map((route) => [route, ["./src/app/study/study-data.generated.json"]])),
  },
  outputFileTracingExcludes: Object.fromEntries(["/api/ask", "/api/chat", "/api/threads", "/api/threads/[id]", ...CARD_ROUTES].map((route) => [route, ["./data/**"]])),
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withBotId(async () => ({ ...nextConfig, env: { HOW_FACTS: await howFacts(), HOME_PROOFS: homeProofs() } }));
