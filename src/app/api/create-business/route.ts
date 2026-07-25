import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { getMenuUrl, type EngineType } from "@/lib/engines";
import {
  defaultLicenseRange,
  licenseFieldsForDb,
} from "@/lib/license";
import { getSupabase } from "@/lib/supabase";
import {
  DB_DEGERLENDIRME_URL,
  STOCK_VIDEO_URLS,
  type CreateBusinessPayload,
} from "@/types/business";
import type { SupabaseClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

type Body = CreateBusinessPayload;

const DEFAULT_PRIMARY = "#4c7a70";
const DEFAULT_SECONDARY = "#4A5D4E";

function isEngine(value: unknown): value is EngineType {
  return value === "manual" || value === "integrated";
}

function validate(body: Body): string | null {
  if (!isEngine(body.engine)) {
    return "Geçersiz işletme türü. manual veya integrated olmalı.";
  }
  if (!body.name?.trim()) return "Dükkan adı zorunlu.";
  if (!body.slug?.trim()) return "Slug zorunlu.";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(body.slug.trim())) {
    return "Slug yalnızca küçük harf, rakam ve tire içerebilir.";
  }
  // Auth credentials only required for Manual SaaS
  if (body.engine === "manual") {
    if (!body.email?.trim() || !body.email.includes("@")) {
      return "Geçerli bir e-posta girin.";
    }
    if (!body.password || body.password.length < 6) {
      return "Şifre en az 6 karakter olmalı.";
    }
  }
  if (body.video_url && !STOCK_VIDEO_URLS.includes(body.video_url)) {
    return "Geçersiz stok video seçimi.";
  }
  return null;
}

function stepError(
  step: string,
  error: string,
  extra?: Record<string, unknown>
) {
  return NextResponse.json(
    {
      success: false,
      step,
      error,
      ...extra,
    },
    { status: 400 }
  );
}

async function rollback(
  supabase: SupabaseClient,
  opts: {
    userId: string | null;
    businessId: string | number | null;
    settingsInserted: boolean;
    businessesInserted: boolean;
    adminLinked: boolean;
    slug?: string;
  }
) {
  const {
    userId,
    businessId,
    settingsInserted,
    businessesInserted,
    adminLinked,
    slug,
  } = opts;

  try {
    if (adminLinked && businessId != null) {
      await supabase
        .from("admin_businesses")
        .delete()
        .eq("business_id", businessId);
    }
    if (settingsInserted && businessId != null) {
      await supabase
        .from("restaurant_settings")
        .delete()
        .eq("business_id", businessId);
    } else if (settingsInserted && slug) {
      await supabase.from("restaurant_settings").delete().eq("slug", slug);
    }
    if (businessesInserted && businessId != null) {
      await supabase.from("businesses").delete().eq("id", businessId);
    } else if (businessesInserted && slug) {
      await supabase.from("businesses").delete().eq("slug", slug);
    }
    if (userId) {
      await supabase.auth.admin.deleteUser(userId);
    }
  } catch {
    // best-effort cleanup
  }
}

/**
 * Create flow (FK-safe order):
 * 1) auth.users
 * 2) businesses
 * 3) restaurant_settings
 * 4) admin_businesses
 */
