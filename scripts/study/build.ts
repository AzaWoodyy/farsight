import { renameSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { STUDY_DATA_FILE } from "../../src/app/study/data";
import { openDb } from "../../src/lib/db";
import { computeStudy } from "./query";

const target = resolve(import.meta.dirname, "../..", STUDY_DATA_FILE);

if (!process.env.DATABASE_URL) {
  rmSync(target, { force: true });
  console.log("study:build: DATABASE_URL not set, skipped");
  process.exit(0);
}

const db = openDb();

try {
  const data = await computeStudy(db);
  const json = JSON.stringify(data);

  const temp = `${target}.tmp`;

  writeFileSync(temp, json);
  renameSync(temp, target);
  console.log(`study:build: ${data.totalGames} games (${data.totalIngameGames} with Riot JSON), ${json.length} bytes`);
} finally {
  await db.pool.end();
}
