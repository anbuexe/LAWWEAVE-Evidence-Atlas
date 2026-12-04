import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Activity, FileText, GitBranch, LayoutDashboard, ListChecks, LogOut, Scale, Settings, ScrollText } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { WorkspaceProvider, useWorkspace } from "@/lib/workspace";
import { ROLE_LABEL } from "@/lib/permissions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loading, errMsg, selectCls } from "@/components/lfx/ui";
import { Logo } from "@/components/lfx/logo";

export const Route = createFileRoute("/_authenticated")({ component: AuthLayout });

function AuthLayout() {
  const { session, loading } = useAuth();
  const navigate = useNavigate();
  useEffect(() => { if (!loading && !session) void navigate({ to: "/auth" }); }, [loading, session, navigate]);
  if (loading || !session) return <div className="flex min-h-screen items-center justify-center"><Loading label="Checking session…" /></div>;
  return <WorkspaceProvider userId={session.user.id}><Shell email={session.user.email ?? ""} /></WorkspaceProvider>;
}

const NAV = [
  { to: "/dashboard", label: "Intelligence center", icon: LayoutDashboard },
  { to: "/sources", label: "Evidence vault", icon: FileText },
  { to: "/obligations", label: "Obligations", icon: ListChecks },
  { to: "/graph", label: "Knowledge graph", icon: GitBranch },
  { to: "/findings", label: "Findings & review", icon: Scale },
  { to: "/audit", label: "Audit log", icon: ScrollText },
  { to: "/settings", label: "Workspace", icon: Settings },
] as const;

function Shell({ email }: { email: string }) {
  const { memberships, current, select, loading } = useWorkspace();
  if (loading) return <div className="flex min-h-screen items-center justify-center"><Loading label="Loading workspaces…" /></div>;
  if (!current) return <CreateWorkspace />;
  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar px-3 py-4 md:flex">
        <div className="px-2"><Logo /></div>
        <div className="mt-6 px-1">
          <label className="sr-only" htmlFor="ws">Workspace</label>
          <select id="ws" className={selectCls} value={current.workspace_id} onChange={(e) => select(e.target.value)}>
            {memberships.map((m) => <option key={m.workspace_id} value={m.workspace_id}>{m.name}</option>)}
          </select>
          <p className="mt-1.5 px-1 text-xs text-muted-foreground">Role: {ROLE_LABEL[current.role]}</p>
        </div>
        <nav className="mt-6 flex-1 space-y-0.5">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-sidebar-foreground hover:bg-sidebar-accent" activeProps={{ className: "bg-sidebar-accent text-sidebar-accent-foreground font-medium" }}>
              <n.icon className="size-4" />{n.label}
            </Link>
          ))}
        </nav>
        <div className="border-t border-sidebar-border px-2 pt-3">
          <p className="truncate text-xs text-muted-foreground">{email}</p>
          <button type="button" className="mt-2 flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground" onClick={() => supabase.auth.signOut()}><LogOut className="size-4" />Sign out</button>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 overflow-x-auto border-b border-border bg-sidebar px-3 py-2 md:hidden">
          {NAV.map((n) => <Link key={n.to} to={n.to} aria-label={n.label} className="rounded-md p-2 text-muted-foreground" activeProps={{ className: "bg-sidebar-accent text-foreground" }}><n.icon className="size-4" /></Link>)}
          <Activity className="ml-auto size-4 text-muted-foreground" aria-hidden="true" />
        </div>
        <main className="mx-auto max-w-7xl px-5 py-8 md:px-8"><Outlet /></main>
      </div>
    </div>
  );
}

function CreateWorkspace() {
  const { refetch, select } = useWorkspace();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  async function create(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    const { data, error } = await supabase.rpc("create_workspace", { _name: name });
    setBusy(false);
    if (error) return toast.error(errMsg(error));
    select(data); refetch();
  }
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <form onSubmit={create} className="w-full max-w-md rounded-lg border border-border bg-card p-6">
        <Logo />
        <h1 className="mt-6 text-lg font-semibold">Create your workspace</h1>
        <p className="mt-1 text-sm text-muted-foreground">Each workspace is an isolated tenant. Data never crosses between workspaces. You will be its owner.</p>
        <Input className="mt-5" required minLength={2} maxLength={120} placeholder="e.g. Meridian Bank — Compliance" value={name} onChange={(e) => setName(e.target.value)} aria-label="Workspace name" />
        <div className="mt-4 flex gap-2">
          <Button type="submit" disabled={busy}>{busy ? "Creating…" : "Create workspace"}</Button>
          <Button type="button" variant="ghost" onClick={() => supabase.auth.signOut()}>Sign out</Button>
        </div>
      </form>
    </div>
  );
}
