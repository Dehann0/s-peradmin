import type { EngineType } from "@/lib/engines";

export type DbType = EngineType;

export type RestaurantSettings = {
  id: string | number;
  business_id: string | number;
  name: string;
  slug: string;
  is_active: boolean;
  db_type: DbType;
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
};

export type CreateBusinessResult = {
  userId: string;
  businessId: string | number;
  menuUrl: string;
};

export type ToggleLicensePayload = {
  slug: string;
  business_id: string | number;
  is_active: boolean;
  db_type: DbType;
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
