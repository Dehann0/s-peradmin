import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { EngineType } from "@/lib/engines";

export type { EngineType } from "@/lib/engines";
export {
  ENGINE_LABELS,
  MENU_BASE_URLS,
  getMenuUrl,
} from "@/lib/engines";

const clients: Partial<Record<EngineType, SupabaseClient>> = {};

function readEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value || undefined;
}

function getEngineCredentials(engine: EngineType): {
  url?: string;
  serviceRole?: string;
} {
  if (engine === "manual") {
    return {
      url: readEnv("MANUAL_SUPABASE_URL"),
      serviceRole: readEnv("MANUAL_SUPABASE_SERVICE_ROLE"),
    };
  }

  return {
    url: readEnv("INTEGRATED_SUPABASE_URL"),
    serviceRole: readEnv("INTEGRATED_SUPABASE_SERVICE_ROLE"),
  };
}

/** Safe dual-engine admin client. Never throws on missing env at import time. */
export function getSupabase(engine: EngineType): SupabaseClient {
  if (clients[engine]) return clients[engine]!;

  const { url, serviceRole } = getEngineCredentials(engine);

  if (!url || !serviceRole) {
    const prefix = engine === "manual" ? "MANUAL" : "INTEGRATED";
    throw new Error(
      `${prefix}_SUPABASE_URL ve ${prefix}_SUPABASE_SERVICE_ROLE .env.local içinde tanımlı olmalı.`
    );
  }

  try {
    const client = createClient(url, serviceRole, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
    clients[engine] = client;
    return client;
  } catch (err) {
    throw new Error(
      `${engine} Supabase istemcisi başlatılamadı: ${
        err instanceof Error ? err.message : "bilinmeyen hata"
      }`
    );
  }
}

export function getEngineStatus(engine: EngineType): {
  configured: boolean;
  missing: string[];
} {
  const { url, serviceRole } = getEngineCredentials(engine);
  const prefix = engine === "manual" ? "MANUAL" : "INTEGRATED";
  const missing: string[] = [];
  if (!url) missing.push(`${prefix}_SUPABASE_URL`);
  if (!serviceRole) missing.push(`${prefix}_SUPABASE_SERVICE_ROLE`);
  return { configured: missing.length === 0, missing };
}
