"use server";

import {
  getEngineStatus,
  getSupabase,
  type EngineType,
} from "@/lib/supabase";
import { licenseStartFromRow } from "@/lib/license";
import {
  DB_DEGERLENDIRME_URL,
  type RestaurantSettings,
} from "@/types/business";

export type ActionResult<T = void> =
  | { success: true; data: T }
  | { success: false; error: string };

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

  const degerlendirme =
    (row[DB_DEGERLENDIRME_URL] as string | null) ||
    (row.degerlendirme_url as string | null) ||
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
    whatsapp_complaint_phone:
      (row.whatsapp_complaint_phone as string | null) ?? null,
    phone: (row.phone as string | null) ?? null,
    wifi_password: (row.wifi_password as string | null) ?? null,
    maps_url: maps,
    google_maps_url: maps,
    logo_url: (row.logo_url as string | null) ?? null,
    yoltarifi_url: (row.yoltarifi_url as string | null) ?? null,
    degerlendirme_url: degerlendirme,
    description: (row.description as string | null) ?? null,
    address: (row.address as string | null) ?? null,
    created_at: (row.created_at as string | null) ?? null,
    updated_at: (row.updated_at as string | null) ?? null,
    license_end_date: (row.license_end_date as string | null) ?? null,
    license_start: licenseStartFromRow(dbType, {
      created_at: (row.created_at as string | null) ?? null,
      updated_at: (row.updated_at as string | null) ?? null,
    }),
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

    // Use select("*") — Turkish column names (ğ) break Supabase typed select parser
    const { data, error } = await supabase
      .from("restaurant_settings")
      .select("*")
      .order("name", { ascending: true });

    let rows: Record<string, unknown>[] = [];

    if (error) {
      const fallback = await supabase
        .from("restaurant_settings")
        .select("*")
        .order("business_id", { ascending: true });

      if (fallback.error) {
        return { success: false, error: error.message };
      }
      rows = (fallback.data ?? []) as unknown as Record<string, unknown>[];
    } else {
      rows = (data ?? []) as unknown as Record<string, unknown>[];
    }

    const normalized = rows
      .map((row) => normalizeRestaurant(row, engine))
      .filter((r): r is RestaurantSettings => r !== null);

    return { success: true, data: normalized };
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
