# Bilişimci Panel — Hibrit Super Admin

İki ayrı Supabase motorunu (Manuel SaaS + Entegrasyonlu ERP12) aynı panelden yönetir.

## Güvenlik

- Canlı tablolara **DROP / ALTER yapılmaz**
- Yalnızca `restaurant_settings`, `admin_businesses` ve `auth.users` üzerinde güvenli SELECT / INSERT / UPDATE (`is_active`)
- C# fırın/kasa bot tablolarına dokunulmaz

## Ortam değişkenleri

```bash
cp .env.example .env.local
```

| Değişken | Motor |
|---|---|
| `MANUAL_SUPABASE_URL` + `MANUAL_SUPABASE_SERVICE_ROLE` | Manuel SaaS |
| `INTEGRATED_SUPABASE_URL` + `INTEGRATED_SUPABASE_SERVICE_ROLE` | Entegrasyonlu ERP12 |

## Çalıştırma

```bash
npm install
npm run dev
```

## Özellikler

- Sekmeli dükkan listesi (Manuel / Entegrasyonlu)
- Lisans kill-switch (`restaurant_settings.is_active`)
- Add Restaurant → `auth.admin.createUser` + `restaurant_settings` + `admin_businesses`
- QR: Manuel → `https://qr.erp12van.com/[slug]` · Entegre → `https://menu.erp12van.com/[slug]`
