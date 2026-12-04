import { createFileRoute, Link } from "@tanstack/react-router";
import { FileCheck2, GitBranch, Scale, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/lfx/logo";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "LexForge X — Evidence-first regulatory intelligence" },
      { name: "description", content: "Map cross-jurisdictional obligations, preserve evidence with SHA-256 integrity and route every finding through human review." },
      { property: "og:title", content: "LexForge X — Evidence-first regulatory intelligence" },
      { property: "og:description", content: "Map cross-jurisdictional obligations, preserve evidence and route every finding through human review." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const PILLARS = [
  { icon: FileCheck2, t: "Evidence DNA", d: "Originals preserved immutably, hashed with SHA-256, versioned and re-verifiable on demand." },
  { icon: GitBranch, t: "Knowledge graph", d: "Jurisdictions, authorities, sources and obligations — every relationship tied to its basis text." },
  { icon: Scale, t: "Conflict screening", d: "Flags potential inconsistencies with exact excerpts. Never declares a conflict on its own." },
  { icon: ShieldCheck, t: "Human governance", d: "Analyst → independent reviewer → legal approval, with conflict-of-interest declarations." },
];

function Index() {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Logo />
        <Button asChild variant="outline"><Link to="/auth">Sign in</Link></Button>
      </header>
      <main className="mx-auto max-w-6xl px-6 pb-24 pt-16">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary">Regulatory intelligence infrastructure</p>
        <h1 className="mt-4 max-w-3xl text-4xl font-semibold leading-tight tracking-tight md:text-5xl">
          Evidence-first analysis of regulatory obligations across jurisdictions.
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-muted-foreground">
          LexForge X surfaces potential inconsistencies for qualified people to review. It is not a legal authority, and no finding becomes verified without independent human approval.
        </p>
        <div className="mt-8 flex gap-3">
          <Button asChild size="lg"><Link to="/auth">Open workspace</Link></Button>
        </div>
        <div className="mt-20 grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((p) => (
            <div key={p.t} className="bg-card p-6">
              <p.icon className="size-5 text-accent" />
              <h2 className="mt-4 font-semibold">{p.t}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{p.d}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
