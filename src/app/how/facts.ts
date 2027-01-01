import { z } from "zod";
import { utcDay } from "@/lib/db/release";
import { LEAGUES } from "@/lib/domain/leagues";

const Inlined = z.object({
  built: z.string().nullable(),
  leagues: z.array(z.object({ league: z.string(), games: z.number(), ingame: z.number(), first_ingame: z.number().nullable(), official: z.number().optional() })),
});

export type LeagueCoverage = { name: string; short: string; games: number; official: number; ingame: number };

export type Facts = {
  releaseDay: string | null;
  games: number;
  ingame: number;
  firstIngameYear: number | null;
  leagues: LeagueCoverage[];
};

export function readFacts(inlined = process.env.HOW_FACTS): Facts {
  if (!inlined) throw new Error("HOW_FACTS is empty: DATABASE_URL was not set when Next started. Set it (docs/postgres.md), then restart.");

  const { built, leagues: rows } = Inlined.parse(JSON.parse(inlined));
  const byName = new Map(rows.map((r) => [r.league, r]));

  const leagues = LEAGUES.map((l) => {
    const row = byName.get(l.name);

    return { name: l.name, short: l.short, games: row?.games ?? 0, official: row?.official ?? row?.games ?? 0, ingame: row?.ingame ?? 0 };
  });

  const years = rows.flatMap((r) => r.first_ingame ?? []);

  return {
    releaseDay: utcDay(built),
    games: leagues.reduce((n, l) => n + l.games, 0),
    ingame: leagues.reduce((n, l) => n + l.ingame, 0),
    firstIngameYear: years.length ? Math.min(...years) : null,
    leagues,
  };
}
