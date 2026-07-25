import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { coerceBusinessId } from "@/lib/business-id";
import { getSupabase } from "@/lib/supabase";
import type { DbType } from "@/types/business";

export const runtime = "nodejs";

type DeleteBody = {
  business_id: string | number;
  slug?: string;
  db_type: DbType;
  user_id?: string | null;
};

function isDbType(value: unknown): value is DbType {
  return value === "manual" || value === "integrated";
}

export async function POST(request: Request) {
  return handleDelete(request);
}

export async function DELETE(request: Request) {
  return handleDelete(request);
}

async function handleDelete(request: Request) {
  let body: DeleteBody;

  try {
    body = (await request.json()) as DeleteBody;
  } catch {
    return NextResponse.json(
      { success: false, error: "Geçersiz JSON gövdesi." },
      { status: 400 }
    );
  }

  const slug = String(body.slug ?? "").trim();
  const dbType = body.db_type;
  let userId = body.user_id ? String(body.user_id).trim() : "";
  const businessId = coerceBusinessId(dbType, body.business_id);

  if (!isDbType(dbType)) {
    return NextResponse.json(
      { success: false, error: "db_type 'manual' veya 'integrated' olmalı." },
      { status: 400 }
    );
  }

  if (businessId == null && !slug) {
    return NextResponse.json(
      { success: false, error: "business_id veya slug zorunlu." },
      { status: 400 }
    );
  }

  const steps: Record<string, string | boolean> = {};

  try {
    const supabase = getSupabase(dbType);

    // Resolve user_id from admin_businesses if not provided (Manual only)
    if (dbType === "manual" && !userId && businessId != null) {
      const { data: link } = await supabase
        .from("admin_businesses")
        .select("user_id")
        .eq("business_id", businessId)
        .maybeSingle();

      if (link?.user_id) {
        userId = String(link.user_id);
      } else {
        userId = String(businessId);
      }
    }

    // a) restaurant_settings
    {
      let deleted = false;
      if (businessId != null) {
        const { error, count } = await supabase
          .from("restaurant_settings")
          .delete({ count: "exact" })
          .eq("business_id", businessId);
        if (error) {
          return NextResponse.json(
            {
              success: false,
              step: "restaurant_settings.delete",
              error: error.message,
            },
            { status: 400 }
          );
        }
        deleted = (count ?? 0) > 0;
      }
      if (!deleted && slug) {
        const { error, count } = await supabase
          .from("restaurant_settings")
          .delete({ count: "exact" })
          .eq("slug", slug);
        if (error) {
          return NextResponse.json(
            {
              success: false,
              step: "restaurant_settings.delete.slug",
              error: error.message,
            },
            { status: 400 }
          );
        }
        deleted = (count ?? 0) > 0;
      }
      steps.restaurant_settings = deleted ? "deleted" : "not_found";
    }

    // b) admin_businesses (Manual only — Integrated has no auth link)
    if (dbType === "manual") {
      let deleted = false;
      if (businessId != null) {
        const { error, count } = await supabase
          .from("admin_businesses")
          .delete({ count: "exact" })
          .eq("business_id", businessId);
        if (error) {
          return NextResponse.json(
            {
              success: false,
              step: "admin_businesses.delete",
              error: error.message,
              steps,
            },
            { status: 400 }
          );
        }
        deleted = (count ?? 0) > 0;
      }
      steps.admin_businesses = deleted ? "deleted" : "not_found";
    } else {
      steps.admin_businesses = "skipped";
    }

    // c) businesses (FK parent — last among tables)
    // Integrated: PK is only `id` (bigint) — NEVER filter by business_id
    // Manual: try `id`, then optional `business_id` column fallback
    {
      let deleted = false;
      if (businessId != null) {
        const byId = await supabase
          .from("businesses")
          .delete({ count: "exact" })
          .eq("id", businessId);

        if (byId.error) {
          return NextResponse.json(
            {
              success: false,
              step: "businesses.delete",
              error: byId.error.message,
              steps,
            },
            { status: 400 }
          );
        }

        deleted = (byId.count ?? 0) > 0;

        if (!deleted && dbType === "manual") {
          const byBiz = await supabase
            .from("businesses")
            .delete({ count: "exact" })
            .eq("business_id", businessId);
          if (byBiz.error) {
            return NextResponse.json(
              {
                success: false,
                step: "businesses.delete",
                error: byBiz.error.message,
                steps,
              },
              { status: 400 }
            );
          }
          deleted = (byBiz.count ?? 0) > 0;
        }
      }
      if (!deleted && slug) {
        const bySlug = await supabase
          .from("businesses")
          .delete({ count: "exact" })
          .eq("slug", slug);
        if (bySlug.error) {
          return NextResponse.json(
            {
              success: false,
              step: "businesses.delete.slug",
              error: bySlug.error.message,
              steps,
            },
            { status: 400 }
          );
        }
        deleted = (bySlug.count ?? 0) > 0;
      }
      steps.businesses = deleted ? "deleted" : "not_found";
    }

    // d) Auth user — Manual SaaS only
    if (dbType === "manual" && userId) {
      const { error: authError } =
        await supabase.auth.admin.deleteUser(userId);
      if (authError) {
        steps.auth_user = `failed: ${authError.message}`;
        // Don't fail the whole delete if tables are cleaned — report warning
      } else {
        steps.auth_user = "deleted";
      }
    } else {
      steps.auth_user = "skipped";
    }

    revalidatePath("/");

    return NextResponse.json({
      success: true,
      db_type: dbType,
      business_id: businessId,
      slug,
      user_id: userId || null,
      steps,
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        step: "unexpected",
        error:
          err instanceof Error ? err.message : "İşletme silinemedi.",
        steps,
      },
      { status: 500 }
    );
  }
}
