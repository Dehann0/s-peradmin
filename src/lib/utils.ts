import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import {
  differenceInCalendarDays,
  format,
  isPast,
  parseISO,
} from "date-fns";
import { tr } from "date-fns/locale";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export type LicenseStatus = "active" | "expiring" | "expired";

export function getLicenseStatus(licenseEndDate: string): LicenseStatus {
  const end = parseISO(licenseEndDate);
  const days = differenceInCalendarDays(end, new Date());

  if (isPast(end) || days < 0) return "expired";
  if (days <= 15) return "expiring";
  return "active";
}

export function getDaysRemaining(licenseEndDate: string): number {
  return differenceInCalendarDays(parseISO(licenseEndDate), new Date());
}

export function formatLicenseCountdown(licenseEndDate: string): string {
  const days = getDaysRemaining(licenseEndDate);

  if (days < 0) {
    const overdue = Math.abs(days);
    return overdue === 1
      ? "1 day overdue"
      : `${overdue} days overdue`;
  }

  if (days === 0) return "Expires today";
  if (days === 1) return "1 day remaining";
  return `${days} days remaining`;
}

export function formatLicenseDate(licenseEndDate: string): string {
  return format(parseISO(licenseEndDate), "d MMM yyyy", { locale: tr });
}

export function slugify(value: string): string {
  return value
    .toLocaleLowerCase("tr-TR")
    .replace(/ı/g, "i")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-+/g, "-");
}

export function getMenuUrl(slug: string): string {
  const base =
    process.env.NEXT_PUBLIC_MENU_BASE_URL?.replace(/\/$/, "") ||
    "https://grandera.menu";
  return `${base}/${slug}`;
}
