import { homedir } from "node:os";
import { join } from "node:path";
import { z } from "zod";
import { type FetchLike, loadEnv } from "./io";

export type LangfuseCredentials = {
  publicKey: string;
  secretKey: string;
  baseUrl: string;
};

const LANGFUSE_ENV_KEYS = ["LANGFUSE_PUBLIC_KEY", "LANGFUSE_SECRET_KEY", "LANGFUSE_BASE_URL"] as const;

export function defaultLangfuseEnvFiles(): string[] {
  return [join(homedir(), ".farsight", "langfuse.env"), join(homedir(), ".farsight", "seo.env")];
}

export function loadLangfuseCredentials(
  extraFiles: readonly string[] = defaultLangfuseEnvFiles(),
  baseEnv: Partial<NodeJS.ProcessEnv> = process.env,
): LangfuseCredentials | null {
  const env = loadEnv(LANGFUSE_ENV_KEYS, extraFiles, baseEnv);
  const publicKey = env.get("LANGFUSE_PUBLIC_KEY") ?? "";
  const secretKey = env.get("LANGFUSE_SECRET_KEY") ?? "";
  const baseUrl = (env.get("LANGFUSE_BASE_URL") ?? "").replace(/\/+$/, "");

  if (!publicKey || !secretKey || !baseUrl) return null;

  return { publicKey, secretKey, baseUrl };
}

const PageSchema = <T extends z.ZodType>(item: T) =>
  z.object({
    data: z.array(item),
    meta: z.object({ cursor: z.string().nullish() }).partial().nullish(),
  });

export async function fetchLangfusePages<T extends z.ZodType>(
  credentials: LangfuseCredentials,
  path: string,
  query: readonly (readonly [string, string])[],
  itemSchema: T,
  fetchImpl: FetchLike = fetch,
): Promise<z.infer<T>[]> {
  const authorization = `Basic ${Buffer.from(`${credentials.publicKey}:${credentials.secretKey}`).toString("base64")}`;
  const items: z.infer<T>[] = [];
  let cursor: string | null | undefined;

  do {
    const url = new URL(`${credentials.baseUrl}${path}`);

    for (const [key, value] of query) url.searchParams.set(key, value);

    if (cursor) url.searchParams.set("cursor", cursor);

    const response = await fetchImpl(url, {
      method: "GET",
      headers: { authorization },
      signal: AbortSignal.timeout(30_000),
    });

    if (!response.ok) throw new Error(`Langfuse ${path}: HTTP ${response.status}`);
    const page = PageSchema(itemSchema).parse(await response.json());

    items.push(...page.data);
    cursor = page.meta?.cursor;
  } while (cursor);

  return items;
}
