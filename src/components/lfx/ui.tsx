import type { ReactNode } from "react";
import { AlertTriangle, Inbox, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4 border-b border-border pb-5">
      <div className="min-w-0">
        <h1 className="truncate text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
    </div>
  );
}
export const Loading = ({ label = "Loading…" }: { label?: string }) => (
  <div className="flex items-center gap-2 py-10 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" />{label}</div>
);
export const ErrorBox = ({ error }: { error: unknown }) => (
  <div role="alert" className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-4 text-sm">
    <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
    <span>{error instanceof Error ? error.message : "Something went wrong."}</span>
  </div>
);
export const Empty = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="flex flex-col items-center rounded-lg border border-dashed border-border px-6 py-12 text-center">
    <Inbox className="mb-3 size-6 text-muted-foreground" />
    <p className="font-medium">{title}</p>
    {children && <div className="mt-1 max-w-md text-sm text-muted-foreground">{children}</div>}
  </div>
);
const TONE = {
  neutral: "border-border bg-muted text-muted-foreground",
  info: "border-primary/40 bg-primary/15 text-primary",
  violet: "border-accent/40 bg-accent/15 text-accent",
  success: "border-success/40 bg-success/15 text-success",
  warning: "border-warning/40 bg-warning/15 text-warning",
  danger: "border-destructive/40 bg-destructive/15 text-destructive",
} as const;
export type Tone = keyof typeof TONE;
export const Pill = ({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) => (
  <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded border px-1.5 py-0.5 text-[11px] font-medium uppercase tracking-wide", TONE[tone], className)}>{children}</span>
);
export const Panel = ({ title, children, className, actions }: { title?: string; children: ReactNode; className?: string; actions?: ReactNode }) => (
  <section className={cn("rounded-lg border border-border bg-card p-5", className)}>
    {title && <div className="mb-4 flex items-center justify-between gap-2"><h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">{title}</h2>{actions}</div>}
    {children}
  </section>
);
export const Field = ({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) => (
  <label className="block space-y-1.5 text-sm"><span className="font-medium">{label}</span>{children}{hint && <span className="block text-xs text-muted-foreground">{hint}</span>}</label>
);
export const selectCls = "h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";
export const errMsg = (e: unknown) => (e && typeof e === "object" && "message" in e ? String((e as { message: unknown }).message) : "Something went wrong");
