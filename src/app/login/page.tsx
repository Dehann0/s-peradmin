"use client";

import { FormEvent, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Loader2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const eTrim = email.trim();
    if (!eTrim || !password) {
      setError("E-posta ve şifre alanlarını doldurun.");
      return;
    }

    setPending(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: eTrim, password }),
      });
      const json = (await res.json()) as {
        success?: boolean;
        error?: string;
      };

      if (!res.ok || !json.success) {
        setError(json.error || "Hatalı e-posta veya şifre girdiniz!");
        return;
      }

      router.replace("/");
      router.refresh();
    } catch {
      setError("Bağlantı hatası. Tekrar deneyin.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(61,214,198,0.14),_transparent_55%),radial-gradient(ellipse_at_bottom,_rgba(20,40,55,0.9),_#070b10)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.08) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />

      <div className="relative z-10 w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-4 relative size-20 overflow-hidden rounded-full border border-border/70 bg-white shadow-[0_0_40px_rgba(61,214,198,0.2)]">
            <Image
              src="/eniaclogo.png"
              alt="ENIAC ERP 12"
              width={80}
              height={80}
              className="size-full object-cover"
              priority
            />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">
            eniac bilişim qr sistemi
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Super Admin · Güvenli giriş
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-border/80 bg-card/80 p-6 shadow-2xl backdrop-blur-xl sm:p-8"
        >
          <div className="mb-6 flex items-center gap-2 text-sm text-muted-foreground">
            <Lock className="size-4 text-primary" />
            Yetkili operatör girişi
          </div>

          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="email">E-posta</Label>
              <Input
                id="email"
                type="email"
                autoComplete="username"
                placeholder="ornek@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={pending}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="password">Şifre</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={pending}
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-destructive/40 bg-destructive/15 px-3 py-2.5 text-sm font-medium text-destructive"
              >
                {error}
              </div>
            )}

            <Button type="submit" className="mt-1 w-full" disabled={pending}>
              {pending && <Loader2 className="size-4 animate-spin" />}
              Giriş Yap
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
