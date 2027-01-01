import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { type CompetitionSlug, competitionSpec } from "./catalog";
import { type CompetitionHub, type CompetitionIndex, fallbackHub, fallbackIndex, parseCompetitionHub, parseCompetitionIndex } from "./schema";

const GENERATED_DIR = join(process.cwd(), "src/app/competitions/.generated");

let cachedIndex: CompetitionIndex | null = null;
const cachedHubs = new Map<CompetitionSlug, CompetitionHub>();

export function readCompetitionIndex(): CompetitionIndex {
  if (cachedIndex) return cachedIndex;
  const file = join(GENERATED_DIR, "index.json");

  if (!existsSync(file)) return fallbackIndex();
  cachedIndex = parseCompetitionIndex(readFileSync(file, "utf8"));

  return cachedIndex;
}

export function readCompetitionHub(slug: CompetitionSlug): CompetitionHub {
  const hit = cachedHubs.get(slug);

  if (hit) return hit;
  const spec = competitionSpec(slug);

  if (!spec) throw new Error(`unknown competition slug: ${slug}`);
  const file = join(GENERATED_DIR, `${slug}.json`);

  if (!existsSync(file)) return fallbackHub(spec);
  const parsed = parseCompetitionHub(readFileSync(file, "utf8"));
  cachedHubs.set(slug, parsed);

  return parsed;
}
