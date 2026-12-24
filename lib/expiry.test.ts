import { describe, expect, it } from "vitest";
import { formatRemaining } from "./expiry";

describe("formatRemaining", () => {
  it.each([
    [86_400_000, "24:00:00"],
    [3_661_000, "1:01:01"],
    [900_000, "15:00"],
    [65_000, "1:05"],
    [9_000, "0:09"],
    [0, "0:00"],
    [-5_000, "0:00"],
  ])("formats %d ms as %s", (ms, expected) => {
    expect(formatRemaining(ms)).toBe(expected);
  });

  it("rounds up, so 0:00 is never shown while the secret is still visible", () => {
    expect(formatRemaining(1)).toBe("0:01");
  });
});
