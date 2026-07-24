# Bilişimci Panel — Super Admin

Central license and orchestration hub for the multi-tenant QR Menu SaaS.
Connects to the **Master Central Supabase** project and manages the `businesses` registry.

## Features

- Restaurant list with license status and countdown
- Add / edit restaurant (name, slug, tenant Supabase URL + anon key, license end date)
- Master kill-switch (`is_active`) to lock/unlock live QR menus
- License alerts for expired or ≤15-day windows
- Client-side QR generator + PNG download (`https://grandera.menu/{slug}`)

## Setup

1. Copy env file and fill Master Supabase credentials:

```bash
cp .env.example .env.local
```

2. Ensure the `businesses` table exists (see `supabase/schema.sql`).

3. Install & run:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Master Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Master anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Recommended for server-side admin CRUD |
| `NEXT_PUBLIC_MENU_BASE_URL` | QR base URL (default `https://grandera.menu`) |

## Stack

Next.js (App Router) · Tailwind CSS · Shadcn-style UI · Supabase · qrcode.react · date-fns · Sonner
