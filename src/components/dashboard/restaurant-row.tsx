"use client";

import { useState, useTransition } from "react";
import { Pencil, QrCode, Trash2, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import type { Business } from "@/types/business";
import {
  cn,
  getLicenseStatus,
  getMenuUrl,
} from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { KillSwitch } from "@/components/dashboard/kill-switch";
import { LicenseBadge } from "@/components/dashboard/license-badge";
import { QrCodeDialog } from "@/components/dashboard/qr-code-dialog";
import { BusinessFormDialog } from "@/components/dashboard/business-form-dialog";
import { deleteBusiness } from "@/app/actions/businesses";

type RestaurantRowProps = {
  business: Business;
};

export function RestaurantRow({ business }: RestaurantRowProps) {
  const [editOpen, setEditOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const status = getLicenseStatus(business.license_end_date);
  const menuUrl = getMenuUrl(business.slug);

  function handleDelete() {
    startTransition(async () => {
      const result = await deleteBusiness(business.id);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(`${business.restaurant_name} removed.`);
      setDeleteOpen(false);
    });
  }

  return (
    <>
      <tr
        className={cn(
          "group border-b border-border/60 transition-colors last:border-0",
          status === "expired" && "bg-destructive/[0.04]",
          status === "expiring" && "bg-warning/[0.03]",
          !business.is_active && "opacity-75"
        )}
      >
        <td className="px-5 py-4 align-middle">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <span className="font-medium text-foreground">
                {business.restaurant_name}
              </span>
              {!business.is_active && (
                <Badge variant="destructive">Locked</Badge>
              )}
            </div>
            <a
              href={menuUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-fit items-center gap-1 text-xs text-muted-foreground hover:text-primary"
            >
              /{business.slug}
              <ExternalLink className="size-3" />
            </a>
          </div>
        </td>

        <td className="hidden px-5 py-4 align-middle md:table-cell">
          <LicenseBadge licenseEndDate={business.license_end_date} />
        </td>

        <td className="px-5 py-4 align-middle md:hidden">
          <LicenseBadge
            licenseEndDate={business.license_end_date}
            compact
          />
        </td>

        <td className="px-5 py-4 align-middle">
          <KillSwitch
            businessId={business.id}
            restaurantName={business.restaurant_name}
            isActive={business.is_active}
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
                  <span className="hidden sm:inline">Generate QR</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>Generate menu QR code</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setEditOpen(true)}
                >
                  <Pencil className="size-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Edit restaurant</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setDeleteOpen(true)}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Delete restaurant</TooltipContent>
            </Tooltip>
          </div>
        </td>
      </tr>

      <BusinessFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        business={business}
      />

      <QrCodeDialog
        open={qrOpen}
        onOpenChange={setQrOpen}
        restaurantName={business.restaurant_name}
        slug={business.slug}
      />

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete restaurant?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes{" "}
              <strong>{business.restaurant_name}</strong> from the master
              registry. Their tenant Supabase project is not deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isPending}
              className="bg-destructive/90 text-white hover:bg-destructive"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
