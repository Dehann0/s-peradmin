"use client";

import { useMemo, useState } from "react";
import { Plus, Search, Store } from "lucide-react";
import type { Business } from "@/types/business";
import { getLicenseStatus } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RestaurantRow } from "@/components/dashboard/restaurant-row";
import { BusinessFormDialog } from "@/components/dashboard/business-form-dialog";

type RestaurantListProps = {
  businesses: Business[];
};

export function RestaurantList({ businesses }: RestaurantListProps) {
  const [query, setQuery] = useState("");
  const [createOpen, setCreateOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return businesses;
    return businesses.filter(
      (b) =>
        b.restaurant_name.toLowerCase().includes(q) ||
        b.slug.toLowerCase().includes(q)
    );
  }, [businesses, query]);

  return (
    <>
      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-lg">Restaurants</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              Master registry for all tenant QR menus
            </p>
          </div>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name or slug…"
                className="pl-9"
              />
            </div>
            <Button onClick={() => setCreateOpen(true)} className="shrink-0">
              <Plus className="size-4" />
              Add Restaurant
            </Button>
          </div>
        </CardHeader>

        <CardContent className="px-0 pb-0">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 px-5 py-16 text-center">
              <div className="flex size-12 items-center justify-center rounded-2xl border border-border bg-muted/50">
                <Store className="size-5 text-muted-foreground" />
              </div>
              <div>
                <p className="font-medium">
                  {businesses.length === 0
                    ? "No restaurants registered yet"
                    : "No matches found"}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {businesses.length === 0
                    ? "Register the first tenant to start orchestrating licenses."
                    : "Try a different search term."}
                </p>
              </div>
              {businesses.length === 0 && (
                <Button onClick={() => setCreateOpen(true)} className="mt-2">
                  <Plus className="size-4" />
                  Register Restaurant
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left">
                <thead>
                  <tr className="border-y border-border/70 bg-muted/30 text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="px-5 py-3 font-medium">Restaurant</th>
                    <th className="px-5 py-3 font-medium">License</th>
                    <th className="px-5 py-3 font-medium text-center">
                      Kill Switch
                    </th>
                    <th className="px-5 py-3 font-medium text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((business) => (
                    <RestaurantRow key={business.id} business={business} />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <BusinessFormDialog open={createOpen} onOpenChange={setCreateOpen} />
    </>
  );
}

export function DashboardStats({ businesses }: { businesses: Business[] }) {
  const total = businesses.length;
  const live = businesses.filter((b) => b.is_active).length;
  const locked = total - live;
  const expiring = businesses.filter(
    (b) => getLicenseStatus(b.license_end_date) === "expiring"
  ).length;
  const expired = businesses.filter(
    (b) => getLicenseStatus(b.license_end_date) === "expired"
  ).length;

  const stats = [
    {
      label: "Total Tenants",
      value: total,
      hint: "Registered restaurants",
      accent: "text-foreground",
    },
    {
      label: "Live Menus",
      value: live,
      hint: "Kill-switch unlocked",
      accent: "text-success",
    },
    {
      label: "Locked",
      value: locked,
      hint: "Kill-switch engaged",
      accent: "text-destructive",
    },
    {
      label: "License Alerts",
      value: expiring + expired,
      hint:
        expired > 0
          ? `${expired} expired · ${expiring} soon`
          : `${expiring} expiring ≤15 days`,
      accent: expired > 0 ? "text-destructive" : "text-warning",
    },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat) => (
        <Card key={stat.label} className="py-4">
          <CardContent className="flex flex-col gap-1">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {stat.label}
            </p>
            <p className={`text-3xl font-semibold tracking-tight ${stat.accent}`}>
              {stat.value}
            </p>
            <p className="text-xs text-muted-foreground">{stat.hint}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
