import { describe, expect, it } from "vitest";
import { screenConflicts, type EngineObligation } from "./conflict-engine";

const o = (id: string, j: string, excerpt: string, subject = "Data retention", eff: string | null = "2024-01-01"): EngineObligation =>
  ({ id, title: id, excerpt, subject, jurisdiction_id: j, jurisdiction: j, effective_from: eff });

describe("conflict screening", () => {
  it("flags opposite polarity on shared terms as potential conflict, never confirmed", () => {
    const r = screenConflicts([o("a", "EU", "Providers must retain customer transaction records locally."), o("b", "US", "Providers shall not retain customer transaction records locally.")], "2025-01-01");
    expect(r).toHaveLength(1);
    expect(r[0]!.classification).toBe("potential_conflict");
  });
  it("does not treat merely different requirements as conflicting", () => {
    const r = screenConflicts([o("a", "EU", "Providers must retain customer records for 5 years."), o("b", "US", "Providers must retain customer records for 7 years.")], "2025-01-01");
    expect(r.every((c) => c.classification !== "potential_conflict")).toBe(true);
  });
  it("ignores pairs within the same jurisdiction", () => {
    expect(screenConflicts([o("a", "EU", "Providers must retain customer records."), o("b", "EU", "Providers must not retain customer records.")], "2025-01-01")).toHaveLength(0);
  });
  it("records future-effective provisions as missing evidence", () => {
    const r = screenConflicts([o("a", "EU", "Providers must retain customer records.", "Data retention", "2030-01-01"), o("b", "US", "Providers must not retain customer records.")], "2025-01-01");
    expect(r[0]!.missing_evidence.some((m) => m.includes("not yet in force"))).toBe(true);
  });
});
