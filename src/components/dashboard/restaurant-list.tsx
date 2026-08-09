"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Copy,
  ExternalLink,
  FileArchive,
  KeyRound,
  Plus,
  Search,
  Store,
} from "lucide-react";
import { toast } from "sonner";
import type { RestaurantSettings } from "@/types/business";
import { ADMIN_LOGIN_URL, type EngineType } from "@/lib/engines";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { RestaurantRow } from "@/components/dashboard/restaurant-row";
import { BusinessFormDialog } from "@/components/dashboard/business-form-dialog";
import { getLicenseCountdown } from "@/lib/license";
import { cn } from "@/lib/utils";

type EngineBucket = {
  restaurants: RestaurantSettings[];
  error: string | null;
};

type HybridRestaurantListProps = {
  manual: EngineBucket;
  integrated: EngineBucket;
};

function EngineTable({
  engine,
  restaurants,
  error,
  emptyHint,
}: {
  engine: EngineType;
  restaurants: RestaurantSettings[];
  error: string | null;
  emptyHint: string;
}) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return restaurants;
    return restaurants.filter(
      (r) =>
        r.name.toLowerCase().includes(q) || r.slug.toLowerCase().includes(q)
    );
  }, [restaurants, query]);

  if (error) {
    return (
      <div className="flex items-start gap-3 px-5 py-8">
        <AlertCircle className="mt-0.5 size-5 shrink-0 text-destructive" />
        <div>
          <p className="font-medium text-destructive">Bağlantı / sorgu hatası</p>
          <p className="mt-1 text-sm text-muted-foreground">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="border-b border-border/60 px-5 pb-4">
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="İsim veya slug ara…"
            className="pl-9"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 px-5 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-2xl border border-border bg-muted/50">
            <Store className="size-5 text-muted-foreground" />
          </div>
          <div>
            <p className="font-medium">
              {restaurants.length === 0 ? "Kayıt yok" : "Eşleşme yok"}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{emptyHint}</p>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left">
            <thead>
              <tr className="border-y border-border/70 bg-muted/30 text-xs uppercase tracking-wider text-muted-foreground">
                <th className="px-5 py-3 font-medium">Dükkan</th>
                <th className="hidden px-5 py-3 font-medium md:table-cell">
                  Menü URL
                </th>
                <th className="px-5 py-3 text-center font-medium">
                  Lisans Kill-Switch
                </th>
                <th className="px-5 py-3 text-right font-medium">Aksiyon</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((restaurant) => (
                <RestaurantRow
                  key={`${engine}-${restaurant.business_id}`}
                  restaurant={restaurant}
                  engine={engine}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function HybridRestaurantList({
  manual,
  integrated,
}: HybridRestaurantListProps) {
  const router = useRouter();
  const [createOpen, setCreateOpen] = useState(false);
  const [defaultEngine, setDefaultEngine] = useState<EngineType>("manual");
  const [tab, setTab] = useState<EngineType>("manual");

  function openCreate(engine: EngineType) {
    setDefaultEngine(engine);
    setCreateOpen(true);
  }

  return (
    <>
      <Card>
        <CardHeader className="flex w-full flex-col gap-4 space-y-0 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0 flex-1">
            <CardTitle className="text-lg">Hibrit Dükkan Yönetimi</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              Manuel SaaS ve Entegrasyonlu ERP12 veritabanları — aynı panelden
            </p>
          </div>
          <Button
            onClick={() => openCreate(tab)}
            className="w-full shrink-0 md:w-auto"
          >
            <Plus className="size-4" />
            Add Restaurant
          </Button>
        </CardHeader>

        <CardContent className="px-0 pb-0">
          <Tabs
            value={tab}
            onValueChange={(v) => setTab(v as EngineType)}
            className="gap-0"
          >
            {/* Mobile: vertical stack · md+: compact row (desktop unchanged) */}
            <div className="flex w-full flex-col space-y-3 px-5 pb-4 md:space-y-2">
              <div className="w-full overflow-x-auto md:overflow-visible">
                <TabsList className="grid h-auto w-full min-w-0 grid-cols-2 gap-1 md:inline-flex md:h-11 md:w-fit md:grid-cols-none">
                  <TabsTrigger
                    value="manual"
                    className="w-full gap-1.5 px-2 text-xs sm:gap-2 sm:px-4 sm:text-sm md:w-auto"
                  >
                    <span className="truncate">Manuel SaaS</span>
                    <Badge variant="secondary" className="shrink-0 text-[10px]">
                      {manual.restaurants.length}
                    </Badge>
                  </TabsTrigger>
                  <TabsTrigger
                    value="integrated"
                    className="w-full gap-1.5 px-2 text-xs sm:gap-2 sm:px-4 sm:text-sm md:w-auto"
                  >
                    <span className="truncate">Entegrasyonlu</span>
                    <Badge variant="secondary" className="shrink-0 text-[10px]">
                      {integrated.restaurants.length}
                    </Badge>
                  </TabsTrigger>
                </TabsList>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {tab === "manual"
                  ? "Patiswiss vb. · MANUAL DB · qr.erp12van.com"
                  : "Tamara vb. · INTEGRATED DB · menu.erp12van.com"}
              </p>
            </div>

            <TabsContent value="manual">
              <div className="mx-5 mb-4 flex w-auto flex-col gap-3 space-y-0 rounded-xl border border-primary/30 bg-primary/8 px-4 py-3 md:flex-row md:items-center md:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg border border-primary/25 bg-primary/15 text-primary">
                    <KeyRound className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      Admin Giriş Ekranı URL
                    </p>
                    <a
                      href={ADMIN_LOGIN_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-0.5 inline-flex max-w-full items-center gap-1.5 break-all text-sm font-medium text-primary hover:underline"
                    >
                      {ADMIN_LOGIN_URL}
                      <ExternalLink className="size-3.5 shrink-0" />
                    </a>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Adminli dükkan sahiplerinin panel girişi
                    </p>
                  </div>
                </div>
                <div className="flex w-full shrink-0 flex-col gap-2 sm:flex-row md:w-auto">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full gap-1.5 md:w-auto"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(ADMIN_LOGIN_URL);
                        toast.success("Admin giriş URL kopyalandı.");
                      } catch {
                        toast.error("Kopyalanamadı.");
                      }
                    }}
                  >
                    <Copy className="size-3.5" />
                    Kopyala
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    className="w-full gap-1.5 md:w-auto"
                    onClick={() =>
                      window.open(ADMIN_LOGIN_URL, "_blank", "noopener,noreferrer")
                    }
                  >
                    <ExternalLink className="size-3.5" />
                    Aç
                  </Button>
                </div>
              </div>
              <EngineTable
                engine="manual"
                restaurants={manual.restaurants}
                error={manual.error}
                emptyHint="Manuel SaaS dükkanı eklemek için Add Restaurant kullanın."
              />
            </TabsContent>

            <TabsContent value="integrated">
              <EngineTable
                engine="integrated"
                restaurants={integrated.restaurants}
                error={integrated.error}
                emptyHint="Entegrasyonlu dükkan eklemek için Add Restaurant kullanın."
              />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <BusinessFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        defaultEngine={defaultEngine}
        onCreated={() => router.refresh()}
      />
    </>
  );
}

export function DashboardStats({
  manual,
  integrated,
}: HybridRestaurantListProps) {
  const all = [...manual.restaurants, ...integrated.restaurants];
  const live = all.filter((r) => r.is_active).length;
  const locked = all.length - live;
  const expired = all.filter(
    (r) => getLicenseCountdown(r.license_end_date).expired
  );
  const expiredNames = expired.map((r) => r.name);
  const expiredHint =
    expiredNames.length === 0
      ? "Dolmuş lisans yok"
      : expiredNames.length <= 3
        ? expiredNames.join(", ")
        : `${expiredNames.slice(0, 3).join(", ")} +${expiredNames.length - 3}`;

  const stats = [
    {
      label: "Toplam Dükkan",
      value: all.length,
      hint: `${manual.restaurants.length} manuel · ${integrated.restaurants.length} entegre`,
      accent: "text-foreground",
    },
    {
      label: "Lisans Aktif",
      value: live,
      hint: "Kill-switch açık",
      accent: "text-success",
    },
    {
      label: "Lisans Pasif",
      value: locked,
      hint: "Kill-switch kapalı",
      accent: "text-destructive",
    },
    {
      label: "Lisansı Dolmuş",
      value: expired.length,
      hint: expiredHint,
      accent: "text-destructive",
    },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      {stats.map((stat) => (
        <Card key={stat.label} className="py-4">
          <CardContent className="flex flex-col gap-1">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {stat.label}
            </p>
            <p
              className={`text-3xl font-semibold tracking-tight ${stat.accent}`}
            >
              {stat.value}
            </p>
            <p className="line-clamp-2 text-xs text-muted-foreground">
              {stat.hint}
            </p>
          </CardContent>
        </Card>
      ))}

      <Link href="/entegrasyon" className="block h-full">
        <Card
          className={cn(
            "h-full py-4 transition-colors hover:border-primary/40 hover:bg-primary/5"
          )}
        >
          <CardContent className="flex h-full flex-col gap-1">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Entegrasyon Dosyası
            </p>
            <div className="mt-1 flex items-center gap-2">
              <FileArchive className="size-7 text-primary" />
              <p className="text-xl font-semibold tracking-tight text-primary">
                İndir
              </p>
            </div>
            <p className="mt-auto line-clamp-2 text-xs text-muted-foreground">
              ENİAC QR paketi + SQL
            </p>
          </CardContent>
        </Card>
      </Link>
    </div>
  );
}
