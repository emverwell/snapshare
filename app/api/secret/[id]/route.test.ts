import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { exec, del } = vi.hoisted(() => ({ exec: vi.fn(), del: vi.fn() }));

vi.mock("@/lib/secret-guard", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/secret-guard")>()),
  secretReadRatelimit: { limit: async () => ({ success: true, reset: 0 }) },
  getRedis: () => {
    const transaction = { get: () => transaction, pttl: () => transaction, exec };
    return { multi: () => transaction, del };
  },
}));

import { GET } from "./route";

const ID = "6479a645-1231-4fa8-99df-253c7488e6da";
const read = () =>
  GET(new NextRequest(`http://localhost/api/secret/${ID}`), {
    params: Promise.resolve({ id: ID }),
  });

describe("GET /api/secret/[id]", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns the time left alongside the ciphertext", async () => {
    exec.mockResolvedValue([{ ciphertext: "abc", burnAfterReading: false }, 5000]);
    const res = await read();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      ciphertext: "abc",
      burnAfterReading: false,
      expiresInMs: 5000,
    });
    expect(del).not.toHaveBeenCalled();
  });

  it("still reports the time left for a secret it burns", async () => {
    exec.mockResolvedValue([{ ciphertext: "abc", burnAfterReading: true }, 5000]);
    expect((await (await read()).json()).expiresInMs).toBe(5000);
    expect(del).toHaveBeenCalledWith(`secret:${ID}`);
  });

  it("never reports a negative time left", async () => {
    exec.mockResolvedValue([{ ciphertext: "abc", burnAfterReading: false }, -2]);
    expect((await (await read()).json()).expiresInMs).toBe(0);
  });

  it("returns 404 once the secret is gone", async () => {
    exec.mockResolvedValue([null, -2]);
    expect((await read()).status).toBe(404);
  });
});
