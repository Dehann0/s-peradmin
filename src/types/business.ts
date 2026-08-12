import type { EngineType } from "@/lib/engines";

export type DbType = EngineType;

export type RestaurantSettings = {
  /** Manual: UUID string · Integrated: bigint number (as string/number) */
  business_id: string | number;
  name: string;
  slug: string;
  is_active: boolean;
  db_type: DbType;
  target_db: DbType;
  video_url?: string | null;
  primary_color?: string | null;
  secondary_color?: string | null;
  instagram_url?: string | null;
  whatsapp_complaint_phone?: string | null;
  phone?: string | null;
  wifi_password?: string | null;
  maps_url?: string | null;
  google_maps_url?: string | null;
  logo_url?: string | null;
  yoltarifi_url?: string | null;
  /** DB column is değerlendirme_url (Turkish ğ) */
  degerlendirme_url?: string | null;
  /** Manual SaaS: restaurant_settings.description (Hakkında) */
  description?: string | null;
  address?: string | null;
  /** Integrated start (timestamptz) · also general created marker */
  created_at?: string | null;
  /** Manual start (timestamptz) */
  updated_at?: string | null;
  /**
   * Integrated: timestamptz · Manual: date
   * Display countdown uses this field for both engines.
   */
  license_end_date?: string | null;
  /** Normalized start used by UI forms */
  license_start?: string | null;
};

/** Form ↔ API transport (ASCII-safe camelCase). */
export type CreateBusinessPayload = {
  engine: EngineType;
  name: string;
  slug: string;
  email?: string;
  password?: string;
  video_url?: string;
  primary_color?: string;
  secondary_color?: string;
  instagramUrl?: string;
  instagram_url?: string;
  whatsappComplaintPhone?: string;
  whatsapp_complaint_phone?: string;
  phone?: string;
  wifi_password?: string;
  googleMapsUrl?: string;
  google_maps_url?: string;
  maps_url?: string;
  /** Manual: maps to restaurant_settings.description */
  description?: string;
  logoUrl?: string;
  logo_url?: string;
  yolTarifiUrl?: string;
  yoltarifi_url?: string;
  degerlendirmeUrl?: string;
  degerlendirme_url?: string;
  /** YYYY-MM-DD — maps to created_at (integrated) / updated_at (manual) */
  license_start?: string;
  /** YYYY-MM-DD — maps to license_end_date */
  license_end?: string;
};

export type CreateBusinessResult = {
  userId: string;
  businessId: string | number;
  menuUrl: string;
};

export type ToggleLicensePayload = {
  business_id: string | number;
  slug?: string;
  is_active: boolean;
  target_db: DbType;
  db_type?: DbType;
};

