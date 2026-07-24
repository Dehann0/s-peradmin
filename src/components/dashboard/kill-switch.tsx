"use client";

import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { toggleBusinessActive } from "@/app/actions/businesses";
import { cn } from "@/lib/utils";

type KillSwitchProps = {
  businessId: number;
  restaurantName: string;
  isActive: boolean;
};

export function KillSwitch({
  businessId,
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
      const result = await toggleBusinessActive(businessId, next);

      if (!result.success) {
        setChecked(previous);
        toast.error(result.error);
        return;
      }

      toast.success(
        next
          ? `${restaurantName} unlocked — menu is live.`
          : `${restaurantName} locked — menu disabled.`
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
              isPending && "opacity-60 pointer-events-none"
            )}
          >
            <Switch
              checked={checked}
              onCheckedChange={handleToggle}
              disabled={isPending}
              aria-label={`Kill-switch for ${restaurantName}`}
            />
          </div>
        </TooltipTrigger>
        <TooltipContent>
          {checked ? "Live — click to lock menu" : "Locked — click to unlock"}
        </TooltipContent>
      </Tooltip>
      <span
        className={cn(
          "text-[10px] font-semibold uppercase tracking-wider",
          checked ? "text-success" : "text-destructive"
        )}
      >
        {checked ? "Live" : "Locked"}
      </span>
    </div>
  );
}
