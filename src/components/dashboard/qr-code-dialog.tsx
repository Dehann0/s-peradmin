"use client";

import { useCallback, useState } from "react";
import { createRoot } from "react-dom/client";
import { QRCodeCanvas } from "qrcode.react";
import { Download, ExternalLink, Loader2 } from "lucide-react";
import { toast } from "sonner";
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

const PREVIEW_SIZE = 280;
/** Native QR render size for download (sharp modules, no upscale). */
const DOWNLOAD_SIZE = 2048;

type QrCodeDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  restaurantName: string;
  slug: string;
  engine: EngineType;
};

function waitForPaint(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => resolve());
    });
  });
}

/**
 * Render a fresh high-res QR off-DOM and export PNG.
 * Avoids zero-size / overflow-hidden canvas bugs that blur downloads.
 */
async function downloadHiResQrPng(menuUrl: string, slug: string) {
  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.style.cssText = [
    "position:fixed",
    "left:-99999px",
    "top:0",
    `width:${DOWNLOAD_SIZE}px`,
    `height:${DOWNLOAD_SIZE}px`,
    "pointer-events:none",
    "opacity:0",
  ].join(";");
  document.body.appendChild(host);

  const root = createRoot(host);

  try {
    root.render(
      <QRCodeCanvas
        value={menuUrl}
        size={DOWNLOAD_SIZE}
        level="H"
        includeMargin
        marginSize={4}
        bgColor="#ffffff"
        fgColor="#0a0f16"
      />
    );

    await waitForPaint();
    // Extra tick — ensure canvas bitmap is fully drawn
    await new Promise((r) => setTimeout(r, 50));

    const canvas = host.querySelector("canvas");
    if (!canvas) {
      throw new Error("QR canvas oluşturulamadı.");
    }

    // Guard: must be true high-res, not a tiny preview upscale
    if (canvas.width < 1024 || canvas.height < 1024) {
      throw new Error(
        `QR çözünürlüğü yetersiz (${canvas.width}×${canvas.height}).`
      );
    }

    const dataUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.download = `${slug}-menu-qr-${canvas.width}px.png`;
    link.href = dataUrl;
    link.click();
  } finally {
    root.unmount();
    host.remove();
  }
}

export function QrCodeDialog({
  open,
  onOpenChange,
  restaurantName,
  slug,
  engine,
}: QrCodeDialogProps) {
  const menuUrl = getMenuUrl(engine, slug);
  const [downloading, setDownloading] = useState(false);

  const handleDownload = useCallback(async () => {
    setDownloading(true);
    try {
      await downloadHiResQrPng(menuUrl, slug);
    } catch (err) {
      console.error(err);
      toast.error(
        err instanceof Error
          ? err.message
          : "QR indirilemedi. Tekrar deneyin."
      );
    } finally {
      setDownloading(false);
    }
  }, [menuUrl, slug]);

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
            İndirme: {DOWNLOAD_SIZE}×{DOWNLOAD_SIZE}px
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
          <Button onClick={handleDownload} disabled={downloading}>
            {downloading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Download className="size-4" />
            )}
            Yüksek Kalite PNG İndir
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
