import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useWs } from "@/lib/workspace";
import { can } from "@/lib/permissions";
import { temporalStatus, today } from "@/lib/evidence";
import { useReference } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Empty, ErrorBox, Field, Loading, PageHeader, Panel, Pill, errMsg, selectCls } from "@/components/lfx/ui";
import { VerifBadge } from "@/components/lfx/status";

export const Route = createFileRoute("/_authenticated/sources/")({
  head: () => ({ meta: [{ title: "Evidence vault — LexForge X" }, { name: "description", content: "Regulatory sources with preserved originals and provenance." }, { property: "og:title", content: "Evidence vault — LexForge X" }, { property: "og:description", content: "Regulatory sources." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Sources,
});

function Sources() {
  const ws = useWs();
  const editor = can(ws.role, "edit");
  const ref = useReference(ws.workspace_id);
  const q = useQuery({
    queryKey: ["sources", ws.workspace_id],
    queryFn: async () => {
      const { data, error } = await supabase.from("sources").select("*, jurisdictions(name, code), authorities(name), source_versions(version_no, uploaded_at)").eq("workspace_id", ws.workspace_id).order("created_at", { ascending: false });
      if (error) throw error; return data;
    },
  });
  const [open, setOpen] = useState<null | "j" | "a" | "s">(null);
  return (
    <>
      <PageHeader title="Evidence vault" description="Every source keeps its original files, SHA-256 hashes and full version history. Originals are never replaced."
        actions={editor && <>
          <Button variant="outline" size="sm" onClick={() => setOpen(open === "j" ? null : "j")}>Add jurisdiction</Button>
          <Button variant="outline" size="sm" onClick={() => setOpen(open === "a" ? null : "a")} disabled={!ref.data?.jurisdictions.length}>Add authority</Button>
          <Button size="sm" onClick={() => setOpen(open === "s" ? null : "s")} disabled={!ref.data?.jurisdictions.length}>Register source</Button>
        </>} />
      {open === "j" && <JurisdictionForm ws={ws.workspace_id} onDone={() => setOpen(null)} />}
      {open === "a" && ref.data && <AuthorityForm ws={ws.workspace_id} jurisdictions={ref.data.jurisdictions} onDone={() => setOpen(null)} />}
      {open === "s" && ref.data && <SourceForm ws={ws.workspace_id} ref_={ref.data} onDone={() => setOpen(null)} />}
      {ref.data && ref.data.jurisdictions.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-2">{ref.data.jurisdictions.map((j) => <Pill key={j.id} tone="info">{j.code} · {j.name}</Pill>)}</div>
      )}
      {q.isLoading ? <Loading /> : q.error ? <ErrorBox error={q.error} /> : !q.data?.length ? (
        <Empty title="No sources yet">{ref.data?.jurisdictions.length ? "Register a regulatory source, then upload its original document." : "Add a jurisdiction first, then register sources issued within it."}</Empty>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead className="bg-secondary text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr><th className="px-4 py-3">Source</th><th className="px-4 py-3">Jurisdiction</th><th className="px-4 py-3">Effective</th><th className="px-4 py-3">Versions</th><th className="px-4 py-3">Status</th></tr>
            </thead>
            <tbody className="divide-y divide-border">
              {q.data.map((s) => {
                const t = temporalStatus(s.effective_date, today());
                return (
                  <tr key={s.id} className="hover:bg-secondary/50">
                    <td className="px-4 py-3"><Link to="/sources/$id" params={{ id: s.id }} className="font-medium text-primary hover:underline">{s.title}</Link><div className="text-xs text-muted-foreground">{s.authorities?.name ?? "Authority not recorded"}</div></td>
                    <td className="px-4 py-3">{s.jurisdictions?.code}</td>
                    <td className="px-4 py-3 font-mono text-xs">{s.effective_date ?? "—"} {t === "future" && <Pill tone="warning">future</Pill>}</td>
                    <td className="px-4 py-3 font-mono">{s.source_versions.length || <Pill tone="danger">no original</Pill>}</td>
                    <td className="px-4 py-3"><VerifBadge s={s.verification_status} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function useSave(ws: string, onDone: () => void) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (fn: () => PromiseLike<{ error: unknown }>) => { const { error } = await fn(); if (error) throw error; },
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["reference", ws] }); void qc.invalidateQueries({ queryKey: ["sources", ws] }); toast.success("Saved"); onDone(); },
    onError: (e) => toast.error(errMsg(e)),
  });
}

function JurisdictionForm({ ws, onDone }: { ws: string; onDone: () => void }) {
  const [name, setName] = useState(""), [code, setCode] = useState("");
  const m = useSave(ws, onDone);
  return (
    <Panel title="New jurisdiction" className="mb-6">
      <form className="grid gap-4 sm:grid-cols-[1fr_160px_auto] sm:items-end" onSubmit={(e) => { e.preventDefault(); m.mutate(() => supabase.from("jurisdictions").insert({ workspace_id: ws, name: name.trim(), code: code.trim().toUpperCase() })); }}>
        <Field label="Name"><Input required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} placeholder="European Union" /></Field>
        <Field label="Code"><Input required maxLength={12} value={code} onChange={(e) => setCode(e.target.value)} placeholder="EU" /></Field>
        <Button type="submit" disabled={m.isPending}>Save</Button>
      </form>
    </Panel>
  );
}

function AuthorityForm({ ws, jurisdictions, onDone }: { ws: string; jurisdictions: { id: string; name: string }[]; onDone: () => void }) {
  const [name, setName] = useState(""), [j, setJ] = useState(jurisdictions[0]?.id ?? ""), [url, setUrl] = useState("");
  const m = useSave(ws, onDone);
  return (
    <Panel title="New regulatory authority" className="mb-6">
      <form className="grid gap-4 sm:grid-cols-3" onSubmit={(e) => { e.preventDefault(); m.mutate(() => supabase.from("authorities").insert({ workspace_id: ws, jurisdiction_id: j, name: name.trim(), official_url: url.trim() || null })); }}>
        <Field label="Name"><Input required maxLength={200} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Jurisdiction"><select className={selectCls} value={j} onChange={(e) => setJ(e.target.value)}>{jurisdictions.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
        <Field label="Official website" hint="https:// only"><Input type="url" pattern="https://.*" value={url} onChange={(e) => setUrl(e.target.value)} /></Field>
        <div><Button type="submit" disabled={m.isPending}>Save</Button></div>
      </form>
    </Panel>
  );
}

function SourceForm({ ws, ref_, onDone }: { ws: string; ref_: { jurisdictions: { id: string; name: string }[]; authorities: { id: string; name: string; jurisdiction_id: string }[] }; onDone: () => void }) {
  const [f, setF] = useState({ title: "", jurisdiction_id: ref_.jurisdictions[0]?.id ?? "", authority_id: "", source_type: "regulation", official_publication: false, publication_date: "", effective_date: "", provenance: "", source_url: "" });
  const set = (k: keyof typeof f, v: string | boolean) => setF((p) => ({ ...p, [k]: v }));
  const m = useSave(ws, onDone);
  const auths = ref_.authorities.filter((a) => a.jurisdiction_id === f.jurisdiction_id);
  return (
    <Panel title="Register regulatory source" className="mb-6">
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); m.mutate(() => supabase.from("sources").insert({
        workspace_id: ws, title: f.title.trim(), jurisdiction_id: f.jurisdiction_id, authority_id: f.authority_id || null, source_type: f.source_type, official_publication: f.official_publication,
        publication_date: f.publication_date || null, effective_date: f.effective_date || null, provenance: f.provenance.trim() || null, source_url: f.source_url.trim() || null })); }}>
        <Field label="Title"><Input required maxLength={300} value={f.title} onChange={(e) => set("title", e.target.value)} /></Field>
        <Field label="Type"><select className={selectCls} value={f.source_type} onChange={(e) => set("source_type", e.target.value)}>{["regulation", "statute", "directive", "guidance", "standard", "consultation"].map((t) => <option key={t}>{t}</option>)}</select></Field>
        <Field label="Jurisdiction"><select className={selectCls} value={f.jurisdiction_id} onChange={(e) => { set("jurisdiction_id", e.target.value); set("authority_id", ""); }}>{ref_.jurisdictions.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
        <Field label="Issuing authority"><select className={selectCls} value={f.authority_id} onChange={(e) => set("authority_id", e.target.value)}><option value="">Not recorded</option>{auths.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
        <Field label="Publication date"><Input type="date" value={f.publication_date} onChange={(e) => set("publication_date", e.target.value)} /></Field>
        <Field label="Effective date" hint="A future date is tracked but never treated as currently applicable."><Input type="date" value={f.effective_date} onChange={(e) => set("effective_date", e.target.value)} /></Field>
        <Field label="Official source URL" hint="https:// only — only enter a URL you have opened yourself."><Input type="url" pattern="https://.*" value={f.source_url} onChange={(e) => set("source_url", e.target.value)} /></Field>
        <label className="flex items-center gap-2 self-center text-sm"><input type="checkbox" checked={f.official_publication} onChange={(e) => set("official_publication", e.target.checked)} />Published in an official journal / gazette</label>
        <div className="sm:col-span-2"><Field label="Provenance" hint="How and from where this source was obtained."><Textarea maxLength={2000} value={f.provenance} onChange={(e) => set("provenance", e.target.value)} /></Field></div>
        <div><Button type="submit" disabled={m.isPending}>Register source</Button></div>
      </form>
    </Panel>
  );
}
