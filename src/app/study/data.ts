import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";

export const STUDY_DATA_FILE = "src/app/study/study-data.generated.json";

export const SOUL_KINDS = ["infernal", "ocean", "mountain", "cloud", "hextech", "chemtech"] as const;

export type SoulKind = (typeof SOUL_KINDS)[number];

export const GOLD_BUCKET_KEYS = ["1_999", "1000_1999", "2000_2999", "3000_3999", "4000_4999", "5000_plus"] as const;

export type GoldBucketKey = (typeof GOLD_BUCKET_KEYS)[number];

export const FIRST_OBJECTIVE_KEYS = ["first_blood", "first_dragon", "first_herald", "first_tower", "first_baron"] as const;

export type FirstObjectiveKey = (typeof FIRST_OBJECTIVE_KEYS)[number];

export const ERA_KEYS = ["2011_2013", "2014_2015", "2016_2019", "2020_plus"] as const;

export type EraKey = (typeof ERA_KEYS)[number];

const SideBreakdownSchema = z.object({
  games: z.number().int().nonnegative(),
  blueWins: z.number().int().nonnegative(),
  redWins: z.number().int().nonnegative(),
});

const LeagueSideSchema = SideBreakdownSchema.extend({
  short: z.string(),
  name: z.string(),
  yearMin: z.number().int(),
  yearMax: z.number().int(),
});

const SoulRowSchema = z.object({
  kind: z.enum(SOUL_KINDS),
  games: z.number().int().nonnegative(),
  wins: z.number().int().nonnegative(),
});

const ElderSchema = z.object({
  timelineGames: z.number().int().nonnegative(),
  games: z.number().int().nonnegative(),
  firstWins: z.number().int().nonnegative(),
  bothSidesGames: z.number().int().nonnegative(),
  soleSideGames: z.number().int().nonnegative(),
  soleSideWins: z.number().int().nonnegative(),
});

const GoldBucketSchema = z.object({
  key: z.enum(GOLD_BUCKET_KEYS),
  min: z.number().int().positive(),
  max: z.number().int().positive().nullable(),
  games: z.number().int().nonnegative(),
  wins: z.number().int().nonnegative(),
});

const ObjectiveRowSchema = z.object({
  key: z.enum(FIRST_OBJECTIVE_KEYS),
  games: z.number().int().nonnegative(),
  wins: z.number().int().nonnegative(),
});

const EraCoverageSchema = z.object({
  key: z.enum(ERA_KEYS),
  games: z.number().int().nonnegative(),
  ingame: z.number().int().nonnegative(),
});

const LeagueCoverageSchema = z.object({
  short: z.string(),
  name: z.string(),
  games: z.number().int().nonnegative(),
  ingame: z.number().int().nonnegative(),
});

export const StudyDataSchema = z.object({
  built: z.string().nullable(),
  releaseDay: z.string().nullable(),
  yearMin: z.number().int().nullable(),
  yearMax: z.number().int().nullable(),
  totalGames: z.number().int().nonnegative(),
  totalIngameGames: z.number().int().nonnegative(),
  allDbGames: z.number().int().nonnegative(),
  allDbIngameGames: z.number().int().nonnegative(),
  qualifierGames: z.number().int().nonnegative(),
  firstIngameYear: z.number().int().nullable(),
  side: z.object({
    overall: SideBreakdownSchema,
    leagues: z.array(LeagueSideSchema),
  }),
  dragons: z.object({
    soulEligibleGames: z.number().int().nonnegative(),
    soulGames: z.number().int().nonnegative(),
    soulWins: z.number().int().nonnegative(),
    souls: z.array(SoulRowSchema),
    elder: ElderSchema,
  }),
  goldAt15: z.object({
    games: z.number().int().nonnegative(),
    tiedGames: z.number().int().nonnegative(),
    buckets: z.array(GoldBucketSchema),
  }),
  firstObjectives: z.array(ObjectiveRowSchema),
  coverage: z.object({
    lplGames: z.number().int().nonnegative(),
    pre2016: z.object({
      games: z.number().int().nonnegative(),
      ingame: z.number().int().nonnegative(),
    }),
    from2016NonLpl: z.object({
      games: z.number().int().nonnegative(),
      ingame: z.number().int().nonnegative(),
    }),
    eras: z.array(EraCoverageSchema),
    majorLeagues: z.array(LeagueCoverageSchema),
    otherLeagues: z.object({
      count: z.number().int().nonnegative(),
      games: z.number().int().nonnegative(),
      ingame: z.number().int().nonnegative(),
    }),
  }),
});

export type StudyData = z.infer<typeof StudyDataSchema>;

export function parseStudyData(raw: string): StudyData {
  return StudyDataSchema.parse(JSON.parse(raw));
}

let cachedStudy: StudyData | null = null;

export function readStudyData(): StudyData | null {
  if (cachedStudy) return cachedStudy;
  const path = join(process.cwd(), STUDY_DATA_FILE);

  if (!existsSync(path)) return null;
  cachedStudy = parseStudyData(readFileSync(path, "utf8"));

  return cachedStudy;
}
