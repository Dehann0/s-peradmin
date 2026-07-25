import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { coerceBusinessId } from "@/lib/business-id";
import { licenseFieldsForDb } from "@/lib/license";
import { getSupabase } from "@/lib/supabase";
import {
  DB_DEGERLENDIRME_URL,
  STOCK_VIDEO_URLS,
  type DbType,
} from "@/types/business";

export const runtime = "nodejs";

type UpdateBody = {
  business_id: string | number;
  slug?: string;
  db_type: DbType;
  name?: string;
  primary_color?: string;
  secondary_color?: string;
  video_url?: string | null;
  instagramUrl?: string | null;
  instagram_url?: string | null;
  phone?: string | null;
  wifi_password?: string | null;
  googleMapsUrl?: string | null;
  google_maps_url?: string | null;
  maps_url?: string | null;
  logoUrl?: string | null;
  logo_url?: string | null;
  yolTarifiUrl?: string | null;
  yoltarifi_url?: string | null;
  degerlendirmeUrl?: string | null;
  degerlendirme_url?: string | null;
  license_start?: string | null;
  license_end?: string | null;
  /** Manual panel login — updates auth.users */
  email?: string | null;
  password?: string | null;
};

function isDbType(value: unknown): value is DbType {
  return value === "manual" || value === "integrated";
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

  const rawBusinessId = String(body.business_id ?? "").trim();
  const slug = String(body.slug ?? "").trim();
  const dbType = body.db_type;

  if (!isDbType(dbType)) {
    return NextResponse.json(
      { success: false, error: "db_type 'manual' veya 'integrated' olmalı." },
      { status: 400 }
    );
  }

  if (!rawBusinessId && !slug) {
    return NextResponse.json(
      { success: false, error: "business_id veya slug zorunlu." },
      { status: 400 }
    );
  }

  // Integrated schema uses bigint ids — never pass UUID strings
  const businessId = coerceBusinessId(dbType, rawBusinessId);

  if (
    body.video_url &&
    !STOCK_VIDEO_URLS.includes(body.video_url)
  ) {
    return NextResponse.json(
      { success: false, error: "Geçersiz stok video URL." },
      { status: 400 }
    );
  }

  try {
    const supabase = getSupabase(dbType);

    const settingsPatch: Record<string, unknown> = {};
    const businessesPatch: Record<string, unknown> = {};

    if (body.name !== undefined) {
      const name = body.name.trim();
      settingsPatch.restaurant_name = name;
      if (dbType === "manual") {
        settingsPatch.name = name;
      }
      businessesPatch.name = name;
    }

    if (body.primary_color !== undefined) {
      settingsPatch.primary_color = body.primary_color.trim() || null;
    }
    if (body.secondary_color !== undefined) {
      settingsPatch.secondary_color = body.secondary_color.trim() || null;
    }
    const instagramIncoming =
      body.instagramUrl !== undefined
        ? body.instagramUrl
        : body.instagram_url !== undefined
          ? body.instagram_url
          : undefined;
    if (instagramIncoming !== undefined) {
      settingsPatch.instagram_url = instagramIncoming?.trim() || null;
    }
    if (body.video_url !== undefined) {
      settingsPatch.video_url = body.video_url || null;
    }

    if (dbType === "integrated") {
      // Allowed integrated fields only — NEVER maps_url / phone / wifi / about / address
      const logoIncoming =
        body.logoUrl !== undefined
          ? body.logoUrl
          : body.logo_url !== undefined
            ? body.logo_url
            : undefined;
      if (logoIncoming !== undefined) {
        settingsPatch.logo_url = logoIncoming?.trim() || null;
      }

      const yolIncoming =
        body.yolTarifiUrl !== undefined
          ? body.yolTarifiUrl
          : body.yoltarifi_url !== undefined
            ? body.yoltarifi_url
            : undefined;
      if (yolIncoming !== undefined) {
        settingsPatch.yoltarifi_url = yolIncoming?.trim() || null;
      }

      const degerIncoming =
        body.degerlendirmeUrl !== undefined
          ? body.degerlendirmeUrl
          : body.degerlendirme_url !== undefined
            ? body.degerlendirme_url
            : undefined;
      if (degerIncoming !== undefined) {
        // Exact DB column with Turkish ğ
        settingsPatch[DB_DEGERLENDIRME_URL] = degerIncoming?.trim() || null;
      }
    } else {
      // Manual SaaS fields
      if (body.phone !== undefined) {
        settingsPatch.phone = body.phone?.trim() || null;
      }
      if (body.wifi_password !== undefined) {
        settingsPatch.wifi_password = body.wifi_password?.trim() || null;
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
    }

    if (
      body.license_start !== undefined ||
      body.license_end !== undefined
    ) {
      Object.assign(
        settingsPatch,
        licenseFieldsForDb(
          dbType,
          body.license_start ?? null,
          body.license_end ?? null
        )
      );
    }

    let settingsUpdated = false;
    let businessesUpdated = false;
    let settingsRow: Record<string, unknown> | null = null;

    if (Object.keys(settingsPatch).length > 0) {
      if (businessId) {
        const { data, error } = await supabase
          .from("restaurant_settings")
          .update(settingsPatch)
          .eq("business_id", businessId)
          .select("*");

        if (error) {
          if (
            dbType === "manual" &&
            /maps_url/i.test(error.message) &&
            "maps_url" in settingsPatch
          ) {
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
            if (body.name !== undefined) settingsPatch.name = body.name.trim();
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

    // Manual: update shop-owner auth via Admin API (service role).
    // NEVER use supabase.auth.updateUser() — that targets the current session.
    let authUpdated = false;
    if (dbType === "manual" && businessId != null) {
      const email =
        body.email !== undefined ? String(body.email ?? "").trim() : "";
      const password =
        body.password !== undefined ? String(body.password ?? "") : "";

      const wantsEmail = Boolean(email);
      const wantsPassword = Boolean(password);

      if (wantsEmail || wantsPassword) {
        if (wantsPassword && password.length < 6) {
          return NextResponse.json(
            {
              success: false,
              step: "auth.admin.updateUserById",
              error: "Şifre en az 6 karakter olmalı.",
            },
            { status: 400 }
          );
        }

        let userId = String(businessId);
        const { data: link } = await supabase
          .from("admin_businesses")
          .select("user_id")
          .eq("business_id", businessId)
          .maybeSingle();
        if (link?.user_id) userId = String(link.user_id);

        const { data: existing, error: getUserError } =
          await supabase.auth.admin.getUserById(userId);

        if (getUserError || !existing?.user) {
          return NextResponse.json(
            {
              success: false,
              step: "auth.admin.getUserById",
              error:
                getUserError?.message ||
                `Dükkan sahibi auth kullanıcısı bulunamadı (user_id=${userId}).`,
            },
            { status: 404 }
          );
        }

        const prevMeta =
          (existing.user.user_metadata as Record<string, unknown>) ?? {};

        // Only Admin API — password/email for the shop owner userId
        const attributes: {
          email?: string;
          password?: string;
          email_confirm?: boolean;
          user_metadata?: Record<string, unknown>;
        } = {
          user_metadata: { ...prevMeta },
        };

        if (wantsEmail) {
          attributes.email = email.toLowerCase();
          attributes.email_confirm = true;
          attributes.user_metadata = {
            ...attributes.user_metadata,
            panel_email: email.toLowerCase(),
          };
        }

        if (wantsPassword) {
          attributes.password = password;
          attributes.user_metadata = {
            ...attributes.user_metadata,
            panel_password: password,
          };
        }

        const { data: updated, error: authError } =
          await supabase.auth.admin.updateUserById(userId, attributes);

        if (authError) {
          const detail =
            authError.message ||
            (authError as { error_description?: string }).error_description ||
            (typeof authError === "object"
              ? JSON.stringify(authError)
              : String(authError));
          return NextResponse.json(
            {
              success: false,
              step: "auth.admin.updateUserById",
              error: detail || "Auth kullanıcı güncellenemedi.",
              user_id: userId,
            },
            { status: 400 }
          );
        }

        if (!updated?.user) {
          return NextResponse.json(
            {
              success: false,
              step: "auth.admin.updateUserById",
              error: "Auth güncellemesi boş döndü.",
              user_id: userId,
            },
            { status: 400 }
          );
        }

        authUpdated = true;
      }
    }

    revalidatePath("/");

    return NextResponse.json({
      success: true,
      db_type: dbType,
      business_id: businessId,
      settings_updated: settingsUpdated,
      businesses_updated: businessesUpdated,
      auth_updated: authUpdated,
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
