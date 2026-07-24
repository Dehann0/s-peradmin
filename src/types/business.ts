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
  "doner.mp4",
  "kahvalti.mp4",
  "pide-pizza.mp4",
  "steakhouse.mp4",
  "tatli-pasta.mp4",
  "kafe-kahve.mp4",
  "balik-restoran.mp4",
] as const;

export type StockVideo = (typeof STOCK_VIDEOS)[number];
