"use client";

import { useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { DbType, RestaurantSettings } from "@/types/business";

type DeleteBusinessDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  restaurant: RestaurantSettings | null;
  onDeleted?: () => void;
};

export function DeleteBusinessDialog({
  open,
  onOpenChange,
  restaurant,
  onDeleted,
}: DeleteBusinessDialogProps) {
  const [isPending, setIsPending] = useState(false);

  async function handleConfirm() {
    if (!restaurant) return;
    setIsPending(true);

    const dbType: DbType =
      restaurant.target_db ?? restaurant.db_type ?? "manual";

    try {
      const res = await fetch("/api/delete-business", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          business_id: restaurant.business_id,
          slug: restaurant.slug,
          db_type: dbType,
          // Manual create flow: auth user id == business_id (UUID)
          user_id: dbType === "manual" ? restaurant.business_id : undefined,
        }),
      });

      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        step?: string;
      };

      if (!res.ok || !json.success) {
        toast.error(
          json.step
            ? `[${json.step}] ${json.error || "Silinemedi."}`
            : json.error || "Silinemedi."
        );
        return;
      }

      toast.success(`${restaurant.name} silindi.`);
      onOpenChange(false);
      onDeleted?.();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "İstek gönderilemedi."
      );
    } finally {
      setIsPending(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="size-5" />
            İşletmeyi Sil
          </AlertDialogTitle>
          <AlertDialogDescription className="text-left leading-relaxed">
            ⚠️{" "}
            <strong className="text-foreground">
              {restaurant?.name || "Bu"}
            </strong>{" "}
            isimli işletmeyi ve bağlı tüm verileri silmek istediğinize emin
            misiniz? Bu işlem geri alınamaz!
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>İptal</AlertDialogCancel>
          <Button
            variant="destructive"
            disabled={isPending || !restaurant}
            onClick={handleConfirm}
            className="bg-destructive text-white hover:bg-destructive/90"
          >
            {isPending && <Loader2 className="size-4 animate-spin" />}
            Evet, İşletmeyi Sil
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
