// Deterministic conflict screening. It never asserts that a conflict exists: it only flags
// pairs for human review, and never labels anything a "confirmed" inconsistency.
export type EngineObligation = {
  id: string; title: string; excerpt: string; subject: string;
  jurisdiction_id: string; jurisdiction: string; effective_from: string | null;
};
export type Candidate = {
  a: EngineObligation; b: EngineObligation;
  classification: "potential_conflict" | "unresolved_interpretation";
  explanation: string; reasoning: string; missing_evidence: string[]; alternatives: string[];
};

const PROHIBIT = /\b(shall not|must not|may not|is prohibited|are prohibited|prohibits?|forbidden|no person shall)\b/i;
const REQUIRE = /\b(shall|must|is required to|are required to|requires?)\b/i;
const NUM = /(\d+(?:\.\d+)?)\s*(days?|hours?|months?|years?|%|percent)/gi;
const STOP = new Set("the a an of to and or in on for by with from that this be is are shall must may not any all such which as at its their".split(" "));

const polarity = (t: string) => (PROHIBIT.test(t) ? "prohibit" : REQUIRE.test(t) ? "require" : "neutral");
const terms = (t: string) => new Set(t.toLowerCase().match(/[a-z]{4,}/g)?.filter((w) => !STOP.has(w)) ?? []);
function overlap(a: Set<string>, b: Set<string>) {
  const shared = [...a].filter((w) => b.has(w));
  return { shared, ratio: shared.length / Math.max(1, Math.min(a.size, b.size)) };
}
const numbers = (t: string) => [...t.matchAll(NUM)].map((m) => `${m[1]} ${m[2]!.toLowerCase().replace(/s$/, "")}`);

export function screenConflicts(obligations: EngineObligation[], asOf: string): Candidate[] {
  const out: Candidate[] = [];
  for (let i = 0; i < obligations.length; i++) for (let j = i + 1; j < obligations.length; j++) {
    const a = obligations[i]!, b = obligations[j]!;
    if (a.jurisdiction_id === b.jurisdiction_id) continue;
    if (a.subject.trim().toLowerCase() !== b.subject.trim().toLowerCase()) continue;
    const { shared, ratio } = overlap(terms(a.excerpt), terms(b.excerpt));
    if (shared.length < 2 || ratio < 0.2) continue;
    const pa = polarity(a.excerpt), pb = polarity(b.excerpt);
    const future = [a, b].filter((o) => o.effective_from && o.effective_from > asOf);
    const missing = ["Official confirmation that both excerpts are the current consolidated text"];
    if (!a.effective_from || !b.effective_from) missing.push("Effective date for one or both provisions");
    if (future.length) missing.push(`Provision(s) not yet in force as of ${asOf}: ${future.map((o) => o.title).join(", ")}`);
    missing.push("Scope and applicability analysis (entity type, territorial reach, exemptions)");

    if ((pa === "prohibit" && pb === "require") || (pa === "require" && pb === "prohibit")) {
      out.push({ a, b, classification: "potential_conflict",
        explanation: `One provision uses prohibitive language and the other mandatory language on overlapping terms (${shared.slice(0, 6).join(", ")}). This may indicate that complying with one could breach the other.`,
        reasoning: `Rule: opposite modal polarity ("${pa}" vs "${pb}") on the same subject "${a.subject}" across jurisdictions ${a.jurisdiction} and ${b.jurisdiction}, with ${shared.length} shared key terms.`,
        missing_evidence: missing,
        alternatives: ["The provisions may apply to different actors, activities or territories", "An exemption or safe harbour may reconcile them", "One may be subordinate to or superseded by the other"] });
      continue;
    }
    const na = numbers(a.excerpt), nb = numbers(b.excerpt);
    const unitsA = new Map(na.map((x) => [x.split(" ")[1], x])), diffs = nb.filter((x) => { const u = unitsA.get(x.split(" ")[1]); return u && u !== x; });
    if (diffs.length) {
      out.push({ a, b, classification: "unresolved_interpretation",
        explanation: `Both provisions set quantitative thresholds for "${a.subject}" that differ (${na.join(", ")} vs ${nb.join(", ")}). Differing requirements are not necessarily contradictory — the stricter one may satisfy both.`,
        reasoning: `Rule: same subject across jurisdictions with differing numeric thresholds in the same unit.`,
        missing_evidence: missing,
        alternatives: ["Complying with the stricter threshold may satisfy both", "Thresholds may measure different events or start points"] });
    }
  }
  return out;
}
