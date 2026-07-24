"use client";

import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { DbType } from "@/types/business";
import { cn } from "@/lib/utils";

type KillSwitchProps = {
  businessId: string;
  slug: string;
  targetDb: DbType;
  restaurantName: string;
  isActive: boolean;
};

export function KillSwitch({
  businessId,
  slug,
  targetDb,
  restaurantName,
  isActive,
}: KillSwitchProps) {
  const [checked, setChecked] = useState(isActive);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setChecked(isActive);
  }, [isActive]);

  function handleToggle(next: boolean) {
    const previous = checked;
    setChecked(next);

    startTransition(async () => {
      try {
        const res = await fetch("/api/toggle-license", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            business_id: businessId,
            slug,
            is_active: next,
            target_db: targetDb,
            db_type: targetDb,
          }),
        });

        const json = (await res.json()) as {
          success: boolean;
          error?: string;
          is_active?: boolean;
        };

        if (!res.ok || !json.success) {
          setChecked(previous);
          toast.error(json.error || "Lisans güncellenemedi.");
          return;
        }

        setChecked(Boolean(json.is_active ?? next));
        toast.success(
          next
            ? `${restaurantName} aktif — menü açık.`
            : `${restaurantName} pasif — menü kilitli.`
        );
      } catch (err) {
        setChecked(previous);
        toast.error(
          err instanceof Error ? err.message : "İstek gönderilemedi."
        );
      }
    });
  }

  return (
    <div className="flex flex-col items-center gap-1.5">
      <Tooltip>
        <TooltipTrigger asChild>
          <div
            className={cn(
              "rounded-full p-0.5 transition-opacity",
              isPending && "pointer-events-none opacity-60"
            )}
          >
            <Switch
              checked={checked}
              onCheckedChange={handleToggle}
              disabled={isPending || !businessId}
              aria-label={`${restaurantName} lisans anahtarı`}
            />
          </div>
        </TooltipTrigger>
        <TooltipContent>
          {checked
            ? `Aktif (${targetDb}) — pasife al`
            : `Pasif (${targetDb}) — aktife al`}
        </TooltipContent>
      </Tooltip>
      <span
        className={cn(
          "text-[10px] font-semibold uppercase tracking-wider",
          checked ? "text-success" : "text-destructive"
        )}
      >
        {checked ? "Aktif" : "Pasif"}
      </span>
    </div>
  );
}
