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

const LIST_COLUMNS =
  "business_id, slug, name, restaurant_name, is_active, video_url, primary_color, secondary_color, instagram_url, phone, wifi_password, maps_url, google_maps_url, logo_url, yoltarifi_url, değerlendirme_url, created_at";

function normalizeRestaurant(
  row: Record<string, unknown>,
  dbType: EngineType
): RestaurantSettings | null {
  const businessIdRaw =
    row.business_id ?? row.businessId ?? row.id ?? null;

  if (businessIdRaw === null || businessIdRaw === undefined) {
    return null;
  }

  const business_id = String(businessIdRaw);
  const name =
    (row.name as string) ||
    (row.restaurant_name as string) ||
    (row.business_name as string) ||
    "İsimsiz";

  const maps =
    (row.maps_url as string | null) ||
    (row.google_maps_url as string | null) ||
    null;

  return {
    business_id,
    name,
    slug: String(row.slug ?? ""),
    is_active: Boolean(row.is_active ?? true),
    db_type: dbType,
    target_db: dbType,
    video_url: (row.video_url as string | null) ?? null,
    primary_color: (row.primary_color as string | null) ?? null,
    secondary_color: (row.secondary_color as string | null) ?? null,
    instagram_url: (row.instagram_url as string | null) ?? null,
    phone: (row.phone as string | null) ?? null,
    wifi_password: (row.wifi_password as string | null) ?? null,
    maps_url: maps,
    google_maps_url: maps,
    logo_url: (row.logo_url as string | null) ?? null,
    yoltarifi_url: (row.yoltarifi_url as string | null) ?? null,
    değerlendirme_url: (row.değerlendirme_url as string | null) ?? null,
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

    let rows: Record<string, unknown>[] | null = null;
    let lastError: string | null = null;

    const explicit = await supabase
      .from("restaurant_settings")
      .select(LIST_COLUMNS)
      .order("name", { ascending: true });

    if (!explicit.error) {
      rows = (explicit.data ?? []) as Record<string, unknown>[];
    } else {
      lastError = explicit.error.message;
      // Fallback: select * if some columns differ
      const all = await supabase
        .from("restaurant_settings")
        .select("*")
        .order("name", { ascending: true });

      if (all.error) {
        const byId = await supabase
          .from("restaurant_settings")
          .select("*")
          .order("business_id", { ascending: true });

        if (byId.error) {
          return {
            success: false,
            error: lastError || all.error.message,
          };
        }
        rows = (byId.data ?? []) as Record<string, unknown>[];
      } else {
        rows = (all.data ?? []) as Record<string, unknown>[];
      }
    }

    const data = (rows ?? [])
      .map((row) => normalizeRestaurant(row, engine))
      .filter((r): r is RestaurantSettings => r !== null);

    return { success: true, data };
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
