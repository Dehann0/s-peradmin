import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getSupabase } from "@/lib/supabase";
import type { ToggleLicensePayload } from "@/types/business";

export const runtime = "nodejs";

function isDbType(value: unknown): value is "manual" | "integrated" {
  return value === "manual" || value === "integrated";
}

/**
 * Kill-switch: updates is_active on the CORRECT engine DB using db_type.
 * Filters by unique slug. Never DROP/ALTER.
 */
export async function POST(request: Request) {
  let body: ToggleLicensePayload;

  try {
    body = (await request.json()) as ToggleLicensePayload;
  } catch {
    return NextResponse.json(
      { success: false, error: "Geçersiz JSON gövdesi." },
      { status: 400 }
    );
  }

  const slug = String(body.slug ?? "").trim();
  const dbType = body.db_type;
  const isActive = Boolean(body.is_active);

  if (!slug) {
    return NextResponse.json(
      { success: false, error: "slug zorunlu." },
      { status: 400 }
    );
  }

  if (!isDbType(dbType)) {
    return NextResponse.json(
      {
        success: false,
        error: "db_type 'manual' veya 'integrated' olmalı.",
      },
      { status: 400 }
    );
  }

  try {
    // Route to the exact engine client from the list item stamp
    const supabase = getSupabase(dbType);

    const { data, error } = await supabase
      .from("restaurant_settings")
      .update({ is_active: isActive })
      .eq("slug", slug)
      .select("id, slug, is_active")
      .maybeSingle();

    if (error) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 400 }
      );
    }

    if (!data) {
      return NextResponse.json(
        {
          success: false,
          error: `${dbType} DB içinde slug="${slug}" bulunamadı.`,
        },
        { status: 404 }
      );
    }

    revalidatePath("/");

    return NextResponse.json({
      success: true,
      is_active: Boolean(data.is_active),
      db_type: dbType,
      slug: data.slug,
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        error:
          err instanceof Error
            ? err.message
            : "Lisans güncellenemedi.",
      },
      { status: 500 }
    );
  }
}
