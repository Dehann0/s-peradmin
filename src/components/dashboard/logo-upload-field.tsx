"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2 } from "lucide-react";
import { Label } from "@/components/ui/label";
import { compressImageToMax100KB, LOGO_MAX_BYTES } from "@/lib/compress-image";
import { cn } from "@/lib/utils";

type LogoUploadFieldProps = {
  slug: string;
  value: string;
  onChange: (logoUrl: string) => void;
  disabled?: boolean;
};

export function LogoUploadField({
  slug,
  value,
  onChange,
  disabled,
}: LogoUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File | null) {
    if (!file) return;
    setBusy(true);
    setError(null);
    setStatus(null);

    try {
      const originalKb = (file.size / 1024).toFixed(1);
      setStatus(
        file.size <= LOGO_MAX_BYTES
          ? `Orijinal ${originalKb} KB — sıkıştırma yok`
          : `${originalKb} KB → 100 KB altına sıkıştırılıyor…`
      );

      const ready = await compressImageToMax100KB(file);
      const finalKb = (ready.size / 1024).toFixed(1);
      setStatus(`Yükleniyor… (${finalKb} KB)`);

      const body = new FormData();
      body.append("file", ready);
      body.append("slug", slug || "logo");

      const res = await fetch("/api/upload-logo", {
        method: "POST",
        body,
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        logo_url?: string;
      };

      if (!res.ok || !json.success || !json.logo_url) {
        throw new Error(json.error || "Logo yüklenemedi.");
      }

      onChange(json.logo_url);
      setStatus(`Hazır · ${finalKb} KB`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Yükleme hatası");
      setStatus(null);
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="grid gap-2">
      <Label htmlFor="logo-upload">Logo Yükleme</Label>
      <div
        className={cn(
          "flex flex-col gap-3 rounded-xl border border-dashed border-border bg-muted/20 p-4",
          disabled && "opacity-50"
        )}
      >
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={disabled || busy}
            onClick={() => inputRef.current?.click()}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-medium transition hover:bg-accent disabled:pointer-events-none"
          >
            {busy ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <ImagePlus className="size-4" />
            )}
            {busy ? "İşleniyor…" : "Resim Seç"}
          </button>
          <input
            ref={inputRef}
            id="logo-upload"
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={disabled || busy}
            onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
          />
          <p className="text-xs text-muted-foreground">
            Her boyutta resim kabul edilir. 100 KB üzeri otomatik sıkıştırılır.
          </p>
        </div>

        {status && (
          <p className="text-xs text-primary">{status}</p>
        )}
        {error && (
          <p className="text-xs text-destructive">{error}</p>
        )}

        {value && (
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={value}
              alt="Logo önizleme"
              className="size-14 rounded-lg border border-border object-cover bg-white"
            />
            <code className="line-clamp-2 break-all text-[11px] text-muted-foreground">
              {value}
            </code>
          </div>
        )}
      </div>
    </div>
  );
}
