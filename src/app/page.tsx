import { AlertCircle } from "lucide-react";
import { getBusinesses } from "@/app/actions/businesses";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import {
  DashboardStats,
  RestaurantList,
} from "@/components/dashboard/restaurant-list";
import { Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const result = await getBusinesses();
  const businesses = result.success ? result.data : [];

  return (
    <div className="min-h-screen">
      <DashboardHeader />

      <main className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            License Control Center
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
            Register tenants, manage license windows, and instantly lock or
            unlock live QR menus across isolated Supabase projects.
          </p>
        </div>

        {!result.success && (
          <Card className="border-destructive/30 status-glow-expired">
            <CardContent className="flex items-start gap-3 py-1">
              <AlertCircle className="mt-0.5 size-5 shrink-0 text-destructive" />
              <div>
                <p className="font-medium text-destructive">
                  Could not load businesses
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {result.error} — check{" "}
                  <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                    .env.local
                  </code>{" "}
                  and that the{" "}
                  <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                    businesses
                  </code>{" "}
                  table exists in your Master Supabase project.
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        <DashboardStats businesses={businesses} />
        <RestaurantList businesses={businesses} />
      </main>
    </div>
  );
}
