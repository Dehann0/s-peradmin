import { Shield } from "lucide-react";
import { getEngineStatus } from "@/lib/supabase";
import { Badge } from "@/components/ui/badge";
import { LogoutButton } from "@/components/dashboard/logout-button";

export function DashboardHeader() {
  const manual = getEngineStatus("manual");
  const integrated = getEngineStatus("integrated");

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/75 backdrop-blur-xl">
      {/* Mobile: stacked · md+: original single-row bar */}
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 md:h-16 md:flex-row md:items-center md:justify-between md:gap-3 md:px-6 md:py-0 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 shadow-[0_0_24px_rgba(61,214,198,0.2)]">
            <Shield className="size-4 text-primary" />
          </div>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-semibold tracking-tight">
              Bilişimci Panel
            </p>
            <p className="truncate text-[11px] text-muted-foreground">
              Super Admin · Hibrit Lisans Merkezi
            </p>
          </div>
        </div>

        <div className="flex w-full flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between md:w-auto md:justify-end md:gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={manual.configured ? "success" : "destructive"}>
              <span
                className={`size-1.5 rounded-full ${
                  manual.configured ? "bg-success" : "bg-destructive"
                }`}
              />
              MANUAL
            </Badge>
            <Badge variant={integrated.configured ? "success" : "destructive"}>
              <span
                className={`size-1.5 rounded-full ${
                  integrated.configured ? "bg-success" : "bg-destructive"
                }`}
              />
              INTEGRATED
            </Badge>
          </div>
          <div className="w-full sm:w-auto md:w-auto">
            <LogoutButton />
          </div>
        </div>
      </div>
    </header>
  );
}
