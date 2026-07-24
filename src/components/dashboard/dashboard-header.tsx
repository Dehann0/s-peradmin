import { Shield } from "lucide-react";

export function DashboardHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/75 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 shadow-[0_0_24px_rgba(61,214,198,0.2)]">
            <Shield className="size-4 text-primary" />
          </div>
          <div className="leading-tight">
            <p className="text-sm font-semibold tracking-tight">
              Bilişimci Panel
            </p>
            <p className="text-[11px] text-muted-foreground">
              Super Admin · License Orchestration
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-1.5 rounded-full border border-success/25 bg-success/10 px-2.5 py-1 text-[11px] font-medium text-success sm:inline-flex">
            <span className="size-1.5 rounded-full bg-success shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
            Master DB Connected
          </span>
        </div>
      </div>
    </header>
  );
}
