import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { useWs } from "@/lib/workspace";
import { Empty, ErrorBox, Loading, PageHeader, Panel, Pill } from "@/components/lfx/ui";
import { CLASS_LABEL, STAGE_LABEL, type FClass, type Stage } from "@/components/lfx/status";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Intelligence center — LexForge X" }, { name: "description", content: "Executive overview from persisted workspace records." }, { property: "og:title", content: "Intelligence center — LexForge X" }, { property: "og:description", content: "Executive overview." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Dashboard,
});

const OPEN: Stage[] = ["draft", "automated_analysis", "analyst_review", "independent_review", "legal_approval"];

function Dashboard() {
  const ws = useWs();
  const q = useQuery({
    queryKey: ["dashboard", ws.workspace_id],
    queryFn: async () => {
      const w = ws.workspace_id;
      const since = new Date(Date.now() - 30 * 864e5).toISOString();
      const [j, s, f, v, a] = await Promise.all([
        supabase.from("jurisdictions").select("id", { count: "exact", head: true }).eq("workspace_id", w),
        supabase.from("sources").select("verification_status").eq("workspace_id", w),
        supabase.from("findings").select("stage, classification").eq("workspace_id", w),
        supabase.from("source_versions").select("version_no, integrity_ok, uploaded_at").eq("workspace_id", w),
        supabase.from("audit_events").select("id, action, entity_type, created_at").eq("workspace_id", w).order("created_at", { ascending: false }).limit(10),
      ]);
      for (const r of [j, s, f, v, a]) if (r.error) throw r.error;
      const findings = f.data ?? [], versions = v.data ?? [];
      return {
        jurisdictions: j.count ?? 0,
        sources: s.data?.length ?? 0,
        sourcesVerified: s.data?.filter((x) => x.verification_status === "verified").length ?? 0,
        potential: findings.filter((x) => x.classification === "potential_conflict" && OPEN.includes(x.stage)).length,
        unresolved: findings.filter((x) => x.classification === "unresolved_interpretation" && OPEN.includes(x.stage)).length,
        verified: findings.filter((x) => x.stage === "verified").length,
        pending: findings.filter((x) => ["analyst_review", "independent_review", "legal_approval"].includes(x.stage)).length,
        changes: versions.filter((x) => x.version_no > 1 && x.uploaded_at >= since).length,
        integrity: { ok: versions.filter((x) => x.integrity_ok === true).length, failed: versions.filter((x) => x.integrity_ok === false).length, unchecked: versions.filter((x) => x.integrity_ok === null).length },
        risk: (Object.keys(CLASS_LABEL) as FClass[]).map((c) => ({ name: CLASS_LABEL[c], value: findings.filter((x) => x.classification === c && OPEN.includes(x.stage)).length })),
        workload: OPEN.map((st) => ({ name: STAGE_LABEL[st], value: findings.filter((x) => x.stage === st).length })),
        activity: a.data ?? [],
      };
    },
  });
  if (q.isLoading) return <Loading />;
  if (q.error) return <ErrorBox error={q.error} />;
  const d = q.data!;
  const metrics = [
    { l: "Active jurisdictions", v: d.jurisdictions, to: "/sources" },
    { l: "Regulatory sources", v: d.sources, sub: `${d.sourcesVerified} verified`, to: "/sources" },
    { l: "Potential conflicts", v: d.potential, to: "/findings" },
    { l: "Unresolved questions", v: d.unresolved, to: "/findings" },
    { l: "Verified findings", v: d.verified, to: "/findings" },
    { l: "Pending reviews", v: d.pending, to: "/findings" },
    { l: "Changes · 30 days", v: d.changes, sub: "new source versions", to: "/sources" },
    { l: "Evidence integrity", v: d.integrity.ok, sub: `${d.integrity.failed} failed · ${d.integrity.unchecked} unchecked`, to: "/sources" },
  ] as const;
  return (
    <>
      <PageHeader title={`${ws.name}`} description="Every figure is computed live from records in this workspace." />
      <div className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((m) => (
          <Link key={m.l} to={m.to} className="bg-card p-5 hover:bg-secondary">
            <p className="text-xs uppercase tracking-wider text-muted-foreground">{m.l}</p>
            <p className="mt-2 font-mono text-3xl font-medium">{m.v}</p>
            {"sub" in m && <p className="mt-1 text-xs text-muted-foreground">{m.sub}</p>}
          </Link>
        ))}
      </div>
      {d.integrity.failed > 0 && <div className="mt-4"><ErrorBox error={new Error(`${d.integrity.failed} evidence file(s) failed SHA-256 re-verification. Investigate in the evidence vault.`)} /></div>}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Open findings by classification"><Chart data={d.risk} color="var(--chart-2)" /></Panel>
        <Panel title="Review workload by stage"><Chart data={d.workload} color="var(--chart-1)" /></Panel>
      </div>
      <Panel title="Recent activity" className="mt-6" actions={<Link to="/audit" className="text-xs text-primary hover:underline">Full audit log</Link>}>
        {d.activity.length === 0 ? <Empty title="No activity yet">Start by adding a jurisdiction and a source in the evidence vault.</Empty> : (
          <ul className="divide-y divide-border text-sm">
            {d.activity.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-3 py-2">
                <span><Pill>{e.action}</Pill> <span className="ml-2 text-muted-foreground">{e.entity_type.replace("_", " ")}</span></span>
                <time className="font-mono text-xs text-muted-foreground">{new Date(e.created_at).toLocaleString()}</time>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}

function Chart({ data, color }: { data: { name: string; value: number }[]; color: string }) {
  if (data.every((x) => x.value === 0)) return <Empty title="No open findings" />;
  return (
    <div className="h-56">
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ left: 20 }}>
          <XAxis type="number" allowDecimals={false} stroke="var(--muted-foreground)" fontSize={12} />
          <YAxis type="category" dataKey="name" width={150} stroke="var(--muted-foreground)" fontSize={12} />
          <Tooltip cursor={{ fill: "var(--secondary)" }} contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 6 }} />
          <Bar dataKey="value" fill={color} radius={[0, 3, 3, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
