import type { EngineType } from "@/lib/engines";

export type DbType = EngineType;

export type RestaurantSettings = {
  /** Primary key UUID on restaurant_settings */
  business_id: string;
  name: string;
  slug: string;
  is_active: boolean;
  /** Which engine DB this row came from */
  db_type: DbType;
  target_db: DbType;
  video_url?: string | null;
  primary_color?: string | null;
  secondary_color?: string | null;
  instagram_url?: string | null;
  phone?: string | null;
  wifi_password?: string | null;
  /** DB column: maps_url */
  maps_url?: string | null;
  google_maps_url?: string | null;
  created_at?: string | null;
};

export type CreateBusinessPayload = {
  engine: EngineType;
  name: string;
  slug: string;
  email: string;
  password: string;
  video_url?: string;
  primary_color?: string;
  secondary_color?: string;
  instagram_url?: string;
  phone?: string;
  wifi_password?: string;
  /** Preferred camelCase from form */
  googleMapsUrl?: string;
  google_maps_url?: string;
  maps_url?: string;
};

export type CreateBusinessResult = {
  userId: string;
  businessId: string | number;
  menuUrl: string;
};

export type ToggleLicensePayload = {
  business_id: string;
  slug?: string;
  is_active: boolean;
  /** Preferred field from frontend */
  target_db: DbType;
  /** Legacy alias — still accepted */
  db_type?: DbType;
};

export const STOCK_VIDEOS = [
  { file: "ates.mp4", label: "Ateş & Izgara" },
  { file: "balik-restoran.mp4", label: "Balık Restoranı" },
  { file: "beyti.mp4", label: "Beyti & Kebap" },
  { file: "fastfood-burger.mp4", label: "Fastfood & Burger" },
  { file: "hero (1).mp4", label: "Hero Varsayılan" },
  { file: "kafe-kahve.mp4", label: "Kafe & Kahve 1" },
  { file: "kahvalti.mp4", label: "Kahvaltı 1" },
  { file: "kahvalti2.mp4", label: "Kahvaltı 2" },
  { file: "kahve.mp4", label: "Kahve 2" },
  { file: "makarna.mp4", label: "Makarna & İtalyan" },
  { file: "modern.mp4", label: "Modern Kafe" },
  { file: "pide-pizza.mp4", label: "Pide & Pizza 1" },
  { file: "pide-pizza2.mp4", label: "Pide & Pizza 2" },
  { file: "pide-pizza3.mp4", label: "Pide & Pizza 3" },
  { file: "steakhouse.mp4", label: "Steakhouse & Et" },
  { file: "tatli (1).mp4", label: "Tatlı 1" },
  { file: "tatli-pasta.mp4", label: "Tatlı & Pasta" },
] as const;

export type StockVideoFile = (typeof STOCK_VIDEOS)[number]["file"];

export const STOCK_VIDEO_FILES: StockVideoFile[] = STOCK_VIDEOS.map((v) => v.file);

/** Build public URL for restaurant-assets bucket (Manual SaaS). */
export function buildStockVideoPublicUrl(
  supabaseUrl: string,
  fileName: string
): string {
  const base = supabaseUrl.replace(/\/$/, "");
  const encoded = fileName
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  return `${base}/storage/v1/object/public/restaurant-assets/${encoded}`;
}