export async function POST(request: Request) {
  let body: Body;

  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json(
      { success: false, step: "parse", error: "Geçersiz JSON gövdesi." },
      { status: 400 }
    );
  }

  const validationError = validate(body);
  if (validationError) {
    return stepError("validate", validationError);
  }

  const engine = body.engine;
  const name = body.name.trim();
  const slug = body.slug.trim().toLowerCase();
  const email = body.email?.trim().toLowerCase() || "";
  const password = body.password || "";
  const primary_color = (body.primary_color || DEFAULT_PRIMARY).trim();
  const secondary_color = (body.secondary_color || DEFAULT_SECONDARY).trim();
  const instagram_url =
    (body.instagramUrl || body.instagram_url || "").trim() || null;
  const logo_url = (body.logoUrl || body.logo_url || "").trim() || null;
  const yoltarifi_url =
    (body.yolTarifiUrl || body.yoltarifi_url || "").trim() || null;
  const degerlendirme_url =
    (body.degerlendirmeUrl || body.degerlendirme_url || "").trim() || null;
  // Same stock URL for manual + integrated — save as-is
  const video_url = body.video_url?.trim() || null;
  const defaults = defaultLicenseRange();
  const licenseStart = body.license_start?.trim() || defaults.start;
  const licenseEnd = body.license_end?.trim() || defaults.end;
  const licensePatch = licenseFieldsForDb(engine, licenseStart, licenseEnd);

  let userId: string | null = null;
  /** Manual: UUID string · Integrated: auto-increment bigint */
  let businessId: string | number | null = null;
  let businessesInserted = false;
  let settingsInserted = false;
  let adminLinked = false;

  try {
    const supabase = getSupabase(engine);

    // ─── STEP 1: Auth user (Manual only) ─────────────────────────
    if (engine === "manual") {
      const { data: authData, error: authError } =
        await supabase.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: {
            restaurant_name: name,
            slug,
            engine,
            // Recoverable panel login (shown in edit dialog)
            panel_email: email,
            panel_password: password,
          },
        });

      if (authError) {
        return stepError(
          "auth.createUser",
          authError.message || "Kullanıcı oluşturulamadı."
        );
      }

      userId = authData.user?.id || null;
      businessId = userId || randomUUID();
      if (!userId) userId = String(businessId);
    } else {
      // Integrated: no auth, no UUID — DB will assign bigint id
      userId = null;
      businessId = null;
    }

    // ─── STEP 2: businesses (FK parent) ──────────────────────────
    let businessRow: Record<string, unknown> | null = null;

    if (engine === "integrated") {
      // NEVER send UUID — let PostgreSQL auto-increment bigint id
      const { data, error } = await supabase
        .from("businesses")
        .insert({ name, slug })
        .select("*")
        .maybeSingle();

      if (error || !data) {
        await rollback(supabase, {
          userId,
          businessId,
          settingsInserted,
          businessesInserted,
          adminLinked,
          slug,
        });
        return stepError(
          "businesses.insert",
          error?.message ||
            "Entegrasyonlu businesses kaydı oluşturulamadı (bigint id).",
          { engine }
        );
      }

      businessRow = data as Record<string, unknown>;
      const numericId = businessRow.id ?? businessRow.business_id;
      if (numericId === null || numericId === undefined) {
        await rollback(supabase, {
          userId,
          businessId: null,
          settingsInserted,
          businessesInserted: true,
          adminLinked,
          slug,
        });
        return stepError(
          "businesses.insert",
          "businesses insert döndü ama sayısal id yok.",
          { row: businessRow }
        );
      }
      businessId = Number(numericId);
      if (!Number.isFinite(businessId)) {
        await rollback(supabase, {
          userId,
          businessId: null,
          settingsInserted,
          businessesInserted: true,
          adminLinked,
          slug,
        });
        return stepError(
          "businesses.insert",
          `Geçersiz bigint id: ${String(numericId)}`
        );
      }
    } else {
      // Manual: UUID as businesses.id
      const { data, error } = await supabase
        .from("businesses")
        .insert({
          id: businessId,
          name,
          slug,
        })
        .select("*")
        .maybeSingle();

      if (error) {
        const alt = await supabase
          .from("businesses")
          .insert({
            business_id: businessId,
            name,
            slug,
          })
          .select("*")
          .maybeSingle();

        if (alt.error) {
          await rollback(supabase, {
            userId,
            businessId,
            settingsInserted,
            businessesInserted,
            adminLinked,
          });
          return stepError(
            "businesses.insert",
            `businesses tablosuna kayıt atılamadı: ${error.message} | fallback: ${alt.error.message}`,
            { businessId, attempted: ["id", "business_id"] }
          );
        }

        businessRow = (alt.data as Record<string, unknown>) ?? null;
      } else {
        businessRow = (data as Record<string, unknown>) ?? null;
      }
    }

    businessesInserted = true;

    // ─── STEP 3: restaurant_settings ─────────────────────────────
    // Integrated: NEVER send maps_url, phone, wifi_password, about, address
    // Integrated: never send maps_url / phone / wifi / about / address
    const settingsPayload: Record<string, unknown> =
      engine === "integrated"
        ? {
            business_id: businessId,
            slug,
            restaurant_name: name,
            is_active: true,
            primary_color,
            secondary_color,
            video_url,
            logo_url,
            instagram_url,
            yoltarifi_url,
            [DB_DEGERLENDIRME_URL]: degerlendirme_url,
            ...licensePatch,
          }
        : {
            business_id: businessId,
            slug,
            name,
            restaurant_name: name,
            is_active: true,
            primary_color,
            secondary_color,
            video_url,
            instagram_url,
            phone: body.phone?.trim() || null,
            wifi_password: body.wifi_password?.trim() || null,
            maps_url:
              (
                body.googleMapsUrl ||
                body.google_maps_url ||
                body.maps_url ||
                ""
              ).trim() || null,
            ...licensePatch,
          };

    let settingsRow: Record<string, unknown> | null = null;

    {
      const { data, error } = await supabase
        .from("restaurant_settings")
        .insert(settingsPayload)
        .select("*")
        .maybeSingle();

      if (error) {
        if (
          /maps_url/i.test(error.message) &&
          engine === "manual" &&
          settingsPayload.maps_url
        ) {
          const mapsValue = settingsPayload.maps_url;
          delete settingsPayload.maps_url;
          settingsPayload.google_maps_url = mapsValue;
          const retryMaps = await supabase
            .from("restaurant_settings")
            .insert(settingsPayload)
            .select("*")
            .maybeSingle();

          if (!retryMaps.error) {
            settingsRow = (retryMaps.data as Record<string, unknown>) ?? null;
          } else {
            await rollback(supabase, {
              userId,
              businessId,
              settingsInserted,
              businessesInserted,
              adminLinked,
            });
            return stepError(
              "restaurant_settings.insert",
              retryMaps.error.message,
              { businessId }
            );
          }
        } else if (/restaurant_name/i.test(error.message)) {
          delete settingsPayload.restaurant_name;
          if (!settingsPayload.name) settingsPayload.name = name;
          const retry = await supabase
            .from("restaurant_settings")
            .insert(settingsPayload)
            .select("*")
            .maybeSingle();

          if (retry.error) {
            await rollback(supabase, {
              userId,
              businessId,
              settingsInserted,
              businessesInserted,
              adminLinked,
            });
            return stepError(
              "restaurant_settings.insert",
              retry.error.message,
              { businessId }
            );
          }
          settingsRow = (retry.data as Record<string, unknown>) ?? null;
        } else if (/column .*name/i.test(error.message)) {
          delete settingsPayload.name;
          const retry = await supabase
            .from("restaurant_settings")
            .insert(settingsPayload)
            .select("*")
            .maybeSingle();

          if (retry.error) {
            await rollback(supabase, {
              userId,
              businessId,
              settingsInserted,
              businessesInserted,
              adminLinked,
            });
            return stepError(
              "restaurant_settings.insert",
              retry.error.message,
              { businessId }
            );
          }
          settingsRow = (retry.data as Record<string, unknown>) ?? null;
        } else {
          await rollback(supabase, {
            userId,
            businessId,
            settingsInserted,
            businessesInserted,
            adminLinked,
          });
          return stepError("restaurant_settings.insert", error.message, {
            businessId,
          });
        }
      } else {
        settingsRow = (data as Record<string, unknown>) ?? null;
      }
    }

    settingsInserted = true;

    // ─── STEP 4: admin_businesses (Manual auth link only) ────────
    if (engine === "manual" && userId && businessId) {
      const { error } = await supabase.from("admin_businesses").insert({
        user_id: userId,
        business_id: businessId,
      });

      if (error) {
        await rollback(supabase, {
          userId,
          businessId,
          settingsInserted,
          businessesInserted,
          adminLinked,
        });
        return stepError("admin_businesses.insert", error.message, {
          userId,
          businessId,
        });
      }
      adminLinked = true;
    }

    return NextResponse.json({
      success: true,
      data: {
        userId,
        businessId,
        menuUrl: getMenuUrl(engine, slug),
        business: businessRow,
        restaurant: settingsRow,
      },
    });
  } catch (err) {
    try {
      const supabase = getSupabase(engine);
      await rollback(supabase, {
        userId,
        businessId,
        settingsInserted,
        businessesInserted,
        adminLinked,
      });
    } catch {
      // ignore
    }

    return NextResponse.json(
      {
        success: false,
        step: "unexpected",
        error:
          err instanceof Error
            ? err.message
            : "İşletme oluşturulurken beklenmeyen hata.",
        businessId,
        userId,
      },
      { status: 500 }
    );
  }
}
