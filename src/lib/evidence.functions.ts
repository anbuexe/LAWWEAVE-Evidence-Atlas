import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const VersionInput = z.object({ versionId: z.string().uuid() });

/** Re-downloads the preserved original and recomputes its SHA-256 on the server. */
export const verifyIntegrity = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => VersionInput.parse(d))
  .handler(async ({ data, context }) => {
    // RLS as the caller: a version outside their workspace is simply not found.
    const { data: v, error } = await context.supabase.from("source_versions").select("id, workspace_id, storage_path, sha256").eq("id", data.versionId).maybeSingle();
    if (error || !v) throw new Error("Version not found");
    const file = await context.supabase.storage.from("evidence").download(v.storage_path);
    if (file.error || !file.data) return { ok: false, computed: null as string | null, error: "Original file could not be read" };
    const digest = await crypto.subtle.digest("SHA-256", await file.data.arrayBuffer());
    const computed = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
    const ok = computed === v.sha256;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("source_versions").update({ integrity_checked_at: new Date().toISOString(), integrity_ok: ok }).eq("id", v.id);
    await context.supabase.rpc("log_event", { _ws: v.workspace_id, _action: "integrity_check", _entity_type: "source_versions", _entity_id: v.id, _meta: { ok } });
    return { ok, computed, error: null as string | null };
  });

/** Short-lived signed URL for the original file; every access is logged. */
export const getEvidenceUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => VersionInput.parse(d))
  .handler(async ({ data, context }) => {
    const { data: v } = await context.supabase.from("source_versions").select("id, workspace_id, storage_path").eq("id", data.versionId).maybeSingle();
    if (!v) throw new Error("Version not found");
    const s = await context.supabase.storage.from("evidence").createSignedUrl(v.storage_path, 60);
    if (s.error || !s.data) throw new Error("Could not create download link");
    await context.supabase.rpc("log_event", { _ws: v.workspace_id, _action: "download", _entity_type: "source_versions", _entity_id: v.id });
    return { url: s.data.signedUrl };
  });
