"use client";

import { useRef } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { Download, ExternalLink } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { getMenuUrl, type EngineType } from "@/lib/engines";

/** Preview size (UI). Download renders a separate high-res canvas. */
const PREVIEW_SIZE = 280;
/** Print / sticker quality — native QR modules, not upscaled. */
const DOWNLOAD_SIZE = 2048;

type QrCodeDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  restaurantName: string;
  slug: string;
  engine: EngineType;
};

export function QrCodeDialog({
  open,
  onOpenChange,
  restaurantName,
  slug,
  engine,
}: QrCodeDialogProps) {
  const downloadWrapRef = useRef<HTMLDivElement>(null);
  const menuUrl = getMenuUrl(engine, slug);

  function handleDownload() {
    const canvas = downloadWrapRef.current?.querySelector("canvas");
    if (!canvas) return;

    const link = document.createElement("a");
    link.download = `${slug}-menu-qr-${DOWNLOAD_SIZE}px.png`;
    // Highest fidelity PNG from the native high-res QR canvas
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>QR Kod — {restaurantName}</DialogTitle>
          <DialogDescription>
            {engine === "manual"
              ? "Manuel SaaS menü adresi"
              : "Entegrasyonlu ERP12 menü adresi"}
            {" · "}
            İndirme: {DOWNLOAD_SIZE}×{DOWNLOAD_SIZE}px yüksek kalite
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center gap-4 py-2">
          <div className="rounded-2xl border border-border bg-white p-4 shadow-inner">
            <QRCodeCanvas
              value={menuUrl}
              size={PREVIEW_SIZE}
              level="H"
              includeMargin
              marginSize={2}
              bgColor="#ffffff"
              fgColor="#0a0f16"
            />
          </div>

          {/* Off-screen native high-res QR — crisp modules for download */}
          <div
            ref={downloadWrapRef}
            aria-hidden
            className="pointer-events-none absolute h-0 w-0 overflow-hidden opacity-0"
          >
            {open && (
              <QRCodeCanvas
                value={menuUrl}
                size={DOWNLOAD_SIZE}
                level="H"
                includeMargin
                marginSize={4}
                bgColor="#ffffff"
                fgColor="#0a0f16"
              />
            )}
          </div>

          <a
            href={menuUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 break-all text-center text-sm text-primary hover:underline"
          >
            {menuUrl}
            <ExternalLink className="size-3.5 shrink-0" />
          </a>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Kapat
          </Button>
          <Button onClick={handleDownload}>
            <Download className="size-4" />
            Yüksek Kalite PNG İndir
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
