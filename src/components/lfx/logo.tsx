export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2 font-semibold tracking-tight">
      <svg viewBox="0 0 32 32" className="size-7" aria-hidden="true">
        <rect width="32" height="32" rx="7" fill="var(--primary)" />
        <path d="M9 8v16h8" stroke="var(--primary-foreground)" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M19 12l6 8M25 12l-6 8" stroke="var(--accent)" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
      {!compact && <span>LexForge <span className="text-accent">X</span></span>}
    </span>
  );
}
