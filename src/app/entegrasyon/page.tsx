"use client";

import Link from "next/link";
import { ArrowLeft, Copy, Download, FileArchive, Info } from "lucide-react";
import { toast } from "sonner";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ENIAC_QR_SQL,
  ENTEGRASYON_ZIP_URL,
} from "@/lib/integration-sql";
import { cn } from "@/lib/utils";

export default function EntegrasyonPage() {
  async function copySql() {
    try {
      await navigator.clipboard.writeText(ENIAC_QR_SQL);
      toast.success("SQL komutu kopyalandı.");
    } catch {
      toast.error("Kopyalanamadı.");
    }
  }

  return (
    <div className="min-h-screen">
      <DashboardHeader />

      <main className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Entegrasyon Dosyası
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
              ENİAC QR Entegrasyonu
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              ObsidiyenSync paketini indirin ve SQL Server tarafında aşağıdaki
              kurulum komutunu çalıştırın.
            </p>
          </div>
          <Link
            href="/"
            className={cn(
              buttonVariants({ variant: "outline" }),
              "w-full sm:w-auto"
            )}
          >
            <ArrowLeft className="size-4" />
            Panele Dön
          </Link>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <FileArchive className="size-5 text-primary" />
              Dosya İndir
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="font-medium">ENIAC-QR-ENTEGRASYONU.zip</p>
              <p className="mt-1 text-sm text-muted-foreground">
                ObsidiyenSync.exe ve yapılandırma dosyalarını içerir.
              </p>
            </div>
            <a
              href={ENTEGRASYON_ZIP_URL}
              download
              className={cn(buttonVariants(), "w-full shrink-0 sm:w-auto")}
            >
              <Download className="size-4" />
              Dosyayı İndir
            </a>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Info className="size-5 text-primary" />
              Bilgilendirme · SQL Komutu
            </CardTitle>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full sm:w-auto"
              onClick={copySql}
            >
              <Copy className="size-3.5" />
              SQL Kopyala
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              İlk satırdaki veritabanı adını müşteri ortamına göre güncelleyin
              (`USE [ENIACBILISIM]`).
            </p>
            <pre className="max-h-[480px] overflow-auto rounded-xl border border-border bg-muted/40 p-4 font-mono text-xs leading-relaxed break-words whitespace-pre-wrap text-foreground">
              {ENIAC_QR_SQL}
            </pre>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
