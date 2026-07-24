"use client";

import { useState } from "react";
import { QrCode, ExternalLink } from "lucide-react";
import type { RestaurantSettings } from "@/types/business";
import { getMenuUrl, type EngineType } from "@/lib/engines";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { KillSwitch } from "@/components/dashboard/kill-switch";
import { QrCodeDialog } from "@/components/dashboard/qr-code-dialog";

type RestaurantRowProps = {
  restaurant: RestaurantSettings;
  engine: EngineType;
};

export function RestaurantRow({ restaurant, engine }: RestaurantRowProps) {
  const [qrOpen, setQrOpen] = useState(false);
  const targetDb = restaurant.target_db ?? restaurant.db_type ?? engine;
  const menuUrl = getMenuUrl(targetDb, restaurant.slug);

  return (
    <>
      <tr
        className={cn(
          "group border-b border-border/60 transition-colors last:border-0",
          !restaurant.is_active && "opacity-75"
        )}
      >
        <td className="px-5 py-4 align-middle">
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-foreground">
                {restaurant.name}
              </span>
              {!restaurant.is_active && (
                <Badge variant="destructive">Pasif</Badge>
              )}
              {restaurant.video_url && (
                <Badge variant="muted">{restaurant.video_url}</Badge>
              )}
            </div>
            <a
              href={menuUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-fit items-center gap-1 text-xs text-muted-foreground hover:text-primary"
            >
              /{restaurant.slug}
              <ExternalLink className="size-3" />
            </a>
          </div>
        </td>

        <td className="hidden px-5 py-4 align-middle md:table-cell">
          <code className="rounded bg-muted px-2 py-1 text-xs text-muted-foreground">
            {menuUrl.replace(/^https?:\/\//, "")}
          </code>
        </td>

        <td className="px-5 py-4 align-middle">
          <KillSwitch
            businessId={String(restaurant.business_id)}
            slug={restaurant.slug}
            targetDb={targetDb}
            restaurantName={restaurant.name}
            isActive={restaurant.is_active}
          />
        </td>

        <td className="px-5 py-4 align-middle">
          <div className="flex items-center justify-end gap-1.5">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setQrOpen(true)}
                  className="gap-1.5"
                >
                  <QrCode className="size-3.5" />
                  <span className="hidden sm:inline">QR Oluştur</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>Dinamik menü QR kodu</TooltipContent>
            </Tooltip>
          </div>
        </td>
      </tr>

      <QrCodeDialog
        open={qrOpen}
        onOpenChange={setQrOpen}
        restaurantName={restaurant.name}
        slug={restaurant.slug}
        engine={targetDb}
      />
    </>
  );
}
