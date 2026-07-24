"use client";

import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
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
import { createBusiness, updateBusiness } from "@/app/actions/businesses";
import type { Business, BusinessFormValues } from "@/types/business";
import { slugify } from "@/lib/utils";

type BusinessFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  business?: Business | null;
};

const emptyForm: BusinessFormValues = {
  restaurant_name: "",
  slug: "",
  client_supabase_url: "",
  client_supabase_anon_key: "",
  license_end_date: "",
};

function toDateInputValue(iso: string) {
  try {
    return new Date(iso).toISOString().slice(0, 10);
  } catch {
    return "";
  }
}

export function BusinessFormDialog({
  open,
  onOpenChange,
  business,
}: BusinessFormDialogProps) {
  const isEdit = Boolean(business);
  const [form, setForm] = useState<BusinessFormValues>(emptyForm);
  const [slugTouched, setSlugTouched] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!open) return;

    if (business) {
      setForm({
        restaurant_name: business.restaurant_name,
        slug: business.slug,
        client_supabase_url: business.client_supabase_url,
        client_supabase_anon_key: business.client_supabase_anon_key,
        license_end_date: toDateInputValue(business.license_end_date),
      });
      setSlugTouched(true);
    } else {
      setForm(emptyForm);
      setSlugTouched(false);
    }
  }, [open, business]);

  function updateField<K extends keyof BusinessFormValues>(
    key: K,
    value: BusinessFormValues[K]
  ) {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === "restaurant_name" && !slugTouched && !isEdit) {
        next.slug = slugify(String(value));
      }
      return next;
    });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    startTransition(async () => {
      const result = isEdit && business
        ? await updateBusiness(business.id, form)
        : await createBusiness(form);

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success(
        isEdit ? "Restaurant updated successfully." : "Restaurant registered."
      );
      onOpenChange(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Edit Restaurant" : "Register Restaurant"}
          </DialogTitle>
          <DialogDescription>
            Connect a tenant Supabase project and set the license window for
            this restaurant.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="restaurant_name">Restaurant Name</Label>
            <Input
              id="restaurant_name"
              placeholder="Ağrı Et Evi"
              value={form.restaurant_name}
              onChange={(e) => updateField("restaurant_name", e.target.value)}
              required
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="slug">Slug</Label>
            <Input
              id="slug"
              placeholder="agri-et-evi"
              value={form.slug}
              onChange={(e) => {
                setSlugTouched(true);
                updateField("slug", e.target.value.toLowerCase());
              }}
              required
            />
            <p className="text-xs text-muted-foreground">
              Public menu URL: grandera.menu/{form.slug || "slug"}
            </p>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="client_supabase_url">Client Supabase URL</Label>
            <Input
              id="client_supabase_url"
              placeholder="https://xxxx.supabase.co"
              value={form.client_supabase_url}
              onChange={(e) =>
                updateField("client_supabase_url", e.target.value)
              }
              required
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="client_supabase_anon_key">
              Client Supabase Anon Key
            </Label>
            <Input
              id="client_supabase_anon_key"
              type="password"
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
              value={form.client_supabase_anon_key}
              onChange={(e) =>
                updateField("client_supabase_anon_key", e.target.value)
              }
              required
              autoComplete="off"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="license_end_date">License End Date</Label>
            <Input
              id="license_end_date"
              type="date"
              value={form.license_end_date}
              onChange={(e) =>
                updateField("license_end_date", e.target.value)
              }
              required
              className="[color-scheme:dark]"
            />
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="size-4 animate-spin" />}
              {isEdit ? "Save Changes" : "Register"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
