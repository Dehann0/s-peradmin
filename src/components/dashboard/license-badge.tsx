"use client";

import {
  formatLicenseCountdown,
  formatLicenseDate,
  getLicenseStatus,
  type LicenseStatus,
} from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Clock3, ShieldCheck } from "lucide-react";

const statusConfig: Record<
  LicenseStatus,
  {
    label: string;
    badge: "success" | "warning" | "destructive";
    icon: typeof ShieldCheck;
  }
> = {
  active: {
    label: "Healthy",
    badge: "success",
    icon: ShieldCheck,
  },
  expiring: {
    label: "Expiring soon",
    badge: "warning",
    icon: Clock3,
  },
  expired: {
    label: "Expired",
    badge: "destructive",
    icon: AlertTriangle,
  },
};

type LicenseBadgeProps = {
  licenseEndDate: string;
  compact?: boolean;
};

export function LicenseBadge({
  licenseEndDate,
  compact = false,
}: LicenseBadgeProps) {
  const status = getLicenseStatus(licenseEndDate);
  const config = statusConfig[status];
  const Icon = config.icon;
  const countdown = formatLicenseCountdown(licenseEndDate);

  if (compact) {
    return (
      <Badge variant={config.badge} className="gap-1">
        <Icon className="size-3" />
        {countdown}
      </Badge>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      <Badge variant={config.badge} className="w-fit gap-1">
        <Icon className="size-3" />
        {config.label}
      </Badge>
      <p
        className={
          status === "expired"
            ? "text-sm font-medium text-destructive"
            : status === "expiring"
              ? "text-sm font-medium text-warning"
              : "text-sm text-muted-foreground"
        }
      >
        {countdown}
      </p>
      <p className="text-xs text-muted-foreground/80">
        Ends {formatLicenseDate(licenseEndDate)}
      </p>
    </div>
  );
}
