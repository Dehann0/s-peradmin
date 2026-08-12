import { revalidatePath } from "next/cache";
import {
  apiError,
  apiSuccess,
  isDbType,
  turkishError,
} from "@/lib/api-response";
import { coerceBusinessId } from "@/lib/business-id";
import { licenseFieldsForDb } from "@/lib/license";
import { getSupabase } from "@/lib/supabase";
import { expandStockFilenameIfKnown } from "@/lib/video-url";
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
  whatsappComplaintPhone?: string | null;
  whatsapp_complaint_phone?: string | null;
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
  /** Manual: restaurant_settings.description */
  description?: string | null;
  /** @deprecated use description */
  about?: string | null;
  address?: string | null;
  license_start?: string | null;
  license_end?: string | null;
  /** Manual panel login — updates auth.users */
  email?: string | null;
  password?: string | null;
};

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
    return apiError("Geçersiz JSON gövdesi.", { step: "parse" });
  }

  try {
  const rawBusinessId = String(body.business_id ?? "").trim();
  const slug = String(body.slug ?? "").trim();
  const dbType = body.db_type;

  if (!isDbType(dbType)) {
    return apiError("db_type 'manual' veya 'integrated' olmalı.", {
      step: "validate",
    });
  }

  if (!rawBusinessId && !slug) {
    return apiError("business_id veya slug zorunlu.", { step: "validate" });
  }

  // Integrated schema uses bigint ids — never pass UUID strings
  const businessId = coerceBusinessId(dbType, rawBusinessId);

  // Pin video_url: expand known filenames; never invent a different stock video
  if (body.video_url !== undefined && body.video_url) {
    const pinned = expandStockFilenameIfKnown(
      body.video_url,
      STOCK_VIDEO_URLS
    );
    body.video_url = pinned;
  }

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
    const whatsappIncoming =
      body.whatsappComplaintPhone !== undefined
        ? body.whatsappComplaintPhone
        : body.whatsapp_complaint_phone !== undefined
          ? body.whatsapp_complaint_phone
          : undefined;
    if (whatsappIncoming !== undefined) {
      settingsPatch.whatsapp_complaint_phone =
        whatsappIncoming?.trim() || null;
    }
    if (body.video_url !== undefined) {
      // Exact URL from client/DB — no silent stock swap
      settingsPatch.video_url = body.video_url?.trim() || null;
    }

    if (dbType === "integrated") {
      // Allowed integrated fields only — NEVER maps / phone / wifi / description / address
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

      // Hard strip forbidden columns if somehow present
      delete settingsPatch.maps_url;
      delete settingsPatch.google_maps_url;
      delete settingsPatch.phone;
      delete settingsPatch.wifi_password;
      delete settingsPatch.about;
      delete settingsPatch.description;
      delete settingsPatch.address;
    } else {
      // Manual SaaS fields
      if (body.phone !== undefined) {
        settingsPatch.phone = body.phone?.trim() || null;
      }
      if (body.wifi_password !== undefined) {
        settingsPatch.wifi_password = body.wifi_password?.trim() || null;
      }
      // Real DB column is `description` — never write `about`
      const descriptionIncoming =
        body.description !== undefined
          ? body.description
          : body.about !== undefined
            ? body.about
            : undefined;
      if (descriptionIncoming !== undefined) {
        settingsPatch.description = descriptionIncoming?.trim() || null;
      }
      delete settingsPatch.about;
      if (body.address !== undefined) {
        settingsPatch.address = body.address?.trim() || null;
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
              return apiError(
                `Ayarlar güncellenemedi: ${retryMaps.error.message}`,
                { step: "restaurant_settings.update" }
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
              return apiError(
                `Ayarlar güncellenemedi: ${retry.error.message}`,
                { step: "restaurant_settings.update" }
              );
            }
            settingsRow = (retry.data?.[0] as Record<string, unknown>) ?? null;
            settingsUpdated = (retry.data?.length ?? 0) > 0;
          } else {
            return apiError(`Ayarlar güncellenemedi: ${error.message}`, {
              step: "restaurant_settings.update",
            });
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
          return apiError(`Ayarlar (slug) güncellenemedi: ${error.message}`, {
            step: "restaurant_settings.update.slug",
          });
        }
        settingsRow = (data?.[0] as Record<string, unknown>) ?? null;
        settingsUpdated = (data?.length ?? 0) > 0;
      }

      // Last resort: upsert by business_id (never send settings.id)
      if (!settingsUpdated && businessId != null) {
        const upsertRow = {
          ...settingsPatch,
          business_id: businessId,
          ...(slug ? { slug } : {}),
        };
        delete (upsertRow as { id?: unknown }).id;

        const upserted = await supabase
          .from("restaurant_settings")
          .upsert(upsertRow, { onConflict: "business_id" })
          .select("*")
          .maybeSingle();

        if (upserted.error) {
          return apiError(
            `Ayarlar upsert başarısız: ${upserted.error.message}`,
            { step: "restaurant_settings.upsert" }
          );
        }
        settingsRow = (upserted.data as Record<string, unknown>) ?? null;
        settingsUpdated = Boolean(upserted.data);
      }
    }

    if (Object.keys(businessesPatch).length > 0) {
      if (businessId != null) {
        // Both engines: businesses PK is `id` — never bulk / wrong column
        const byId = await supabase
          .from("businesses")
          .update(businessesPatch)
          .eq("id", businessId)
          .select("id");

        if (!byId.error && (byId.data?.length ?? 0) > 0) {
          businessesUpdated = true;
        } else if (dbType === "manual") {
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
      return apiError(
        `[${dbType}] Kayıt bulunamadı. business_id="${businessId ?? "—"}", slug="${slug || "—"}".`,
        { step: "restaurant_settings.update", status: 404 }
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
          return apiError("Şifre en az 6 karakter olmalı.", {
            step: "auth.admin.updateUserById",
          });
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
          return apiError(
            getUserError?.message ||
              `Dükkan sahibi auth kullanıcısı bulunamadı (user_id=${userId}).`,
            { step: "auth.admin.getUserById", status: 404 }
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
          return apiError(detail || "Auth kullanıcı güncellenemedi.", {
            step: "auth.admin.updateUserById",
            extra: { user_id: userId },
          });
        }

        if (!updated?.user) {
          return apiError("Auth güncellemesi boş döndü.", {
            step: "auth.admin.updateUserById",
            extra: { user_id: userId },
          });
        }

        authUpdated = true;
      }
    }

    revalidatePath("/");

    return apiSuccess({
      db_type: dbType,
      business_id: businessId,
      settings_updated: settingsUpdated,
      businesses_updated: businessesUpdated,
      auth_updated: authUpdated,
      restaurant: settingsRow,
    });
  } catch (err) {
    return apiError(turkishError(err, "İşletme güncellenemedi."), {
      status: 500,
      step: "unexpected",
    });
  }
}
