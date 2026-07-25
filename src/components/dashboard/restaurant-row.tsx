"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  QrCode,
  ExternalLink,
  Pencil,
  Trash2,
} from "lucide-react";
import type { RestaurantSettings } from "@/types/business";
import { getMenuUrl, type EngineType } from "@/lib/engines";
import { getLicenseCountdown } from "@/lib/license";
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
import { EditBusinessDialog } from "@/components/dashboard/edit-business-dialog";
import { DeleteBusinessDialog } from "@/components/dashboard/delete-business-dialog";

type RestaurantRowProps = {
  restaurant: RestaurantSettings;
  engine: EngineType;
};

function shortVideoLabel(videoUrl: string | null | undefined): string | null {
  if (!videoUrl) return null;
  try {
    if (videoUrl.includes("/")) {
      return decodeURIComponent(videoUrl.split("/").pop() || videoUrl);
    }
    return videoUrl;
  } catch {
    return videoUrl;
  }
}

export function RestaurantRow({ restaurant, engine }: RestaurantRowProps) {
  const router = useRouter();
  const [qrOpen, setQrOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const targetDb = restaurant.target_db ?? restaurant.db_type ?? engine;
  const menuUrl = getMenuUrl(targetDb, restaurant.slug);
  const videoLabel = shortVideoLabel(restaurant.video_url);
  const license = getLicenseCountdown(restaurant.license_end_date);

  function refresh() {
    router.refresh();
  }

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
              {engine === "integrated" && (
                <Badge variant="muted" className="font-mono tabular-nums">
                  ID {restaurant.business_id}
                </Badge>
              )}
              {!restaurant.is_active && (
                <Badge variant="destructive">Pasif</Badge>
              )}
              {videoLabel && <Badge variant="muted">{videoLabel}</Badge>}
            </div>
            {license.expired ? (
              <div className="mt-1 inline-flex w-fit items-center gap-1.5 rounded-md border border-destructive/40 bg-destructive/15 px-2 py-1 text-xs font-semibold text-destructive">
                <AlertTriangle className="size-3.5 shrink-0" />
                İşletmenin lisansı bitti
              </div>
            ) : license.hasEndDate ? (
              <p className="mt-1 text-xs text-amber-400/90">
                {license.label}
              </p>
            ) : null}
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
                  <span className="hidden sm:inline">QR</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>Dinamik menü QR kodu</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon-sm"
                  onClick={() => setEditOpen(true)}
                  className="border-primary/30 text-primary hover:bg-primary/10"
                >
                  <Pencil className="size-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>İşletmeyi düzenle</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon-sm"
                  onClick={() => setDeleteOpen(true)}
                  className="border-destructive/30 text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>İşletmeyi sil</TooltipContent>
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

      <EditBusinessDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        restaurant={restaurant}
        onUpdated={refresh}
      />

      <DeleteBusinessDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        restaurant={restaurant}
        onDeleted={refresh}
      />
    </>
  );
}
