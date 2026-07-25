import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getSupabase } from "@/lib/supabase";
import {
  STOCK_VIDEO_FILES,
  buildStockVideoPublicUrl,
  type DbType,
} from "@/types/business";

export const runtime = "nodejs";

type UpdateBody = {
  business_id: string;
  slug?: string;
  db_type: DbType;
  name?: string;
  primary_color?: string;
  secondary_color?: string;
  video_url?: string | null;
  instagram_url?: string | null;
  phone?: string | null;
  wifi_password?: string | null;
  googleMapsUrl?: string | null;
  google_maps_url?: string | null;
  maps_url?: string | null;
};

function isDbType(value: unknown): value is DbType {
  return value === "manual" || value === "integrated";
}

function resolveVideoUrl(
  dbType: DbType,
  videoUrl: string | null | undefined
): string | null | undefined {
  if (videoUrl === undefined) return undefined;
  if (videoUrl === null || videoUrl === "") return null;

  // Already a full URL
  if (videoUrl.startsWith("http://") || videoUrl.startsWith("https://")) {
    return videoUrl;
  }

  // Filename from stock list → public URL (manual bucket)
  if (dbType === "manual") {
    if (!STOCK_VIDEO_FILES.includes(videoUrl as (typeof STOCK_VIDEO_FILES)[number])) {
      return videoUrl;
    }
    const base = process.env.MANUAL_SUPABASE_URL?.replace(/\/$/, "") || "";
    return base ? buildStockVideoPublicUrl(base, videoUrl) : videoUrl;
  }

  return videoUrl;
}

export async function POST(request: Request) {
  return handleUpdate(request);
}

export async function PUT(request: Request) {
  return handleUpdate(request);
}

