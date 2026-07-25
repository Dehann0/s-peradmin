import { NextResponse } from "next/server";
import { coerceBusinessId } from "@/lib/business-id";
import { getSupabase } from "@/lib/supabase";

export const runtime = "nodejs";

type Body = {
  business_id: string | number;
};

/**
 * Manual SaaS only — fetch panel login email + recoverable password
 * from auth.users (password stored in user_metadata.panel_password at create).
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

  const businessId = coerceBusinessId("manual", body.business_id);
  if (businessId == null) {
    return NextResponse.json(
      { success: false, error: "Geçerli business_id zorunlu." },
      { status: 400 }
    );
  }

  try {
    const supabase = getSupabase("manual");
    let userId = String(businessId);

    const { data: link } = await supabase
      .from("admin_businesses")
      .select("user_id")
      .eq("business_id", businessId)
      .maybeSingle();

    if (link?.user_id) {
      userId = String(link.user_id);
    }

    const { data, error } = await supabase.auth.admin.getUserById(userId);
    if (error || !data.user) {
      return NextResponse.json(
        {
          success: false,
          error: error?.message || "Auth kullanıcısı bulunamadı.",
        },
        { status: 404 }
      );
    }

    const meta = (data.user.user_metadata ?? {}) as Record<string, unknown>;
    const password =
      (typeof meta.panel_password === "string" && meta.panel_password) ||
      (typeof meta.admin_password === "string" && meta.admin_password) ||
      "";

    return NextResponse.json({
      success: true,
      data: {
        user_id: data.user.id,
        email: data.user.email || String(meta.panel_email ?? ""),
        password,
        has_stored_password: Boolean(password),
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        error:
          err instanceof Error
            ? err.message
            : "Kimlik bilgileri alınamadı.",
      },
      { status: 500 }
    );
  }
}
