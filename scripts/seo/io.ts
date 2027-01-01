import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";

export type FetchLike = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

export type ReportFiles = { json: string; md: string };

export type WrittenReport = { dir: string; jsonPath: string; mdPath: string };

export function defaultSeoDir(): string {
  return join(homedir(), ".farsight", "seo");
}

export function defaultSeoEnvFiles(): string[] {
  return [join(homedir(), ".farsight", "seo.env")];
}

export function readEnvFile(path: string): Map<string, string> {
  const entries = new Map<string, string>();

  if (!existsSync(path)) return entries;

  for (const rawLine of readFileSync(path, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();

    if (!line || line.startsWith("#")) continue;
    const match = /^(?:export\s+)?([A-Z][A-Z0-9_]*)\s*=\s*(.*)$/.exec(line);

    if (!match) continue;
    const key = match[1];
    let value = match[2].trim();

    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }

    entries.set(key, value);
  }

  return entries;
}

export function loadEnv(
  names: readonly string[],
  extraFiles: readonly string[] = [],
  baseEnv: Partial<NodeJS.ProcessEnv> = process.env,
): Map<string, string> {
  const fromFiles = new Map<string, string>();

  for (const file of extraFiles) {
    for (const [key, value] of readEnvFile(file)) {
      if (!fromFiles.has(key) && value.trim()) fromFiles.set(key, value.trim());
    }
  }

  const values = new Map<string, string>();

  for (const name of names) {
    const direct = baseEnv[name]?.trim();
    values.set(name, direct || fromFiles.get(name) || "");
  }

  return values;
}

function cleanGitEnv() {
  const env = { ...process.env, LC_ALL: "C" };

  for (const name of Object.keys(env)) {
    if (name.startsWith("GIT_")) Reflect.deleteProperty(env, name);
  }

  return env;
}

function physicalPath(dir: string): string {
  const resolved = resolve(dir);
  let existing = resolved;

  while (!existsSync(existing)) {
    const parent = dirname(existing);

    if (parent === existing) break;
    existing = parent;
  }

  return join(realpathSync(existing), relative(existing, resolved));
}

function pathOccupied(path: string): boolean {
  try {
    lstatSync(path);

    return true;
  } catch {
    return false;
  }
}

export function pickReportFiles(dir: string, prefix: string, day: string): ReportFiles {
  const real = physicalPath(dir);

  for (let suffix = 1; suffix <= 99; suffix += 1) {
    const tag = suffix === 1 ? day : `${day}-${suffix}`;
    const files: ReportFiles = { json: `${prefix}-${tag}.json`, md: `${prefix}-${tag}.md` };

    if (!pathOccupied(join(real, files.json)) && !pathOccupied(join(real, files.md))) return files;
  }

  throw new Error(`Too many ${prefix}-${day} reports already exist in ${dir}`);
}

export function checkReportDir(dir: string, fileNames: readonly string[]): string {
  const real = physicalPath(dir);
  let existing = real;

  while (!existsSync(existing)) {
    const parent = dirname(existing);

    if (parent === existing) break;
    existing = parent;
  }

  const gitEnv = cleanGitEnv();
  const found = spawnSync("git", ["-C", existing, "rev-parse", "--show-toplevel"], { encoding: "utf8", env: gitEnv });

  if (found.status !== 0) {
    if (found.status === 128 && found.stderr.includes("not a git repository")) return real;

    throw new Error(`--out: git could not verify whether ${dir} is inside a repository; refusing to write`);
  }

  const top = found.stdout.trim();

  for (const name of fileNames) {
    try {
      execFileSync("git", ["-C", top, "check-ignore", "-q", "--", join(real, name)], { stdio: "ignore", env: gitEnv });
    } catch {
      throw new Error(`--out: ${dir} is inside a git repository that does not ignore ${name}; refusing to write`);
    }
  }

  return real;
}

export function writePrivateReport(dir: string, files: ReportFiles, jsonBody: string, mdBody: string): WrittenReport {
  const safeDir = checkReportDir(dir, [files.json, files.md]);

  mkdirSync(safeDir, { recursive: true, mode: 0o700 });

  const jsonPath = join(safeDir, files.json);
  const mdPath = join(safeDir, files.md);

  writeFileSync(jsonPath, jsonBody, { mode: 0o600, flag: "wx" });
  writeFileSync(mdPath, mdBody, { mode: 0o600, flag: "wx" });

  return { dir: safeDir, jsonPath, mdPath };
}

export function optionValue(args: readonly string[], name: string): string | undefined {
  const prefix = `--${name}=`;

  return args.find((arg) => arg.startsWith(prefix))?.slice(prefix.length);
}
