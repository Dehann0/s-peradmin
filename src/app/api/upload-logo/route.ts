import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";

export const runtime = "nodejs";

const BUCKET = "restaurant-assets";
const MAX_BYTES = 100 * 1024;

/**
 * Upload compressed logo to INTEGRATED Supabase Storage (restaurant-assets).
 * Returns public URL for restaurant_settings.logo_url
 */
export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const file = form.get("file");
    const slug = String(form.get("slug") || "logo")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "") || "logo";

    if (!(file instanceof File)) {
      return NextResponse.json(
        { success: false, error: "Dosya gerekli." },
        { status: 400 }
      );
    }

    if (!file.type.startsWith("image/")) {
      return NextResponse.json(
        { success: false, error: "Yalnızca resim dosyaları yüklenebilir." },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        {
          success: false,
          error: `Dosya ${MAX_BYTES} byte (100 KB) sınırını aşıyor. Önce sıkıştırın.`,
        },
        { status: 400 }
      );
    }

    const supabase = getSupabase("integrated");
    const ext =
      file.type === "image/png"
        ? "png"
        : file.type === "image/jpeg" || file.type === "image/jpg"
          ? "jpg"
          : file.type === "image/webp"
            ? "webp"
            : "bin";

    const path = `logos/${slug}-${Date.now()}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(path, buffer, {
        contentType: file.type,
        upsert: true,
        cacheControl: "3600",
      });

    if (uploadError) {
      return NextResponse.json(
        {
          success: false,
          error: `Storage yükleme hatası: ${uploadError.message}`,
        },
        { status: 400 }
      );
    }

    const { data: publicData } = supabase.storage
      .from(BUCKET)
      .getPublicUrl(path);

    const publicUrl = publicData?.publicUrl;
    if (!publicUrl) {
      return NextResponse.json(
        { success: false, error: "Public URL alınamadı." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      logo_url: publicUrl,
      path,
      size: file.size,
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        error:
          err instanceof Error ? err.message : "Logo yüklenemedi.",
      },
      { status: 500 }
    );
  }
}