/** Shared stock videos for Manual + Integrated (exact public URLs). */
export const STOCK_VIDEOS = [
  {
    label: "Ateş & Izgara",
    url: "https://ivyorrsmcwkvgngqoowv.supabase.co/storage/v1/object/public/restaurant-assets/ates.mp4",
  },
  {
    label: "Balık Restoranı",
    url: "https://ivyorrsmcwkvgngqoowv.supabase.co/storage/v1/object/public/restaurant-assets/balik-restoran.mp4",
  },
  {
    label: "Beyti & Kebap",
    url: "https://ivyorrsmcwkvgngqoowv.supabase.co/storage/v1/object/public/restaurant-assets/beyti.mp4",
  },
  {
    label: "Fastfood & Burger",
    url: "https://ivyorrsmcwkvgngqoowv.supabase.co/storage/v1/object/public/restaurant-assets/fastfood-burger.mp4",
  },
  {
    label: "Hero Varsayılan",
    url: "https://ivyorrsmcwkvgngqoowv.supabase.co/storage/v1/object/public/restaurant-assets/hero%20(1).mp4",
  },
  {
    label: "Kafe & Kahve 1",
    url: "https://ivyorrsmcwkvgngqoowv.supabase.co/storage/v1/object/public/restaurant-assets/kafe-kahve.mp4",
  },
  {
    label: "Kahvaltı 1",
    url: "https://ivyorrsmcwkvgngqoowv.supabase.co/storage/v1/object/public/restaurant-assets/kahvalti.mp4",
  },
  {
    label: "Kahvaltı 2",
    url: "https://ivyorrsmcwkvgngqoowv.supabase.co/storage/v1/object/public/restaurant-assets/kahvalti2.mp4",
  },
  {
    label: "Kahve 2",
    url: "https://ivyorrsmcwkvgngqoowv.supabase.co/storage/v1/object/public/restaurant-assets/kahve.mp4",
  },
  {
    label: "Makarna & İtalyan",
    url: "https://ivyorrsmcwkvgngqoowv.supabase.co/storage/v1/object/public/restaurant-assets/makarna.mp4",
  },
  {
    label: "Modern Kafe",
    url: "https://ivyorrsmcwkvgngqoowv.supabase.co/storage/v1/object/public/restaurant-assets/modern.mp4",
  },
  {
    label: "Pide & Pizza 1",
    url: "https://ivyorrsmcwkvgngqoowv.supabase.co/storage/v1/object/public/restaurant-assets/pide-pizza.mp4",
  },
  {
    label: "Pide & Pizza 2",
    url: "https://ivyorrsmcwkvgngqoowv.supabase.co/storage/v1/object/public/restaurant-assets/pide-pizza2.mp4",
  },
  {
    label: "Pide & Pizza 3",
    url: "https://ivyorrsmcwkvgngqoowv.supabase.co/storage/v1/object/public/restaurant-assets/pide-pizza3.mp4",
  },
  {
    label: "Steakhouse & Et",
    url: "https://ivyorrsmcwkvgngqoowv.supabase.co/storage/v1/object/public/restaurant-assets/steakhouse.mp4",
  },
  {
    label: "Tatlı 1",
    url: "https://ivyorrsmcwkvgngqoowv.supabase.co/storage/v1/object/public/restaurant-assets/tatli%20(1).mp4",
  },
  {
    label: "Tatlı & Pasta",
    url: "https://ivyorrsmcwkvgngqoowv.supabase.co/storage/v1/object/public/restaurant-assets/tatli-pasta.mp4",
  },
] as const;

export type StockVideoUrl = (typeof STOCK_VIDEOS)[number]["url"];

export const STOCK_VIDEO_URLS: string[] = STOCK_VIDEOS.map((v) => v.url);

/**
 * Resolve DB video_url for the edit form / save path.
 * NEVER silently swap to a different stock video (hero/kafe/etc).
 * - exact full URL → keep
 * - filename only → map to matching stock full URL if known
 * - unknown custom URL → keep as-is (no wrong fallback)
 * - empty → only then use first stock as create default
 */
export function matchStockVideoUrl(videoUrl: string | null | undefined): string {
  const raw = (videoUrl ?? "").trim();
  if (!raw) return STOCK_VIDEOS[0].url;

  const exact = STOCK_VIDEOS.find((v) => v.url === raw);
  if (exact) return exact.url;

  try {
    const file = raw.includes("/")
      ? decodeURIComponent(raw.split("/").pop() || "")
      : decodeURIComponent(raw);

    if (file) {
      const byName = STOCK_VIDEOS.find((v) => {
        const stockFile = decodeURIComponent(v.url.split("/").pop() || "");
        return (
          stockFile === file ||
          stockFile.toLowerCase() === file.toLowerCase()
        );
      });
      if (byName) return byName.url;
    }
  } catch {
    // keep original
  }

  // Critical: do NOT fall back to another stock video
  return raw;
}

/** True when URL is one of the known stock list (exact). */
export function isKnownStockVideoUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  return STOCK_VIDEO_URLS.includes(url);
}

/** Exact DB column name with Turkish ğ */
export const DB_DEGERLENDIRME_URL = "değerlendirme_url";
