"use server";

import { revalidatePath } from "next/cache";
import {
  getEngineStatus,
  getSupabase,
  type EngineType,
} from "@/lib/supabase";
import type { RestaurantSettings } from "@/types/business";

export type ActionResult<T = void> =
  | { success: true; data: T }
  | { success: false; error: string };

function normalizeRestaurant(row: Record<string, unknown>): RestaurantSettings {
  const name =
    (row.name as string) ||
    (row.restaurant_name as string) ||
    (row.business_name as string) ||
    "İsimsiz";

  return {
    id: row.id as string | number,
    name,
    slug: String(row.slug ?? ""),
    is_active: Boolean(row.is_active ?? true),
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
      // Some DBs may order by restaurant_name instead of name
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
          normalizeRestaurant(row as Record<string, unknown>)
        ),
      };
    }

    return {
      success: true,
      data: (data ?? []).map((row) =>
        normalizeRestaurant(row as Record<string, unknown>)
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

export async function toggleRestaurantActive(
  engine: EngineType,
  slug: string,
  isActive: boolean
): Promise<ActionResult<{ is_active: boolean }>> {
  const targetSlug = slug?.trim();
  if (!targetSlug) {
    return { success: false, error: "Slug gerekli." };
  }

  try {
    const supabase = getSupabase(engine);

    // Unique slug — never rely on list index / coerced id
    const { error, count } = await supabase
      .from("restaurant_settings")
      .update({ is_active: isActive }, { count: "exact" })
      .eq("slug", targetSlug);

    if (error) return { success: false, error: error.message };

    if (count === 0) {
      return {
        success: false,
        error: `restaurant_settings içinde slug="${targetSlug}" bulunamadı.`,
      };
    }

    revalidatePath("/");
    return { success: true, data: { is_active: isActive } };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : "Kill-switch güncellenemedi.",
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
