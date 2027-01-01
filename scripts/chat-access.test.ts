import { beforeEach, expect, mock, spyOn, test } from "bun:test";

let prerendering = false;
let claims: Record<string, unknown> = {};
let reads = 0;

await mock.module("next/cache", () => ({ io: () => (prerendering ? new Promise<void>(() => {}) : Promise.resolve()) }));

await mock.module("@clerk/nextjs/server", () => ({
  auth: async () => ({ userId: "user_1", sessionClaims: claims }),
  clerkClient: async () => ({
    users: {
      getUser: async () => {
        reads++;

        return { publicMetadata: { chat: true } };
      },
    },
  }),
}));

const { chatAccess } = await import("../src/lib/auth/chat-access");

beforeEach(() => {
  prerendering = false;
  claims = {};
  reads = 0;
});

test("a remembered account never reads the clock while its page is prerendered", async () => {
  expect(await chatAccess()).toEqual({ state: "allowed", userId: "user_1" });
  expect(await chatAccess()).toEqual({ state: "allowed", userId: "user_1" });
  expect(reads).toBeLessThanOrEqual(1);

  prerendering = true;
  const clock = spyOn(Date, "now");

  try {
    const settled = await Promise.race([chatAccess().then(() => "rendered"), Bun.sleep(20).then(() => "suspended")]);

    expect(settled).toBe("suspended");
    expect(clock).not.toHaveBeenCalled();
  } finally {
    clock.mockRestore();
  }
});

test("a grant in the session token needs neither the clock nor Clerk's API", async () => {
  prerendering = true;
  claims = { metadata: { chat: true } };

  expect(await chatAccess()).toEqual({ state: "allowed", userId: "user_1" });
  expect(reads).toBe(0);
});
