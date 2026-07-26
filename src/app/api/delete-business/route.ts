import { revalidatePath } from "next/cache";
import { coerceBusinessId } from "@/lib/business-id";
import {
  apiError,
  apiSuccess,
  isDbType,
  turkishError,
} from "@/lib/api-response";
import { getSupabase } from "@/lib/supabase";
import type { DbType } from "@/types/business";

export const runtime = "nodejs";

type DeleteBody = {
  business_id: string | number;
  slug?: string;
  db_type: DbType;
  user_id?: string | null;
};

/**
 * Isolated single-shop delete.
 * NEVER cascade / NEVER bulk delete without an exact target filter.
 */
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
    return apiError("Geçersiz JSON gövdesi.", { status: 400, step: "parse" });
  }

  try {
    if (!isDbType(body.db_type)) {
      return apiError("db_type 'manual' veya 'integrated' olmalı.", {
        step: "validate",
      });
    }

    const dbType = body.db_type;
    const slug = String(body.slug ?? "").trim();
    const targetId = coerceBusinessId(dbType, body.business_id);
    let userId = body.user_id ? String(body.user_id).trim() : "";

    if (targetId == null && !slug) {
      return apiError("Silme için business_id veya slug zorunlu.", {
        step: "validate",
      });
    }

    // SAFETY LOG — makes accidental wrong-target deletes visible
    console.log("SİLİNECEK TARGET ID/SLUG:", targetId ?? "(yok)", slug || "(yok)", {
      db_type: dbType,
    });

    const supabase = getSupabase(dbType);
    const steps: Record<string, string> = {};

    // Resolve auth user (Manual only) — still scoped to this targetId
    if (dbType === "manual" && !userId && targetId != null) {
      const { data: link } = await supabase
        .from("admin_businesses")
        .select("user_id")
        .eq("business_id", targetId)
        .maybeSingle();

      userId = link?.user_id ? String(link.user_id) : String(targetId);
    }

    // ─── a) restaurant_settings — single row via business_id (+ slug if given)
    {
      if (targetId == null && !slug) {
        return apiError("Hedef kimlik yok; silme iptal.", { step: "guard" });
      }

      let query = supabase
        .from("restaurant_settings")
        .delete({ count: "exact" });

      if (targetId != null && slug) {
        // Double isolation when both known
        query = query.eq("business_id", targetId).eq("slug", slug);
      } else if (targetId != null) {
        query = query.eq("business_id", targetId);
      } else {
        query = query.eq("slug", slug);
      }

      const { error, count } = await query;
      if (error) {
        return apiError(
          `restaurant_settings silinemedi: ${error.message}`,
          { step: "restaurant_settings.delete", extra: { steps } }
        );
      }
      if ((count ?? 0) > 1) {
        console.error("ABORT: restaurant_settings beklenenden fazla satır:", count);
        return apiError(
          "Güvenlik: birden fazla restaurant_settings satırı eşleşti; silme iptal edildi.",
          { step: "restaurant_settings.delete", status: 409, extra: { count, steps } }
        );
      }
      steps.restaurant_settings = (count ?? 0) > 0 ? "deleted" : "not_found";
    }

    // ─── b) admin_businesses (Manual only)
    if (dbType === "manual") {
      if (targetId != null) {
        const { error, count } = await supabase
          .from("admin_businesses")
          .delete({ count: "exact" })
          .eq("business_id", targetId);

        if (error) {
          return apiError(`admin_businesses silinemedi: ${error.message}`, {
            step: "admin_businesses.delete",
            extra: { steps },
          });
        }
        if ((count ?? 0) > 1) {
          return apiError(
            "Güvenlik: birden fazla admin_businesses satırı eşleşti; silme iptal.",
            { step: "admin_businesses.delete", status: 409, extra: { steps } }
          );
        }
        steps.admin_businesses = (count ?? 0) > 0 ? "deleted" : "not_found";
      } else {
        steps.admin_businesses = "skipped_no_id";
      }
    } else {
      steps.admin_businesses = "skipped";
    }

    // ─── c) businesses — ALWAYS filter by id (both engines). No cascade.
    {
      let deleted = false;

      if (targetId != null) {
        console.log("SİLİNECEK TARGET ID/SLUG:", targetId, "(businesses.id)");
        const { error, count } = await supabase
          .from("businesses")
          .delete({ count: "exact" })
          .eq("id", targetId);

        if (error) {
          return apiError(`businesses silinemedi: ${error.message}`, {
            step: "businesses.delete",
            extra: { steps },
          });
        }
        if ((count ?? 0) > 1) {
          return apiError(
            "Güvenlik: birden fazla businesses satırı eşleşti; silme iptal.",
            { step: "businesses.delete", status: 409, extra: { steps } }
          );
        }
        deleted = (count ?? 0) > 0;
      }

      // Slug fallback ONLY when id missing/not found — still single-slug filter
      if (!deleted && slug) {
        console.log("SİLİNECEK TARGET ID/SLUG:", slug, "(businesses.slug)");
        const { error, count } = await supabase
          .from("businesses")
          .delete({ count: "exact" })
          .eq("slug", slug);

        if (error) {
          return apiError(`businesses (slug) silinemedi: ${error.message}`, {
            step: "businesses.delete.slug",
            extra: { steps },
          });
        }
        if ((count ?? 0) > 1) {
          return apiError(
            "Güvenlik: slug birden fazla businesses satırına uydu; silme iptal.",
            { step: "businesses.delete.slug", status: 409, extra: { steps } }
          );
        }
        deleted = (count ?? 0) > 0;
      }

      steps.businesses = deleted ? "deleted" : "not_found";
    }

    // ─── d) Auth user — Manual only, exact userId
    if (dbType === "manual" && userId) {
      console.log("SİLİNECEK TARGET ID/SLUG:", userId, "(auth.users)");
      const { error: authError } =
        await supabase.auth.admin.deleteUser(userId);
      steps.auth_user = authError
        ? `uyarı: ${authError.message}`
        : "deleted";
    } else {
      steps.auth_user = "skipped";
    }

    revalidatePath("/");

    return apiSuccess({
      db_type: dbType,
      business_id: targetId,
      slug: slug || null,
      user_id: userId || null,
      steps,
      isolated: true,
    });
  } catch (err) {
    return apiError(turkishError(err, "İşletme silinemedi."), {
      status: 500,
      step: "unexpected",
    });
  }
}
