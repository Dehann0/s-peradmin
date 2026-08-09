import Image from "next/image";
import { LogoutButton } from "@/components/dashboard/logout-button";

export function DashboardHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/75 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 md:h-16 md:flex-row md:items-center md:justify-between md:gap-3 md:px-6 md:py-0 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <div className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border/60 bg-white">
            <Image
              src="/eniaclogo.png"
              alt="ENIAC ERP 12"
              width={40}
              height={40}
              className="size-full object-cover"
              priority
            />
          </div>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-semibold tracking-tight">
              eniac bilişim qr sistemi
            </p>
            <p className="truncate text-[11px] text-muted-foreground">
              Super Admin · Hibrit Lisans Merkezi
            </p>
          </div>
        </div>

        <div className="w-full sm:w-auto md:w-auto">
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}
