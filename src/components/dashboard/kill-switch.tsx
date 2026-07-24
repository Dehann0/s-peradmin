"use client";

import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { toggleRestaurantActive } from "@/app/actions/restaurants";
import type { EngineType } from "@/lib/engines";
import { cn } from "@/lib/utils";

type KillSwitchProps = {
  engine: EngineType;
  slug: string;
  restaurantName: string;
  isActive: boolean;
};

export function KillSwitch({
  engine,
  slug,
  restaurantName,
  isActive,
}: KillSwitchProps) {
  const [checked, setChecked] = useState(isActive);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setChecked(isActive);
  }, [isActive]);

  function handleToggle(next: boolean) {
    // Optimistic UI — green/red instantly
    const previous = checked;
    setChecked(next);

    startTransition(async () => {
      const result = await toggleRestaurantActive(engine, slug, next);

      if (!result.success) {
        setChecked(previous);
        toast.error(result.error);
        return;
      }

      toast.success(
        next
          ? `${restaurantName} aktif — menü açık.`
          : `${restaurantName} pasif — menü kilitli.`
      );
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
              disabled={isPending}
              aria-label={`${restaurantName} lisans anahtarı`}
            />
          </div>
        </TooltipTrigger>
        <TooltipContent>
          {checked ? "Aktif — pasife al" : "Pasif — aktife al"}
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
