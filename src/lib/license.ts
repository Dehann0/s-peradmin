import type { EngineType } from "@/lib/engines";

/** YYYY-MM-DD from Date (local calendar day). */
export function toDateInputValue(value?: string | Date | null): string {
  if (!value) return "";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    return value.slice(0, 10);
  }
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Parse YYYY-MM-DD as local midnight (avoids UTC day-shift). */
export function parseDateOnly(value: string): Date | null {
  const m = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

export function defaultLicenseRange(): { start: string; end: string } {
  const start = new Date();
  const end = new Date();
  end.setDate(end.getDate() + 365);
  return {
    start: toDateInputValue(start),
    end: toDateInputValue(end),
  };
}

/**
 * Persist formats:
 * - Integrated: created_at + license_end_date → timestamptz ISO
 * - Manual: updated_at → timestamptz ISO · license_end_date → date (YYYY-MM-DD)
 */
export function licenseFieldsForDb(
  engine: EngineType,
  startDate: string | null | undefined,
  endDate: string | null | undefined
): Record<string, string | null> {
  const start = startDate?.trim() || "";
  const end = endDate?.trim() || "";
  const patch: Record<string, string | null> = {};

  if (engine === "integrated") {
    if (start) {
      const d = parseDateOnly(start);
      patch.created_at = d ? d.toISOString() : null;
    }
    if (end) {
      const d = parseDateOnly(end);
      // End of local day → timestamptz
      if (d) {
        d.setHours(23, 59, 59, 999);
        patch.license_end_date = d.toISOString();
      } else {
        patch.license_end_date = null;
      }
    }
  } else {
    if (start) {
      const d = parseDateOnly(start);
      patch.updated_at = d ? d.toISOString() : null;
    }
    if (end) {
      // Manual schema: date column
      patch.license_end_date = end.slice(0, 10);
    }
  }

  return patch;
}

export type LicenseCountdown = {
  expired: boolean;
  daysLeft: number | null;
  hasEndDate: boolean;
  label: string;
};

/** Live countdown against license_end_date (date or timestamptz). */
export function getLicenseCountdown(
  licenseEndDate: string | null | undefined
): LicenseCountdown {
  if (!licenseEndDate) {
    return {
      expired: false,
      daysLeft: null,
      hasEndDate: false,
      label: "Lisans tarihi yok",
    };
  }

  const end =
    /^\d{4}-\d{2}-\d{2}$/.test(licenseEndDate.trim())
      ? parseDateOnly(licenseEndDate)
      : (() => {
          const d = new Date(licenseEndDate);
          return Number.isNaN(d.getTime()) ? null : d;
        })();

  if (!end) {
    return {
      expired: false,
      daysLeft: null,
      hasEndDate: false,
      label: "Lisans tarihi yok",
    };
  }

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endDay = new Date(end.getFullYear(), end.getMonth(), end.getDate());
  const daysLeft = Math.round(
    (endDay.getTime() - today.getTime()) / 86_400_000
  );

  if (daysLeft < 0) {
    return {
      expired: true,
      daysLeft,
      hasEndDate: true,
      label: "İşletmenin lisansı bitti",
    };
  }

  return {
    expired: false,
    daysLeft,
    hasEndDate: true,
    label: `Lisans bitiş: ${daysLeft} gün kaldı`,
  };
}

export function licenseStartFromRow(
  engine: EngineType,
  row: {
    created_at?: string | null;
    updated_at?: string | null;
  }
): string | null {
  if (engine === "integrated") {
    return row.created_at ?? null;
  }
  return row.updated_at ?? row.created_at ?? null;
}
