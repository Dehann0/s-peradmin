"use server";

import {
  getEngineStatus,
  getSupabase,
  type EngineType,
} from "@/lib/supabase";
import type { RestaurantSettings } from "@/types/business";

export type ActionResult<T = void> =
  | { success: true; data: T }
  | { success: false; error: string };

function normalizeRestaurant(
  row: Record<string, unknown>,
  dbType: EngineType
): RestaurantSettings {
  const name =
    (row.name as string) ||
    (row.restaurant_name as string) ||
    (row.business_name as string) ||
    "İsimsiz";

  const businessId =
    (row.business_id as string | number | undefined) ??
    (row.id as string | number);

  return {
    id: row.id as string | number,
    business_id: businessId,
    name,
    slug: String(row.slug ?? ""),
    is_active: Boolean(row.is_active ?? true),
    db_type: dbType,
    video_url: (row.video_url as string | null) ?? null,
    created_at: (row.created_at as string | null) ?? null,
  };
}

export async function listRestaurants(
  engine: EngineType
): Promise<ActionResult<RestaurantSettings[]>> {
  const status = getEngineStatus(engine);
  if (!status.configured) {
    return {
      success: false,
      error: `Eksik ortam değişkenleri: ${status.missing.join(", ")}`,
    };
  }

  try {
    const supabase = getSupabase(engine);
    const { data, error } = await supabase
      .from("restaurant_settings")
      .select("*")
      .order("name", { ascending: true });

    if (error) {
      const fallback = await supabase
        .from("restaurant_settings")
        .select("*")
        .order("id", { ascending: true });

      if (fallback.error) {
        return { success: false, error: error.message };
      }

      return {
        success: true,
        data: (fallback.data ?? []).map((row) =>
          normalizeRestaurant(row as Record<string, unknown>, engine)
        ),
      };
    }

    return {
      success: true,
      data: (data ?? []).map((row) =>
        normalizeRestaurant(row as Record<string, unknown>, engine)
      ),
    };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error ? err.message : "Dükkanlar yüklenemedi.",
    };
  }
}

export async function getDashboardSnapshot(): Promise<{
  manual: ActionResult<RestaurantSettings[]>;
  integrated: ActionResult<RestaurantSettings[]>;
}> {
  const [manual, integrated] = await Promise.all([
    listRestaurants("manual"),
    listRestaurants("integrated"),
  ]);

  return { manual, integrated };
}
