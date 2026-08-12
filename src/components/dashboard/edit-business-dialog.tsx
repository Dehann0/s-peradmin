"use client";

import { useEffect, useRef, useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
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
import { cn } from "@/lib/utils";
import {
  defaultLicenseRange,
  toDateInputValue,
} from "@/lib/license";
import { LogoUploadField } from "@/components/dashboard/logo-upload-field";
import {
  STOCK_VIDEOS,
  isKnownStockVideoUrl,
  matchStockVideoUrl,
  type DbType,
  type RestaurantSettings,
} from "@/types/business";

type EditBusinessDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  restaurant: RestaurantSettings | null;
  onUpdated?: () => void;
};

type FormState = {
  name: string;
  video_url: string;
  primary_color: string;
  secondary_color: string;
  instagram_url: string;
  whatsapp_complaint_phone: string;
  phone: string;
  wifi_password: string;
  googleMapsUrl: string;
  logoUrl: string;
  yolTarifiUrl: string;
  degerlendirmeUrl: string;
  description: string;
  address: string;
  license_start: string;
  license_end: string;
  email: string;
  password: string;
};

function emptyForm(): FormState {
  const range = defaultLicenseRange();
  return {
    name: "",
    video_url: STOCK_VIDEOS[0].url,
    primary_color: "#4c7a70",
    secondary_color: "#4A5D4E",
    instagram_url: "",
    whatsapp_complaint_phone: "",
    phone: "",
    wifi_password: "",
    googleMapsUrl: "",
    logoUrl: "",
    yolTarifiUrl: "",
    degerlendirmeUrl: "",
    description: "",
    address: "",
    license_start: range.start,
    license_end: range.end,
    email: "",
    password: "",
  };
}

function fromRestaurant(restaurant: RestaurantSettings): FormState {
  const range = defaultLicenseRange();
  return {
    name: restaurant.name ?? "",
    // Pin to DB value — never invent another stock video
    video_url: matchStockVideoUrl(restaurant.video_url),
    primary_color: restaurant.primary_color || "#4c7a70",
    secondary_color: restaurant.secondary_color || "#4A5D4E",
    instagram_url: restaurant.instagram_url || "",
    whatsapp_complaint_phone: restaurant.whatsapp_complaint_phone || "",
    phone: restaurant.phone || "",
    wifi_password: restaurant.wifi_password || "",
    googleMapsUrl:
      restaurant.maps_url || restaurant.google_maps_url || "",
    logoUrl: restaurant.logo_url || "",
    yolTarifiUrl: restaurant.yoltarifi_url || "",
    degerlendirmeUrl: restaurant.degerlendirme_url || "",
    description: restaurant.description || "",
    address: restaurant.address || "",
    license_start:
      toDateInputValue(restaurant.license_start) || range.start,
    license_end:
      toDateInputValue(restaurant.license_end_date) || range.end,
    email: "",
    password: "",
  };
}

function norm(v: string | null | undefined): string {
  return (v ?? "").trim();
}