async function handleUpdate(request: Request) {
  let body: UpdateBody;

  try {
    body = (await request.json()) as UpdateBody;
  } catch {
    return NextResponse.json(
      { success: false, error: "Geçersiz JSON gövdesi." },
      { status: 400 }
    );
  }

  const businessId = String(body.business_id ?? "").trim();
  const slug = String(body.slug ?? "").trim();
  const dbType = body.db_type;

  if (!isDbType(dbType)) {
    return NextResponse.json(
      { success: false, error: "db_type 'manual' veya 'integrated' olmalı." },
      { status: 400 }
    );
  }

  if (!businessId && !slug) {
    return NextResponse.json(
      { success: false, error: "business_id veya slug zorunlu." },
      { status: 400 }
    );
  }

  try {
    const supabase = getSupabase(dbType);

    const settingsPatch: Record<string, unknown> = {};
    const businessesPatch: Record<string, unknown> = {};

    if (body.name !== undefined) {
      const name = body.name.trim();
      settingsPatch.name = name;
      settingsPatch.restaurant_name = name;
      businessesPatch.name = name;
    }

    if (body.primary_color !== undefined) {
      settingsPatch.primary_color = body.primary_color.trim() || null;
    }
    if (body.secondary_color !== undefined) {
      settingsPatch.secondary_color = body.secondary_color.trim() || null;
    }
    if (body.instagram_url !== undefined) {
      settingsPatch.instagram_url = body.instagram_url?.trim() || null;
    }
    if (body.phone !== undefined) {
      settingsPatch.phone = body.phone?.trim() || null;
    }
    if (body.wifi_password !== undefined) {
      settingsPatch.wifi_password = body.wifi_password?.trim() || null;
    }
    if (body.video_url !== undefined) {
      settingsPatch.video_url = resolveVideoUrl(dbType, body.video_url);
    }

    const mapsIncoming =
      body.googleMapsUrl !== undefined
        ? body.googleMapsUrl
        : body.google_maps_url !== undefined
          ? body.google_maps_url
          : body.maps_url !== undefined
            ? body.maps_url
            : undefined;

    if (mapsIncoming !== undefined) {
      settingsPatch.maps_url = mapsIncoming?.trim() || null;
    }

    let settingsUpdated = false;
    let businessesUpdated = false;
    let settingsRow: Record<string, unknown> | null = null;

    // ── restaurant_settings ──────────────────────────────────────
    if (Object.keys(settingsPatch).length > 0) {
      if (businessId) {
        let query = supabase
          .from("restaurant_settings")
          .update(settingsPatch)
          .eq("business_id", businessId)
          .select("*");

        const { data, error } = await query;

        if (error) {
          if (/maps_url/i.test(error.message) && "maps_url" in settingsPatch) {
            const mapsValue = settingsPatch.maps_url;
            delete settingsPatch.maps_url;
            settingsPatch.google_maps_url = mapsValue;
            const retryMaps = await supabase
              .from("restaurant_settings")
              .update(settingsPatch)
              .eq("business_id", businessId)
              .select("*");
            if (retryMaps.error) {
              return NextResponse.json(
                {
                  success: false,
                  step: "restaurant_settings.update",
                  error: retryMaps.error.message,
                },
                { status: 400 }
              );
            }
            settingsRow =
              (retryMaps.data?.[0] as Record<string, unknown>) ?? null;
            settingsUpdated = (retryMaps.data?.length ?? 0) > 0;
          } else if (/restaurant_name/i.test(error.message)) {
            delete settingsPatch.restaurant_name;
            const retry = await supabase
              .from("restaurant_settings")
              .update(settingsPatch)
              .eq("business_id", businessId)
              .select("*");
            if (retry.error) {
              return NextResponse.json(
                {
                  success: false,
                  step: "restaurant_settings.update",
                  error: retry.error.message,
                },
                { status: 400 }
              );
            }
            settingsRow = (retry.data?.[0] as Record<string, unknown>) ?? null;
            settingsUpdated = (retry.data?.length ?? 0) > 0;
          } else {
            return NextResponse.json(
              {
                success: false,
                step: "restaurant_settings.update",
                error: error.message,
              },
              { status: 400 }
            );
          }
        } else {
          settingsRow = (data?.[0] as Record<string, unknown>) ?? null;
          settingsUpdated = (data?.length ?? 0) > 0;
        }
      }

      // Fallback by slug
      if (!settingsUpdated && slug) {
        const { data, error } = await supabase
          .from("restaurant_settings")
          .update(settingsPatch)
          .eq("slug", slug)
          .select("*");

        if (error) {
          return NextResponse.json(
            {
              success: false,
              step: "restaurant_settings.update.slug",
              error: error.message,
            },
            { status: 400 }
          );
        }
        settingsRow = (data?.[0] as Record<string, unknown>) ?? null;
        settingsUpdated = (data?.length ?? 0) > 0;
      }
    }

    // ── businesses ───────────────────────────────────────────────
    if (Object.keys(businessesPatch).length > 0) {
      if (businessId) {
        const byId = await supabase
          .from("businesses")
          .update(businessesPatch)
          .eq("id", businessId)
          .select("id");

        if (!byId.error && (byId.data?.length ?? 0) > 0) {
          businessesUpdated = true;
        } else {
          const byBusinessId = await supabase
            .from("businesses")
            .update(businessesPatch)
            .eq("business_id", businessId)
            .select("id, business_id");

          if (!byBusinessId.error && (byBusinessId.data?.length ?? 0) > 0) {
            businessesUpdated = true;
          }
        }
      }

      if (!businessesUpdated && slug) {
        const bySlug = await supabase
          .from("businesses")
          .update(businessesPatch)
          .eq("slug", slug)
          .select("id");

        if (!bySlug.error && (bySlug.data?.length ?? 0) > 0) {
          businessesUpdated = true;
        }
      }
    }

    if (!settingsUpdated && Object.keys(settingsPatch).length > 0) {
      return NextResponse.json(
        {
          success: false,
          step: "restaurant_settings.update",
          error: `[${dbType}] Kayıt bulunamadı. business_id="${businessId || "—"}", slug="${slug || "—"}".`,
        },
        { status: 404 }
      );
    }

    revalidatePath("/");

    return NextResponse.json({
      success: true,
      db_type: dbType,
      business_id: businessId,
      settings_updated: settingsUpdated,
      businesses_updated: businessesUpdated,
      restaurant: settingsRow,
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        error:
          err instanceof Error ? err.message : "İşletme güncellenemedi.",
      },
      { status: 500 }
    );
  }
}
