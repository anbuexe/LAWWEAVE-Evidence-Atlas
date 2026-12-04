export type WsRole = "owner" | "admin" | "analyst" | "reviewer" | "legal_approver" | "viewer";
export type Capability = "edit" | "manage_members" | "delete" | "review_relationship" | "verify_source";

// Mirrors the server-side RLS and RPC checks; the database is the authority, this only hides controls.
const CAPS: Record<Capability, WsRole[]> = {
  edit: ["owner", "admin", "analyst"],
  delete: ["owner", "admin"],
  manage_members: ["owner", "admin"],
  review_relationship: ["owner", "reviewer", "legal_approver"],
  verify_source: ["owner", "reviewer", "legal_approver"],
};
export const can = (role: WsRole | null | undefined, cap: Capability) => !!role && CAPS[cap].includes(role);

export const ROLE_LABEL: Record<WsRole, string> = {
  owner: "Owner", admin: "Admin", analyst: "Analyst", reviewer: "Independent reviewer", legal_approver: "Legal approver", viewer: "Viewer",
};
