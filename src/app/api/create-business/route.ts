import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { getMenuUrl, type EngineType } from "@/lib/engines";
import { getSupabase } from "@/lib/supabase";
import { STOCK_VIDEOS, type CreateBusinessPayload } from "@/types/business";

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
  if (!body.email?.trim() || !body.email.includes("@")) {
    return "Geçerli bir e-posta girin.";
  }
  if (!body.password || body.password.length < 6) {
    return "Şifre en az 6 karakter olmalı.";
  }
  if (body.engine === "manual" && body.video_url) {
    if (!STOCK_VIDEOS.includes(body.video_url as (typeof STOCK_VIDEOS)[number])) {
      return "Geçersiz stok video seçimi.";
    }
  }
  return null;
}

/**
 * Creates auth user + restaurant_settings + admin_businesses link.
 * SAFE: only INSERT into allowed tables. Never DROP/ALTER.
 * business_id = auth user id (required NOT NULL).
 */
export async function POST(request: Request) {
  let body: Body;

  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json(
      { success: false, error: "Geçersiz JSON gövdesi." },
      { status: 400 }
    );
  }

  const validationError = validate(body);
  if (validationError) {
    return NextResponse.json(
      { success: false, error: validationError },
      { status: 400 }
    );
  }

  const engine = body.engine;
  const name = body.name.trim();
  const slug = body.slug.trim().toLowerCase();
  const email = body.email.trim().toLowerCase();
  const password = body.password;
  const primary_color = (body.primary_color || DEFAULT_PRIMARY).trim();
  const secondary_color = (body.secondary_color || DEFAULT_SECONDARY).trim();
  const instagram_url = body.instagram_url?.trim() || null;
  const phone = body.phone?.trim() || null;
  const wifi_password = body.wifi_password?.trim() || null;
  const video_url =
    engine === "manual" && body.video_url ? body.video_url : null;

  let createdUserId: string | null = null;

  try {
    const supabase = getSupabase(engine);

    // a) Auth user
    const { data: authData, error: authError } =
      await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          restaurant_name: name,
          slug,
          engine,
        },
      });

    if (authError) {
      return NextResponse.json(
        {
          success: false,
          error: authError.message || "Kullanıcı oluşturulamadı.",
        },
        { status: 400 }
      );
    }

    // business_id MUST be set — prefer auth user id, else generate UUID
    const userId = authData.user?.id || randomUUID();
    createdUserId = authData.user?.id ?? null;

    // b) restaurant_settings insert — business_id is NOT NULL
    const settingsPayload: Record<string, unknown> = {
      business_id: userId,
      name,
      slug,
      is_active: true,
      primary_color,
      secondary_color,
      instagram_url,
      phone,
      wifi_password,
    };

    if (video_url) {
      settingsPayload.video_url = video_url;
    }

    const { data: business, error: businessError } = await supabase
      .from("restaurant_settings")
      .insert(settingsPayload)
      .select("*")
      .single();

    if (businessError || !business) {
      if (createdUserId) {
        await supabase.auth.admin.deleteUser(createdUserId);
        createdUserId = null;
      }

      return NextResponse.json(
        {
          success: false,
          error:
            businessError?.message ||
            "restaurant_settings kaydı oluşturulamadı.",
        },
        { status: 400 }
      );
    }

    // c) admin_businesses — pair user_id ↔ business_id (same UUID)
    const { error: linkError } = await supabase.from("admin_businesses").insert({
      user_id: userId,
      business_id: userId,
    });

    if (linkError) {
      await supabase
        .from("restaurant_settings")
        .delete()
        .eq("business_id", userId);
      if (createdUserId) {
        await supabase.auth.admin.deleteUser(createdUserId);
        createdUserId = null;
      }

      return NextResponse.json(
        {
          success: false,
          error:
            linkError.message ||
            "admin_businesses eşleştirmesi oluşturulamadı.",
        },
        { status: 400 }
      );
    }

    const menuUrl = getMenuUrl(engine, slug);

    return NextResponse.json({
      success: true,
      data: {
        userId,
        businessId: userId,
        menuUrl,
        restaurant: business,
      },
    });
  } catch (err) {
    if (createdUserId) {
      try {
        const supabase = getSupabase(engine);
        await supabase.auth.admin.deleteUser(createdUserId);
      } catch {
        // ignore cleanup failure
      }
    }

    return NextResponse.json(
      {
        success: false,
        error:
          err instanceof Error
            ? err.message
            : "İşletme oluşturulurken beklenmeyen hata.",
      },
      { status: 500 }
    );
  }
}
