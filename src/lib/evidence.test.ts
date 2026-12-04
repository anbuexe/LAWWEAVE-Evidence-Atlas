import { describe, expect, it } from "vitest";
import { diffLines, sha256Hex, temporalStatus } from "./evidence";

describe("evidence helpers", () => {
  it("hashes with SHA-256", async () => {
    expect(await sha256Hex(new TextEncoder().encode("abc").buffer as ArrayBuffer)).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });
  it("detects added and removed lines", () => {
    const d = diffLines("a\nb\nc", "a\nx\nc");
    expect(d.filter((l) => l.kind === "removed").map((l) => l.text)).toEqual(["b"]);
    expect(d.filter((l) => l.kind === "added").map((l) => l.text)).toEqual(["x"]);
  });
  it("never treats a future-effective provision as in force", () => {
    expect(temporalStatus("2030-01-01", "2026-12-04")).toBe("future");
    expect(temporalStatus("2020-01-01", "2026-12-04")).toBe("in_force");
  });
});
