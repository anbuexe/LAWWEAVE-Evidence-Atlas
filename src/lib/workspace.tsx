import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { WsRole } from "./permissions";

export type Membership = { workspace_id: string; role: WsRole; name: string };
type Ctx = { memberships: Membership[]; current: Membership | null; select: (id: string) => void; loading: boolean; refetch: () => void };
const WsContext = createContext<Ctx>({ memberships: [], current: null, select: () => {}, loading: true, refetch: () => {} });
const KEY = "lfx.workspace";

export function WorkspaceProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const q = useQuery({
    queryKey: ["memberships", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("workspace_members").select("workspace_id, role, workspaces(name)").eq("user_id", userId);
      if (error) throw error;
      return (data ?? []).map((m) => ({ workspace_id: m.workspace_id, role: m.role as WsRole, name: m.workspaces?.name ?? "Workspace" }));
    },
  });
  const [selected, setSelected] = useState<string | null>(null);
  useEffect(() => setSelected(localStorage.getItem(KEY)), []);
  const memberships = q.data ?? [];
  const current = memberships.find((m) => m.workspace_id === selected) ?? memberships[0] ?? null;
  const select = (id: string) => { localStorage.setItem(KEY, id); setSelected(id); };
  return (
    <WsContext.Provider value={{ memberships, current, select, loading: q.isLoading, refetch: () => void q.refetch() }}>
      {children}
    </WsContext.Provider>
  );
}

export const useWorkspace = () => useContext(WsContext);
/** Current workspace; only use inside the authenticated shell, which renders children once one exists. */
export function useWs() {
  const { current } = useWorkspace();
  if (!current) throw new Error("No workspace selected");
  return current;
}
