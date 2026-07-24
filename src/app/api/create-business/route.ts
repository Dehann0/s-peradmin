import { NextResponse } from "next/server";
import { getMenuUrl, type EngineType } from "@/lib/engines";
import { getSupabase } from "@/lib/supabase";
import { STOCK_VIDEOS, type CreateBusinessPayload } from "@/types/business";

export const runtime = "nodejs";

type Body = CreateBusinessPayload;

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

    if (authError || !authData.user) {
      return NextResponse.json(
        {
          success: false,
          error: authError?.message || "Kullanıcı oluşturulamadı.",
        },
        { status: 400 }
      );
    }

    createdUserId = authData.user.id;

    // b) restaurant_settings insert (safe INSERT only)
    const settingsPayload: Record<string, unknown> = {
      name,
      slug,
      is_active: true,
    };

    if (engine === "manual" && body.video_url) {
      settingsPayload.video_url = body.video_url;
    }

    const { data: business, error: businessError } = await supabase
      .from("restaurant_settings")
      .insert(settingsPayload)
      .select("*")
      .single();

    if (businessError || !business) {
      // Rollback auth user if settings insert fails
      await supabase.auth.admin.deleteUser(createdUserId);
      createdUserId = null;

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

    const businessId = String(
      (business as { business_id?: string; id?: string | number }).business_id ??
        (business as { id?: string | number }).id ??
        ""
    );

    if (!businessId) {
      await supabase.auth.admin.deleteUser(createdUserId);
      createdUserId = null;
      return NextResponse.json(
        {
          success: false,
          error: "restaurant_settings kaydında business_id dönmedi.",
        },
        { status: 400 }
      );
    }

    // c) admin_businesses link
    const { error: linkError } = await supabase.from("admin_businesses").insert({
      user_id: createdUserId,
      business_id: businessId,
    });

    if (linkError) {
      // Best-effort cleanup — never DROP tables
      await supabase
        .from("restaurant_settings")
        .delete()
        .eq("business_id", businessId);
      await supabase.auth.admin.deleteUser(createdUserId);
      createdUserId = null;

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
        userId: createdUserId,
        businessId,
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
