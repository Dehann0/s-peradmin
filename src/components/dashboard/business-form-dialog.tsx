"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { QrCodeDialog } from "@/components/dashboard/qr-code-dialog";
import { ENGINE_LABELS, type EngineType } from "@/lib/engines";
import { cn, slugify } from "@/lib/utils";
import { LogoUploadField } from "@/components/dashboard/logo-upload-field";
import { defaultLicenseRange } from "@/lib/license";
import { STOCK_VIDEOS } from "@/types/business";

type BusinessFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultEngine?: EngineType;
  onCreated?: () => void;
};

type FormState = {
  engine: EngineType;
  name: string;
  slug: string;
  email: string;
  password: string;
  video_url: string;
  primary_color: string;
  secondary_color: string;
  instagram_url: string;
  whatsapp_complaint_phone: string;
  phone: string;
  wifi_password: string;
  googleMapsUrl: string;
  description: string;
  logoUrl: string;
  yolTarifiUrl: string;
  degerlendirmeUrl: string;
  license_start: string;
  license_end: string;
};

function makeEmptyForm(engine: EngineType = "manual"): FormState {
  const range = defaultLicenseRange();
  return {
    engine,
    name: "",
    slug: "",
    email: "",
    password: "",
    video_url: STOCK_VIDEOS[0].url,
    primary_color: "#4c7a70",
    secondary_color: "#4A5D4E",
    instagram_url: "",
    whatsapp_complaint_phone: "",
    phone: "",
    wifi_password: "",
    googleMapsUrl: "",
    description: "",
    logoUrl: "",
    yolTarifiUrl: "",
    degerlendirmeUrl: "",
    license_start: range.start,
    license_end: range.end,
  };
}

