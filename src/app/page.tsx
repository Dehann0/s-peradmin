import { getDashboardSnapshot } from "@/app/actions/restaurants";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import {
  DashboardStats,
  HybridRestaurantList,
} from "@/components/dashboard/restaurant-list";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const snapshot = await getDashboardSnapshot();

  const manual = {
    restaurants: snapshot.manual.success ? snapshot.manual.data : [],
    error: snapshot.manual.success ? null : snapshot.manual.error,
  };

  const integrated = {
    restaurants: snapshot.integrated.success ? snapshot.integrated.data : [],
    error: snapshot.integrated.success ? null : snapshot.integrated.error,
  };

  return (
    <div className="min-h-screen">
      <DashboardHeader />

      <main className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            License Control Center
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
            Manuel SaaS ve Entegrasyonlu ERP12 veritabanlarını tek panelden
            yönetin. Kill-switch ile anında lisans kilitleyin; yeni işletmeleri
            güvenli INSERT ile ekleyin.
          </p>
        </div>

        <DashboardStats manual={manual} integrated={integrated} />
        <HybridRestaurantList manual={manual} integrated={integrated} />
      </main>
    </div>
  );
}
