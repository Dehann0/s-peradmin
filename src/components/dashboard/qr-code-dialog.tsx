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
import { getMenuUrl } from "@/lib/utils";

type QrCodeDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  restaurantName: string;
  slug: string;
};

export function QrCodeDialog({
  open,
  onOpenChange,
  restaurantName,
  slug,
}: QrCodeDialogProps) {
  const canvasWrapRef = useRef<HTMLDivElement>(null);
  const menuUrl = getMenuUrl(slug);

  function handleDownload() {
    const canvas = canvasWrapRef.current?.querySelector("canvas");
    if (!canvas) return;

    const link = document.createElement("a");
    link.download = `${slug}-menu-qr.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>QR Code — {restaurantName}</DialogTitle>
          <DialogDescription>
            Scan to open the public menu. Download a high-resolution PNG for
            print.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center gap-4 py-2">
          <div
            ref={canvasWrapRef}
            className="rounded-2xl border border-border bg-white p-4 shadow-inner"
          >
            <QRCodeCanvas
              value={menuUrl}
              size={240}
              level="H"
              includeMargin
              bgColor="#ffffff"
              fgColor="#0a0f16"
            />
          </div>

          <a
            href={menuUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
          >
            {menuUrl}
            <ExternalLink className="size-3.5" />
          </a>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button onClick={handleDownload}>
            <Download className="size-4" />
            Download PNG
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
