import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { coerceBusinessId } from "@/lib/business-id";
import { getSupabase } from "@/lib/supabase";
import type { DbType, ToggleLicensePayload } from "@/types/business";

export const runtime = "nodejs";

function isDbType(value: unknown): value is DbType {
  return value === "manual" || value === "integrated";
}

/**
 * Kill-switch: update is_active by business_id on the correct engine DB.
 * Manual: UUID · Integrated: bigint. Fallback: slug.
 */
export async function POST(request: Request) {
  let body: ToggleLicensePayload & Record<string, unknown>;

  try {
    body = (await request.json()) as ToggleLicensePayload &
      Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { success: false, error: "Geçersiz JSON gövdesi." },
      { status: 400 }
    );
  }

  const slug = String(body.slug ?? "").trim();
  const isActive = Boolean(body.is_active);
  const targetDbRaw = body.target_db ?? body.db_type;

  if (!isDbType(targetDbRaw)) {
    return NextResponse.json(
      {
        success: false,
        error: "target_db 'manual' veya 'integrated' olmalı.",
      },
      { status: 400 }
    );
  }

  const target_db = targetDbRaw;
  const businessId = coerceBusinessId(target_db, body.business_id);

  if (businessId == null && !slug) {
    return NextResponse.json(
      {
        success: false,
        error: "business_id veya slug zorunlu.",
      },
      { status: 400 }
    );
  }

  try {
    const client = getSupabase(target_db);

    // 1) Primary: business_id (UUID for manual, bigint for integrated)
    if (businessId != null) {
      const byId = await client
        .from("restaurant_settings")
        .update({ is_active: isActive })
        .eq("business_id", businessId)
        .select("business_id, slug, is_active");

      if (byId.error) {
        return NextResponse.json(
          {
            success: false,
            error: `[${target_db}] business_id="${businessId}" güncelleme hatası: ${byId.error.message}`,
          },
          { status: 400 }
        );
      }

      if (byId.data && byId.data.length > 1) {
        return NextResponse.json(
          {
            success: false,
            error: `[${target_db}] Güvenlik: birden fazla kayıt eşleşti; kill-switch iptal.`,
          },
          { status: 409 }
        );
      }

      if (byId.data && byId.data.length === 1) {
        const row = byId.data[0];
        revalidatePath("/");
        return NextResponse.json({
          success: true,
          is_active: Boolean(row.is_active),
          target_db,
          business_id: row.business_id,
          slug: row.slug,
          matched_by: "business_id",
        });
      }
    }

    // 2) Fallback: exact slug only
    if (slug) {
      const bySlug = await client
        .from("restaurant_settings")
        .update({ is_active: isActive })
        .eq("slug", slug)
        .select("business_id, slug, is_active");

      if (bySlug.error) {
        return NextResponse.json(
          {
            success: false,
            error: `[${target_db}] slug="${slug}" hatası: ${bySlug.error.message}`,
          },
          { status: 400 }
        );
      }

      if (bySlug.data && bySlug.data.length > 1) {
        return NextResponse.json(
          {
            success: false,
            error: `[${target_db}] Güvenlik: slug birden fazla kayda uydu; iptal.`,
          },
          { status: 409 }
        );
      }

      if (bySlug.data && bySlug.data.length === 1) {
        const row = bySlug.data[0];
        revalidatePath("/");
        return NextResponse.json({
          success: true,
          is_active: Boolean(row.is_active),
          target_db,
          business_id: row.business_id,
          slug: row.slug,
          matched_by: "slug",
        });
      }
    }

    return NextResponse.json(
      {
        success: false,
        error: `[${target_db}] Kayıt bulunamadı. Denenen business_id="${businessId || "—"}", slug="${slug || "—"}".`,
      },
      { status: 404 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        error: `[${target_db}] ${
          err instanceof Error ? err.message : "Lisans güncellenemedi."
        } (business_id="${businessId || "—"}")`,
      },
      { status: 500 }
    );
  }
}
