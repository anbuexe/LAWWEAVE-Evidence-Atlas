import { Pill, type Tone } from "./ui";

export const STAGES = ["draft", "automated_analysis", "analyst_review", "independent_review", "legal_approval", "verified", "rejected", "archived"] as const;
export type Stage = (typeof STAGES)[number];
export const STAGE_LABEL: Record<Stage, string> = {
  draft: "Draft", automated_analysis: "Automated analysis", analyst_review: "Analyst review", independent_review: "Independent review",
  legal_approval: "Legal approval", verified: "Verified", rejected: "Rejected", archived: "Archived",
};
const STAGE_TONE: Record<Stage, Tone> = { draft: "neutral", automated_analysis: "violet", analyst_review: "info", independent_review: "info", legal_approval: "warning", verified: "success", rejected: "danger", archived: "neutral" };
export const StageBadge = ({ stage }: { stage: Stage }) => <Pill tone={STAGE_TONE[stage]}>{STAGE_LABEL[stage]}</Pill>;

export type FClass = "confirmed_textual_inconsistency" | "potential_conflict" | "unresolved_interpretation";
export const CLASS_LABEL: Record<FClass, string> = { confirmed_textual_inconsistency: "Textual inconsistency", potential_conflict: "Potential conflict", unresolved_interpretation: "Unresolved interpretation" };
const CLASS_TONE: Record<FClass, Tone> = { confirmed_textual_inconsistency: "danger", potential_conflict: "warning", unresolved_interpretation: "violet" };
export const ClassBadge = ({ c }: { c: FClass }) => <Pill tone={CLASS_TONE[c]}>{CLASS_LABEL[c]}</Pill>;

export const VerifBadge = ({ s }: { s: "unverified" | "verified" | "disputed" }) => <Pill tone={s === "verified" ? "success" : s === "disputed" ? "danger" : "warning"}>{s}</Pill>;
export const OriginBadge = ({ o }: { o: string }) => <Pill tone={o === "ai" ? "violet" : o === "deterministic" ? "info" : "neutral"}>{o === "deterministic" ? "Rule-based screen" : o === "ai" ? "AI" : "Human"}</Pill>;
