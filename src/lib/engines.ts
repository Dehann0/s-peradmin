export type EngineType = "manual" | "integrated";

export const ENGINE_LABELS: Record<EngineType, string> = {
  manual: "Manuel SaaS",
  integrated: "Entegrasyonlu (ERP12)",
};

export const MENU_BASE_URLS: Record<EngineType, string> = {
  manual: "https://qr.erp12van.com",
  integrated: "https://menu.erp12van.com",
};

/** Manual SaaS (Adminli) panel login */
export const ADMIN_LOGIN_URL = "https://qr.erp12van.com/login";

export function getMenuUrl(engine: EngineType, slug: string): string {
  const base = MENU_BASE_URLS[engine].replace(/\/$/, "");
  return `${base}/${slug}`;
}
