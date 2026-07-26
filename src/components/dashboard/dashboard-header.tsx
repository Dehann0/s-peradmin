import { Shield } from "lucide-react";
import { getEngineStatus } from "@/lib/supabase";
import { Badge } from "@/components/ui/badge";
import { LogoutButton } from "@/components/dashboard/logout-button";

export function DashboardHeader() {
  const manual = getEngineStatus("manual");
  const integrated = getEngineStatus("integrated");

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/75 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 shadow-[0_0_24px_rgba(61,214,198,0.2)]">
            <Shield className="size-4 text-primary" />
          </div>
          <div className="leading-tight">
            <p className="text-sm font-semibold tracking-tight">
              Bilişimci Panel
            </p>
            <p className="text-[11px] text-muted-foreground">
              Super Admin · Hibrit Lisans Merkezi
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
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
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}
