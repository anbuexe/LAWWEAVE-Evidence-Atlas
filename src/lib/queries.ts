import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function useReference(ws: string) {
  return useQuery({
    queryKey: ["reference", ws],
    queryFn: async () => {
      const [j, a] = await Promise.all([
        supabase.from("jurisdictions").select("*").eq("workspace_id", ws).order("name"),
        supabase.from("authorities").select("*").eq("workspace_id", ws).order("name"),
      ]);
      if (j.error) throw j.error;
      if (a.error) throw a.error;
      return { jurisdictions: j.data, authorities: a.data };
    },
  });
}

export function useObligations(ws: string) {
  return useQuery({
    queryKey: ["obligations", ws],
    queryFn: async () => {
      const { data, error } = await supabase.from("obligations")
        .select("*, sources(id, title, jurisdiction_id, authority_id, effective_date, verification_status, jurisdictions(name, code), authorities(name))")
        .eq("workspace_id", ws).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}
export type ObligationRow = NonNullable<ReturnType<typeof useObligations>["data"]>[number];

export function useRelationships(ws: string) {
  return useQuery({
    queryKey: ["relationships", ws],
    queryFn: async () => {
      const { data, error } = await supabase.from("relationships").select("*").eq("workspace_id", ws).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}
