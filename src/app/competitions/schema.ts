import { z } from "zod";
import { wikiUrl } from "@/lib/sources/wiki-url";
import { COMPETITIONS, type CompetitionSpec, curatedQuestions } from "./catalog";

const LocalizedText = z.object({ fr: z.string(), en: z.string() });
const Tone = z.enum(["dark", "light"]);

export const ChampionHighlight = z.object({
  champion: z.string(),
  icon: z.string().nullable(),
  picks: z.number(),
  bans: z.number(),
  presence: z.number(),
  winrate: z.number().nullable(),
});

export type ChampionHighlight = z.infer<typeof ChampionHighlight>;

export const CompetitionHub = z.object({
  slug: z.string(),
  releaseDay: z.string().nullable(),
  hasData: z.boolean(),
  coverage: z.object({
    yearFrom: z.number().nullable(),
    yearTo: z.number().nullable(),
    seasons: z.number(),
    games: z.number(),
    ingameGames: z.number(),
    firstIngameYear: z.number().nullable(),
    mainStageGames: z.number(),
    blueWins: z.number(),
    redWins: z.number(),
    avgLengthS: z.number().nullable(),
    members: z.array(z.object({ name: z.string(), short: z.string(), games: z.number(), ingame: z.number() })),
  }),
  standings: z.object({
    totalEvents: z.number(),
    summary: LocalizedText,
    leaders: z.array(z.object({ team: z.string(), titles: z.number(), icon: z.string().nullable(), tone: Tone.nullable() })),
    editions: z.array(z.object({ year: z.number(), tournament: z.string(), winner: z.string(), runnerUp: z.string() })),
  }),
  champions: z.object({
    season: z.number().nullable(),
    games: z.number(),
    summary: LocalizedText,
    mostPicked: ChampionHighlight.nullable(),
    mostBanned: ChampionHighlight.nullable(),
    bestWinrate: ChampionHighlight.nullable(),
    rows: z.array(
      z.object({
        rank: z.number(),
        champion: z.string(),
        icon: z.string().nullable(),
        picks: z.number(),
        bans: z.number(),
        presence: z.number(),
        winrate: z.number().nullable(),
        kda: z.number().nullable(),
      }),
    ),
  }),
  records: z.object({
    summary: LocalizedText,
    rows: z.array(
      z.object({
        rank: z.number(),
        player: z.string(),
        champion: z.string().nullable(),
        icon: z.string().nullable(),
        team: z.string().nullable(),
        opponent: z.string().nullable(),
        event: z.string(),
        kills: z.number(),
        kda: z.string().nullable(),
        duration: z.string().nullable(),
        won: z.boolean().nullable(),
      }),
    ),
  }),
  dragons: z
    .object({
      summary: LocalizedText,
      total: z.number(),
      elder: z.number(),
      soulGames: z.number(),
      souls: z.number(),
      soulWins: z.number(),
      rows: z.array(
        z.object({
          kind: z.string(),
          label: LocalizedText,
          icon: z.string().nullable(),
          taken: z.number(),
          share: z.number(),
          souls: z.number().nullable(),
          soulWins: z.number().nullable(),
          soulWinrate: z.number().nullable(),
        }),
      ),
    })
    .nullable(),
  questions: z.object({ fr: z.array(z.string()), en: z.array(z.string()) }),
  sources: z.array(z.object({ label: z.string(), url: z.string() })),
});

export type CompetitionHub = z.infer<typeof CompetitionHub>;

export const CompetitionIndexEntry = z.object({
  slug: z.string(),
  yearFrom: z.number().nullable(),
  yearTo: z.number().nullable(),
  games: z.number(),
  ingameGames: z.number(),
  latestChampion: z.string().nullable(),
  latestYear: z.number().nullable(),
  mostTitlesTeam: z.string().nullable(),
  mostTitlesCount: z.number(),
});

export type CompetitionIndexEntry = z.infer<typeof CompetitionIndexEntry>;

export const CompetitionIndex = z.object({
  releaseDay: z.string().nullable(),
  hasData: z.boolean(),
  hubs: z.array(CompetitionIndexEntry),
});

export type CompetitionIndex = z.infer<typeof CompetitionIndex>;

export function fallbackHub(spec: CompetitionSpec): CompetitionHub {
  return {
    slug: spec.slug,
    releaseDay: null,
    hasData: false,
    coverage: {
      yearFrom: null,
      yearTo: null,
      seasons: 0,
      games: 0,
      ingameGames: 0,
      firstIngameYear: null,
      mainStageGames: 0,
      blueWins: 0,
      redWins: 0,
      avgLengthS: null,
      members: [],
    },
    standings: {
      totalEvents: 0,
      summary: { fr: "", en: "" },
      leaders: [],
      editions: [],
    },
    champions: {
      season: null,
      games: 0,
      summary: { fr: "", en: "" },
      mostPicked: null,
      mostBanned: null,
      bestWinrate: null,
      rows: [],
    },
    records: {
      summary: { fr: "", en: "" },
      rows: [],
    },
    dragons: null,
    questions: curatedQuestions(spec, null),
    sources: [{ label: `Leaguepedia — ${spec.wikiPage}`, url: wikiUrl(spec.wikiPage) }],
  };
}

export function fallbackIndex(): CompetitionIndex {
  return {
    releaseDay: null,
    hasData: false,
    hubs: COMPETITIONS.map((spec) => ({
      slug: spec.slug,
      yearFrom: null,
      yearTo: null,
      games: 0,
      ingameGames: 0,
      latestChampion: null,
      latestYear: null,
      mostTitlesTeam: null,
      mostTitlesCount: 0,
    })),
  };
}

export const parseCompetitionHub = (raw: string): CompetitionHub => CompetitionHub.parse(JSON.parse(raw));

export const parseCompetitionIndex = (raw: string): CompetitionIndex => CompetitionIndex.parse(JSON.parse(raw));