export function BusinessFormDialog({
  open,
  onOpenChange,
  defaultEngine = "manual",
  onCreated,
}: BusinessFormDialogProps) {
  const [form, setForm] = useState<FormState>(() =>
    makeEmptyForm(defaultEngine)
  );
  const [slugTouched, setSlugTouched] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [createdSlug, setCreatedSlug] = useState("");
  const [createdName, setCreatedName] = useState("");
  const [createdEngine, setCreatedEngine] = useState<EngineType>("manual");

  useEffect(() => {
    if (!open) return;
    setForm(makeEmptyForm(defaultEngine));
    setSlugTouched(false);
  }, [open, defaultEngine]);

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === "name" && !slugTouched) {
        next.slug = slugify(String(value));
      }
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsPending(true);

    const isManual = form.engine === "manual";

    try {
      const res = await fetch("/api/create-business", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          engine: form.engine,
          name: form.name,
          slug: form.slug,
          ...(isManual
            ? { email: form.email, password: form.password }
            : {}),
          video_url: form.video_url,
          primary_color: form.primary_color,
          secondary_color: form.secondary_color,
          instagramUrl: form.instagram_url || undefined,
          whatsappComplaintPhone:
            form.whatsapp_complaint_phone || undefined,
          license_start: form.license_start || undefined,
          license_end: form.license_end || undefined,
          ...(isManual
            ? {
                phone: form.phone || undefined,
                wifi_password: form.wifi_password || undefined,
                googleMapsUrl: form.googleMapsUrl || undefined,
                description: form.description || undefined,
              }
            : {
                logoUrl: form.logoUrl || undefined,
                yolTarifiUrl: form.yolTarifiUrl || undefined,
                degerlendirmeUrl: form.degerlendirmeUrl || undefined,
              }),
        }),
      });

      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        step?: string;
        data?: { menuUrl: string };
      };

      if (!res.ok || !json.success) {
        const detail = json.step
          ? `[${json.step}] ${json.error || "İşletme oluşturulamadı."}`
          : json.error || "İşletme oluşturulamadı.";
        toast.error(detail);
        return;
      }

      toast.success("İşletme ve kullanıcı başarıyla oluşturuldu.");
      setCreatedName(form.name.trim());
      setCreatedSlug(form.slug.trim().toLowerCase());
      setCreatedEngine(form.engine);
      onOpenChange(false);
      onCreated?.();
      setQrOpen(true);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "İstek gönderilemedi."
      );
    } finally {
      setIsPending(false);
    }
  }

  const isManual = form.engine === "manual";

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Yeni İşletme Ekle</DialogTitle>
            <DialogDescription>
              Hedef veritabanında auth kullanıcısı, restaurant_settings ve
              admin_businesses kaydı oluşturulur.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="grid gap-4">
            <div className="grid gap-2">
              <Label>İşletme Türü</Label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {(["manual", "integrated"] as EngineType[]).map((engine) => (
                  <button
                    key={engine}
                    type="button"
                    onClick={() => updateField("engine", engine)}
                    className={cn(
                      "rounded-xl border px-3 py-3 text-left text-sm transition-all",
                      form.engine === engine
                        ? "border-primary/40 bg-primary/10 text-foreground shadow-[0_0_20px_rgba(61,214,198,0.12)]"
                        : "border-border bg-muted/30 text-muted-foreground hover:bg-accent"
                    )}
                  >
                    <span className="block font-medium text-foreground">
                      {ENGINE_LABELS[engine]}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {engine === "manual"
                        ? "Patiswiss tipi · qr.erp12van.com"
                        : "ERP12 · menu.erp12van.com"}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="name">Dükkan Adı</Label>
              <Input
                id="name"
                placeholder="Patiswiss Van"
                value={form.name}
                onChange={(e) => updateField("name", e.target.value)}
                required
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="slug">URL Slug</Label>
              <Input
                id="slug"
                placeholder="patiswiss-van"
                value={form.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  updateField("slug", e.target.value.toLowerCase());
                }}
                required
              />
              <p className="text-xs text-muted-foreground">
                Menü URL:{" "}
                {isManual ? "qr.erp12van.com" : "menu.erp12van.com"}/
                {form.slug || "slug"}
              </p>
            </div>

            {isManual && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="email">Müşteri E-Posta</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="owner@ornek.com"
                    value={form.email}
                    onChange={(e) => updateField("email", e.target.value)}
                    required
                    autoComplete="off"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="password">Şifre</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={form.password}
                    onChange={(e) => updateField("password", e.target.value)}
                    required
                    minLength={6}
                    autoComplete="new-password"
                  />
                </div>
              </div>
            )}

            <div className="grid gap-2">
              <Label htmlFor="video_url">Stok Video</Label>
              <select
                id="video_url"
                value={form.video_url}
                onChange={(e) => updateField("video_url", e.target.value)}
                className={cn(
                  "flex h-10 w-full rounded-lg border border-input bg-muted/40 px-3 py-2 text-sm outline-none focus-visible:border-primary/50 focus-visible:ring-2 focus-visible:ring-ring/30"
                )}
              >
                {STOCK_VIDEOS.map((video) => (
                  <option key={video.url} value={video.url}>
                    {video.label}
                  </option>
                ))}
              </select>
              <p className="text-xs text-muted-foreground">
                Manuel ve Entegrasyonlu için aynı stok video listesi
              </p>
            </div>

            <div className="grid gap-3 rounded-xl border border-border/70 bg-muted/20 p-4">
              <p className="text-sm font-medium">Lisans Süresi</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="license_start">Başlangıç</Label>
                  <Input
                    id="license_start"
                    type="date"
                    value={form.license_start}
                    onChange={(e) =>
                      updateField("license_start", e.target.value)
                    }
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="license_end">Bitiş</Label>
                  <Input
                    id="license_end"
                    type="date"
                    value={form.license_end}
                    onChange={(e) =>
                      updateField("license_end", e.target.value)
                    }
                    required
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                {isManual
                  ? "Adminli: başlangıç → updated_at · bitiş → license_end_date (date)"
                  : "Entegrasyonlu: başlangıç → created_at · bitiş → license_end_date (timestamptz)"}
              </p>
            </div>

            <div className="grid gap-3 rounded-xl border border-border/70 bg-muted/20 p-4">
              <p className="text-sm font-medium">Müşteri Özelleştirme</p>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="primary_color">Birincil Renk</Label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={form.primary_color}
                      onChange={(e) =>
                        updateField("primary_color", e.target.value)
                      }
                      className="h-10 w-12 cursor-pointer rounded-md border border-input bg-transparent p-1"
                    />
                    <Input
                      id="primary_color"
                      value={form.primary_color}
                      onChange={(e) =>
                        updateField("primary_color", e.target.value)
                      }
                      placeholder="#4c7a70"
                    />
                  </div>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="secondary_color">İkincil Renk</Label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={form.secondary_color}
                      onChange={(e) =>
                        updateField("secondary_color", e.target.value)
                      }
                      className="h-10 w-12 cursor-pointer rounded-md border border-input bg-transparent p-1"
                    />
                    <Input
                      id="secondary_color"
                      value={form.secondary_color}
                      onChange={(e) =>
                        updateField("secondary_color", e.target.value)
                      }
                      placeholder="#4A5D4E"
                    />
                  </div>
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="instagram_url">Instagram Adresi</Label>
                <Input
                  id="instagram_url"
                  type="url"
                  placeholder="https://instagram.com/..."
                  value={form.instagram_url}
                  onChange={(e) =>
                    updateField("instagram_url", e.target.value)
                  }
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="whatsapp_complaint_phone">
                  WhatsApp Şikayet Hattı
                </Label>
                <Input
                  id="whatsapp_complaint_phone"
                  type="tel"
                  placeholder="Örn: 905xxxxxxxxx (Başında + olmadan ülke koduyla giriniz)"
                  value={form.whatsapp_complaint_phone}
                  onChange={(e) =>
                    updateField("whatsapp_complaint_phone", e.target.value)
                  }
                />
              </div>

              {isManual ? (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="grid gap-2">
                      <Label htmlFor="phone">Telefon Numarası</Label>
                      <Input
                        id="phone"
                        type="tel"
                        placeholder="+90 5xx xxx xx xx"
                        value={form.phone}
                        onChange={(e) => updateField("phone", e.target.value)}
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="wifi_password">Wi-Fi Şifresi</Label>
                      <Input
                        id="wifi_password"
                        placeholder="ornekWifi123"
                        value={form.wifi_password}
                        onChange={(e) =>
                          updateField("wifi_password", e.target.value)
                        }
                        autoComplete="off"
                      />
                    </div>
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="googleMapsUrl">
                      Google Maps Konum Linki
                    </Label>
                    <Input
                      id="googleMapsUrl"
                      type="url"
                      placeholder="https://maps.app.goo.gl/..."
                      value={form.googleMapsUrl}
                      onChange={(e) =>
                        updateField("googleMapsUrl", e.target.value)
                      }
                    />
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="description">Hakkında</Label>
                    <Input
                      id="description"
                      placeholder="Restoran hakkında…"
                      value={form.description}
                      onChange={(e) =>
                        updateField("description", e.target.value)
                      }
                    />
                  </div>
                </>
              ) : (
                <>
                  <LogoUploadField
                    slug={form.slug}
                    value={form.logoUrl}
                    onChange={(url) => updateField("logoUrl", url)}
                    disabled={isPending}
                  />
                  <div className="grid gap-2">
                    <Label htmlFor="yolTarifiUrl">Yol Tarifi URL</Label>
                    <Input
                      id="yolTarifiUrl"
                      type="url"
                      placeholder="https://..."
                      value={form.yolTarifiUrl}
                      onChange={(e) =>
                        updateField("yolTarifiUrl", e.target.value)
                      }
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="degerlendirmeUrl">Değerlendirme URL</Label>
                    <Input
                      id="degerlendirmeUrl"
                      type="url"
                      placeholder="https://..."
                      value={form.degerlendirmeUrl}
                      onChange={(e) =>
                        updateField("degerlendirmeUrl", e.target.value)
                      }
                    />
                  </div>
                </>
              )}
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isPending}
              >
                İptal
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="size-4 animate-spin" />}
                İşletmeyi Oluştur
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <QrCodeDialog
        open={qrOpen}
        onOpenChange={setQrOpen}
        restaurantName={createdName}
        slug={createdSlug}
        engine={createdEngine}
      />
    </>
  );
}
