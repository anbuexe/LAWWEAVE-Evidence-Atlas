import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Download, ShieldAlert, ShieldCheck, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useWs } from "@/lib/workspace";
import { can } from "@/lib/permissions";
import { diffLines, isTextual, sha256Hex, temporalStatus, today } from "@/lib/evidence";
import { getEvidenceUrl, verifyIntegrity } from "@/lib/evidence.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Empty, ErrorBox, Field, Loading, PageHeader, Panel, Pill, errMsg, selectCls } from "@/components/lfx/ui";
import { VerifBadge } from "@/components/lfx/status";

export const Route = createFileRoute("/_authenticated/sources/$id")({
  head: () => ({ meta: [{ title: "Source — LexForge X" }, { name: "description", content: "Source evidence record." }, { property: "og:title", content: "Source — LexForge X" }, { property: "og:description", content: "Source evidence record." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: SourceDetail,
});

const MAX = 20 * 1024 * 1024;

function SourceDetail() {
  const { id } = Route.useParams();
  const ws = useWs();
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["source", id],
    queryFn: async () => {
      const [s, v, a] = await Promise.all([
        supabase.from("sources").select("*, jurisdictions(name, code), authorities(name, official_url)").eq("id", id).maybeSingle(),
        supabase.from("source_versions").select("*").eq("source_id", id).order("version_no", { ascending: false }),
        supabase.from("audit_events").select("*").eq("workspace_id", ws.workspace_id).in("entity_type", ["sources", "source_versions"]).order("created_at", { ascending: false }).limit(200),
      ]);
      if (s.error) throw s.error; if (v.error) throw v.error; if (a.error) throw a.error;
      if (!s.data) throw new Error("Source not found in this workspace");
      const vids = new Set(v.data.map((x) => x.id));
      return { source: s.data, versions: v.data, history: a.data.filter((e) => e.entity_id === id || vids.has(e.entity_id ?? "")) };
    },
  });
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["source", id] }); void qc.invalidateQueries({ queryKey: ["sources", ws.workspace_id] }); void qc.invalidateQueries({ queryKey: ["dashboard", ws.workspace_id] }); };
  const verify = useServerFn(verifyIntegrity), url = useServerFn(getEvidenceUrl);
  const integrity = useMutation({ mutationFn: (versionId: string) => verify({ data: { versionId } }), onSuccess: (r) => { r.ok ? toast.success("Hash matches the preserved original") : toast.error(r.error ?? "HASH MISMATCH — evidence may have been altered"); refresh(); }, onError: (e) => toast.error(errMsg(e)) });
  const download = useMutation({ mutationFn: (versionId: string) => url({ data: { versionId } }), onSuccess: (r) => { window.open(r.url, "_blank", "noopener"); refresh(); }, onError: (e) => toast.error(errMsg(e)) });
  const setVerif = useMutation({
    mutationFn: async (status: "verified" | "disputed" | "unverified") => { const { error } = await supabase.rpc("set_source_verification", { _source: id, _status: status }); if (error) throw error; },
    onSuccess: () => { toast.success("Verification status updated"); refresh(); }, onError: (e) => toast.error(errMsg(e)),
  });

  if (q.isLoading) return <Loading />;
  if (q.error) return <ErrorBox error={q.error} />;
  const { source: s, versions, history } = q.data!;
  const latest = versions[0];
  const t = temporalStatus(s.effective_date, today());
  const indicators: [string, string, "success" | "warning" | "danger" | "neutral"][] = [
    ["Issuing authority", s.authorities?.name ?? "Not recorded", s.authorities ? "success" : "warning"],
    ["Official publication", s.official_publication ? "Published in official journal" : "Not officially published / unknown", s.official_publication ? "success" : "warning"],
    ["Publication date", s.publication_date ?? "Not recorded", s.publication_date ? "neutral" : "warning"],
    ["Effective date", s.effective_date ? `${s.effective_date} · ${t === "future" ? "NOT YET IN FORCE" : "in force"}` : "Not recorded", t === "future" ? "warning" : s.effective_date ? "success" : "warning"],
    ["Version currency", latest ? `v${latest.version_no}, uploaded ${new Date(latest.uploaded_at).toLocaleDateString()}` : "No original uploaded", latest ? "neutral" : "danger"],
    ["Provenance", s.provenance ? "Documented" : "Not documented", s.provenance ? "success" : "warning"],
    ["Verification status", s.verification_status, s.verification_status === "verified" ? "success" : s.verification_status === "disputed" ? "danger" : "warning"],
  ];
  return (
    <>
      <Link to="/sources" className="text-sm text-muted-foreground hover:text-foreground">← Evidence vault</Link>
      <PageHeader title={s.title} description={`${s.jurisdictions?.name ?? ""} · ${s.source_type} · Source ID ${s.id}`}
        actions={can(ws.role, "verify_source") && <>
          <Button size="sm" variant="outline" onClick={() => setVerif.mutate("disputed")}>Mark disputed</Button>
          <Button size="sm" onClick={() => setVerif.mutate("verified")}>Mark verified</Button>
        </>} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <Panel title="Versions — originals preserved">
            {versions.length === 0 ? <Empty title="No original document">Upload the original file to establish this source's evidence record.</Empty> : (
              <ul className="space-y-3">
                {versions.map((v) => (
                  <li key={v.id} className="rounded-md border border-border p-4">
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                      <div className="min-w-0">
                        <p className="font-medium"><span className="font-mono text-primary">v{v.version_no}</span> · <span className="truncate">{v.file_name}</span></p>
                        <p className="mt-1 break-all font-mono text-[11px] text-muted-foreground">sha256 {v.sha256}</p>
                        <p className="mt-1 text-xs text-muted-foreground">{(v.size_bytes / 1024).toFixed(1)} KB · {v.mime_type || "unknown type"} · uploaded {new Date(v.uploaded_at).toLocaleString()} {v.effective_date && <>· effective {v.effective_date} {temporalStatus(v.effective_date, today()) === "future" && <Pill tone="warning">future</Pill>}</>}</p>
                        <p className="mt-1 text-xs text-muted-foreground">Extraction: {v.extracted_text ? `${v.extracted_text.length.toLocaleString()} characters of text` : "none (binary file — text comparison unavailable)"}</p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-2">
                        {v.integrity_ok === true ? <Pill tone="success"><ShieldCheck className="size-3" />intact</Pill> : v.integrity_ok === false ? <Pill tone="danger"><ShieldAlert className="size-3" />mismatch</Pill> : <Pill>unchecked</Pill>}
                        <div className="flex gap-1">
                          <Button size="sm" variant="outline" onClick={() => integrity.mutate(v.id)} disabled={integrity.isPending}><CheckCircle2 />Re-verify</Button>
                          <Button size="sm" variant="ghost" aria-label={`Download v${v.version_no}`} onClick={() => download.mutate(v.id)}><Download /></Button>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          {can(ws.role, "edit") && <UploadVersion ws={ws.workspace_id} sourceId={s.id} onDone={refresh} />}
          {versions.length > 1 && <Compare versions={versions} />}
        </div>
        <div className="space-y-6">
          <Panel title="Source reliability indicators">
            <p className="mb-3 text-xs text-muted-foreground">Individual indicators only — no composite score. Source quality is not legal certainty.</p>
            <dl className="space-y-3 text-sm">
              {indicators.map(([k, v, tone]) => <div key={k}><dt className="text-xs text-muted-foreground">{k}</dt><dd className="mt-0.5"><Pill tone={tone}>{v}</Pill></dd></div>)}
            </dl>
            {s.source_url && <p className="mt-4 break-all text-xs">Official URL (entered by user): <a className="text-primary underline" href={s.source_url} target="_blank" rel="noreferrer noopener">{s.source_url}</a></p>}
            {s.provenance && <p className="mt-3 whitespace-pre-wrap text-xs text-muted-foreground">{s.provenance}</p>}
            <div className="mt-3"><VerifBadge s={s.verification_status} /></div>
          </Panel>
          <Panel title="Access & modification history">
            {history.length === 0 ? <p className="text-sm text-muted-foreground">No events.</p> : (
              <ul className="space-y-2 text-xs">{history.map((e) => <li key={e.id} className="flex justify-between gap-2"><span><Pill>{e.action}</Pill> {e.entity_type === "source_versions" ? "version" : "record"}</span><time className="font-mono text-muted-foreground">{new Date(e.created_at).toLocaleString()}</time></li>)}</ul>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}

function UploadVersion({ ws, sourceId, onDone }: { ws: string; sourceId: string; onDone: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [eff, setEff] = useState("");
  const [busy, setBusy] = useState(false);
  async function upload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    if (file.size > MAX) { toast.error("Files are limited to 20 MB"); return; }
    setBusy(true);
    try {
      const buf = await file.arrayBuffer();
      const sha256 = await sha256Hex(buf);
      const text = isTextual(file.type, file.name) ? new TextDecoder().decode(buf).slice(0, 500_000) : null;
      const path = `${ws}/${sourceId}/${crypto.randomUUID()}-${file.name.replace(/[^\w.\-]+/g, "_").slice(0, 100)}`;
      const up = await supabase.storage.from("evidence").upload(path, file, { contentType: file.type || "application/octet-stream", upsert: false });
      if (up.error) throw up.error;
      const { error } = await supabase.from("source_versions").insert({
        workspace_id: ws, source_id: sourceId, version_no: 0, storage_path: path, file_name: file.name, mime_type: file.type || null, size_bytes: file.size, sha256,
        effective_date: eff || null, extracted_text: text,
        extraction_meta: { method: text ? "utf8-decode" : "none", client_hash: true, characters: text?.length ?? 0, truncated: !!text && text.length >= 500_000 },
      });
      if (error) throw error;
      toast.success("Original preserved and hashed"); setFile(null); setEff(""); onDone();
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  }
  return (
    <Panel title="Add new version">
      <form onSubmit={upload} className="grid gap-4 sm:grid-cols-[1fr_180px_auto] sm:items-end">
        <Field label="Original file" hint="Up to 20 MB. Text files (.txt, .md, .html, .json, .xml) also get text extraction for comparison."><Input type="file" required onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></Field>
        <Field label="Version effective date"><Input type="date" value={eff} onChange={(e) => setEff(e.target.value)} /></Field>
        <Button type="submit" disabled={busy || !file}><Upload />{busy ? "Hashing…" : "Upload"}</Button>
      </form>
      <p className="mt-3 text-xs text-muted-foreground">Uploaded documents are treated as untrusted input: they are stored and displayed as text only, never executed or used as instructions.</p>
    </Panel>
  );
}

function Compare({ versions }: { versions: { id: string; version_no: number; extracted_text: string | null }[] }) {
  const [a, setA] = useState(versions[1]!.id), [b, setB] = useState(versions[0]!.id);
  const va = versions.find((v) => v.id === a), vb = versions.find((v) => v.id === b);
  const diff = useMemo(() => (va?.extracted_text != null && vb?.extracted_text != null ? diffLines(va.extracted_text, vb.extracted_text) : null), [va, vb]);
  const changed = diff?.filter((d) => d.kind !== "same").length ?? 0;
  return (
    <Panel title="Regulatory time machine — compare versions">
      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        <Field label="Previous"><select className={selectCls} value={a} onChange={(e) => setA(e.target.value)}>{versions.map((v) => <option key={v.id} value={v.id}>v{v.version_no}</option>)}</select></Field>
        <Field label="Current"><select className={selectCls} value={b} onChange={(e) => setB(e.target.value)}>{versions.map((v) => <option key={v.id} value={v.id}>v{v.version_no}</option>)}</select></Field>
      </div>
      {!diff ? <Empty title="Text comparison unavailable">One of these versions is a binary file with no extracted text. Compare the originals manually.</Empty> : (
        <>
          <p className="mb-2 text-xs text-muted-foreground">{changed === 0 ? "No textual differences." : `${changed} changed line(s).`}</p>
          <pre className="max-h-96 overflow-auto rounded-md border border-border bg-background p-3 font-mono text-xs leading-relaxed">
            {diff.map((d, i) => <div key={i} className={d.kind === "added" ? "bg-success/15 text-success" : d.kind === "removed" ? "bg-destructive/15 text-destructive line-through" : "text-muted-foreground"}>{d.kind === "added" ? "+ " : d.kind === "removed" ? "− " : "  "}{d.text}</div>)}
          </pre>
        </>
      )}
    </Panel>
  );
}