export function EditBusinessDialog({
  open,
  onOpenChange,
  restaurant,
  onUpdated,
}: EditBusinessDialogProps) {
  const [form, setForm] = useState<FormState>(emptyForm);
  const initialRef = useRef<FormState | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [credsLoading, setCredsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [credsNote, setCredsNote] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !restaurant) return;
    const next = fromRestaurant(restaurant);
    setForm(next);
    initialRef.current = next;
    setShowPassword(false);
    setCredsNote(null);

    const dbType = restaurant.target_db ?? restaurant.db_type;
    if (dbType !== "manual") return;

    let cancelled = false;
    setCredsLoading(true);
    (async () => {
      try {
        const res = await fetch("/api/admin-credentials", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ business_id: restaurant.business_id }),
        });
        const json = (await res.json()) as {
          success: boolean;
          error?: string;
          data?: {
            email: string;
            password: string;
            has_stored_password: boolean;
          };
        };
        if (cancelled) return;
        if (!res.ok || !json.success || !json.data) {
          setCredsNote(json.error || "Giriş bilgileri yüklenemedi.");
          return;
        }
        setForm((prev) => {
          const merged = {
            ...prev,
            email: json.data!.email || "",
            password: json.data!.password || "",
          };
          initialRef.current = {
            ...(initialRef.current ?? prev),
            email: merged.email,
            password: merged.password,
          };
          return merged;
        });
        if (!json.data.has_stored_password) {
          setCredsNote(
            "Eski kayıtlarda şifre saklanmamış. Yeni şifre yazıp kaydedin — bundan sonra burada görünür."
          );
        }
      } catch {
        if (!cancelled) setCredsNote("Giriş bilgileri yüklenemedi.");
      } finally {
        if (!cancelled) setCredsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open, restaurant]);

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!restaurant) return;
    setIsPending(true);

    const dbType: DbType =
      restaurant.target_db ?? restaurant.db_type ?? "manual";
    const isManual = dbType === "manual";
    const initial = initialRef.current ?? form;

    // Only changed fields — never wipe unrelated columns
    const patch: Record<string, unknown> = {
      business_id: restaurant.business_id,
      slug: restaurant.slug,
      db_type: dbType,
    };

    if (norm(form.name) !== norm(initial.name)) patch.name = form.name.trim();
    if (norm(form.primary_color) !== norm(initial.primary_color)) {
      patch.primary_color = form.primary_color;
    }
    if (norm(form.secondary_color) !== norm(initial.secondary_color)) {
      patch.secondary_color = form.secondary_color;
    }
    if (norm(form.video_url) !== norm(initial.video_url)) {
      patch.video_url = form.video_url;
    }
    if (norm(form.instagram_url) !== norm(initial.instagram_url)) {
      patch.instagramUrl = form.instagram_url.trim() || null;
    }
    if (
      norm(form.whatsapp_complaint_phone) !==
      norm(initial.whatsapp_complaint_phone)
    ) {
      patch.whatsappComplaintPhone =
        form.whatsapp_complaint_phone.trim() || null;
    }
    if (norm(form.license_start) !== norm(initial.license_start)) {
      patch.license_start = form.license_start || null;
    }
    if (norm(form.license_end) !== norm(initial.license_end)) {
      patch.license_end = form.license_end || null;
    }

    if (isManual) {
      if (norm(form.phone) !== norm(initial.phone)) {
        patch.phone = form.phone.trim() || null;
      }
      if (norm(form.wifi_password) !== norm(initial.wifi_password)) {
        patch.wifi_password = form.wifi_password.trim() || null;
      }
      if (norm(form.googleMapsUrl) !== norm(initial.googleMapsUrl)) {
        patch.googleMapsUrl = form.googleMapsUrl.trim() || null;
      }
      if (norm(form.description) !== norm(initial.description)) {
        patch.description = form.description.trim() || null;
      }
      if (norm(form.address) !== norm(initial.address)) {
        patch.address = form.address.trim() || null;
      }
      if (norm(form.email) !== norm(initial.email) && form.email.trim()) {
        patch.email = form.email.trim();
      }
      if (
        form.password !== initial.password &&
        form.password.trim().length >= 6
      ) {
        patch.password = form.password;
      }
    } else {
      if (norm(form.logoUrl) !== norm(initial.logoUrl)) {
        patch.logoUrl = form.logoUrl.trim() || null;
      }
      if (norm(form.yolTarifiUrl) !== norm(initial.yolTarifiUrl)) {
        patch.yolTarifiUrl = form.yolTarifiUrl.trim() || null;
      }
      if (norm(form.degerlendirmeUrl) !== norm(initial.degerlendirmeUrl)) {
        patch.degerlendirmeUrl = form.degerlendirmeUrl.trim() || null;
      }
    }

    const changedKeys = Object.keys(patch).filter(
      (k) => !["business_id", "slug", "db_type"].includes(k)
    );
    if (changedKeys.length === 0) {
      toast.message("Değişiklik yok.");
      setIsPending(false);
      return;
    }

    try {
      const res = await fetch("/api/update-business", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });

      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        step?: string;
      };

      if (!res.ok || !json.success) {
        toast.error(
          json.step
            ? `[${json.step}] ${json.error || "Güncellenemedi."}`
            : json.error || "Güncellenemedi."
        );
        return;
      }

      toast.success("İşletme güncellendi.");
      onOpenChange(false);
      onUpdated?.();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "İstek gönderilemedi."
      );
    } finally {
      setIsPending(false);
    }
  }

  if (!restaurant) return null;

  const dbType = restaurant.target_db ?? restaurant.db_type;
  const isManual = dbType === "manual";
  const customVideo =
    form.video_url && !isKnownStockVideoUrl(form.video_url)
      ? form.video_url
      : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>İşletme Düzenle</DialogTitle>
          <DialogDescription>
            {restaurant.name} · /{restaurant.slug} · {dbType}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="edit_name">Dükkan Adı</Label>
            <Input
              id="edit_name"
              value={form.name}
              onChange={(e) => updateField("name", e.target.value)}
              required
            />
          </div>

          {isManual && (
            <div className="grid gap-3 rounded-xl border border-primary/25 bg-primary/5 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium">Admin Panel Girişi</p>
                {credsLoading && (
                  <Loader2 className="size-4 animate-spin text-muted-foreground" />
                )}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="edit_email">E-Posta</Label>
                  <Input
                    id="edit_email"
                    type="email"
                    value={form.email}
                    onChange={(e) => updateField("email", e.target.value)}
                    autoComplete="off"
                    disabled={credsLoading}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit_password">Şifre</Label>
                  <div className="relative">
                    <Input
                      id="edit_password"
                      type={showPassword ? "text" : "password"}
                      value={form.password}
                      onChange={(e) => updateField("password", e.target.value)}
                      autoComplete="off"
                      disabled={credsLoading}
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                      aria-label={
                        showPassword ? "Şifreyi gizle" : "Şifreyi göster"
                      }
                    >
                      {showPassword ? (
                        <EyeOff className="size-4" />
                      ) : (
                        <Eye className="size-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
              {credsNote && (
                <p className="text-xs text-amber-400/90">{credsNote}</p>
              )}
            </div>
          )}

          <div className="grid gap-2">
            <Label htmlFor="edit_video_url">Stok Video</Label>
            <select
              id="edit_video_url"
              value={form.video_url}
              onChange={(e) => updateField("video_url", e.target.value)}
              className={cn(
                "flex h-10 w-full rounded-lg border border-input bg-muted/40 px-3 py-2 text-sm outline-none focus-visible:border-primary/50 focus-visible:ring-2 focus-visible:ring-ring/30"
              )}
            >
              {customVideo && (
                <option value={customVideo}>
                  Kayıtlı video (DB): {customVideo.split("/").pop()}
                </option>
              )}
              {STOCK_VIDEOS.map((video) => (
                <option key={video.url} value={video.url}>
                  {video.label}
                </option>
              ))}
            </select>
            <p className="text-xs text-muted-foreground">
              Veritabanındaki video_url korunur; kaydetmeden değiştirilmez.
            </p>
          </div>

          <div className="grid gap-3 rounded-xl border border-border/70 bg-muted/20 p-4">
            <p className="text-sm font-medium">Lisans Süresi</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="edit_license_start">Başlangıç</Label>
                <Input
                  id="edit_license_start"
                  type="date"
                  value={form.license_start}
                  onChange={(e) =>
                    updateField("license_start", e.target.value)
                  }
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit_license_end">Bitiş</Label>
                <Input
                  id="edit_license_end"
                  type="date"
                  value={form.license_end}
                  onChange={(e) => updateField("license_end", e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="grid gap-3 rounded-xl border border-border/70 bg-muted/20 p-4">
            <p className="text-sm font-medium">Müşteri Özelleştirme</p>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="edit_primary_color">Birincil Renk</Label>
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
                    id="edit_primary_color"
                    value={form.primary_color}
                    onChange={(e) =>
                      updateField("primary_color", e.target.value)
                    }
                  />
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="edit_secondary_color">İkincil Renk</Label>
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
                    id="edit_secondary_color"
                    value={form.secondary_color}
                    onChange={(e) =>
                      updateField("secondary_color", e.target.value)
                    }
                  />
                </div>
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="edit_instagram_url">Instagram Adresi</Label>
              <Input
                id="edit_instagram_url"
                type="url"
                placeholder="https://instagram.com/..."
                value={form.instagram_url}
                onChange={(e) => updateField("instagram_url", e.target.value)}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="edit_whatsapp_complaint_phone">
                WhatsApp Şikayet Hattı
              </Label>
              <Input
                id="edit_whatsapp_complaint_phone"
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
                    <Label htmlFor="edit_phone">Telefon Numarası</Label>
                    <Input
                      id="edit_phone"
                      type="tel"
                      value={form.phone}
                      onChange={(e) => updateField("phone", e.target.value)}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="edit_wifi_password">Wi-Fi Şifresi</Label>
                    <Input
                      id="edit_wifi_password"
                      value={form.wifi_password}
                      onChange={(e) =>
                        updateField("wifi_password", e.target.value)
                      }
                      autoComplete="off"
                    />
                  </div>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="edit_googleMapsUrl">
                    Google Maps Konum Linki
                  </Label>
                  <Input
                    id="edit_googleMapsUrl"
                    type="url"
                    placeholder="https://maps.app.goo.gl/..."
                    value={form.googleMapsUrl}
                    onChange={(e) =>
                      updateField("googleMapsUrl", e.target.value)
                    }
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="edit_description">Hakkında</Label>
                  <Input
                    id="edit_description"
                    value={form.description}
                    onChange={(e) =>
                      updateField("description", e.target.value)
                    }
                    placeholder="Restoran hakkında…"
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="edit_address">Adres</Label>
                  <Input
                    id="edit_address"
                    value={form.address}
                    onChange={(e) => updateField("address", e.target.value)}
                    placeholder="Adres…"
                  />
                </div>
              </>
            ) : (
              <>
                <LogoUploadField
                  slug={restaurant.slug}
                  value={form.logoUrl}
                  onChange={(url) => updateField("logoUrl", url)}
                  disabled={isPending}
                />
                <div className="grid gap-2">
                  <Label htmlFor="edit_yolTarifiUrl">Yol Tarifi URL</Label>
                  <Input
                    id="edit_yolTarifiUrl"
                    type="url"
                    value={form.yolTarifiUrl}
                    onChange={(e) =>
                      updateField("yolTarifiUrl", e.target.value)
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit_degerlendirmeUrl">
                    Değerlendirme URL
                  </Label>
                  <Input
                    id="edit_degerlendirmeUrl"
                    type="url"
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
              Kaydet
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
