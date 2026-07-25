import type { EngineType as DbType } from "@/lib/engines";

/**
 * Manual SaaS → UUID string
 * Integrated ERP12 → bigint number (never pass UUID)
 */
export function coerceBusinessId(
  dbType: DbType,
  raw: string | number | null | undefined
): string | number | null {
  if (raw === null || raw === undefined || raw === "") return null;
  const s = String(raw).trim();
  if (!s) return null;

  if (dbType === "integrated") {
    if (/^\d+$/.test(s)) return Number(s);
    return null;
  }

  return s;
}
