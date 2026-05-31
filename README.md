# Wedding Planner

Personal wedding-planning app — venues, budget, vendors, to-do, inspiration board, seating chart, guest list, menu, playlist, gifts. Warm pastel design, guided onboarding. One shared wedding for the couple, with email/password login.

## Stack

**Frontend** (`/`, `src/`)
- Vite + React 18 + TypeScript (strict)
- React Router v6 for navigation
- ESLint (flat config) + Prettier

**Backend** — [Supabase](https://supabase.com)
- Postgres for data (one shared wedding "world")
- Supabase Auth for email/password login
- Row-level security: any authenticated user has full access; access is controlled by who has a login

**Data access layer**
- `WeddingRepository` interface hides the backend from all UI code
- Active impl: `supabaseRepository` → talks directly to Supabase from the browser
- The browser uses the Supabase **anon** key; it's safe to ship because RLS + auth gate everything

> The original `server/` (Express + SQLite) is kept for reference/local-only use, but is no longer part of the app. The frontend talks straight to Supabase.

## Local development

1. Install deps: `npm install`
2. Create `.env.local` from [.env.example](.env.example) and fill in your Supabase URL + anon key.
3. `npm run dev` → http://localhost:5173

On first visit you'll be asked to **sign in** (create the user in Supabase first — see below), then the **onboarding wizard** captures names, date, venue city, ceremonies, and budget. On finish it seeds a default colour palette and lands you on the Overview.

## Deploying (Supabase + Vercel)

### 1. Set up Supabase (~5 min)
1. Create a project at [supabase.com](https://supabase.com).
2. **SQL Editor → New query** → paste [supabase/schema.sql](supabase/schema.sql) → **Run**. This creates the tables + row-level-security policies.
3. **Authentication → Providers → Email**: keep email enabled. Turn **off** "Allow new users to sign up" (Authentication → Settings) so only you control who gets in.
4. **Authentication → Users → Add user** → create a login for you and one for your partner (set a password; you can leave "Auto Confirm" on).
5. **Project Settings → API**: copy the **Project URL** and the **anon public** key — you'll need these next.

### 2. Deploy to Vercel (~5 min)
1. Push this repo to GitHub.
2. In [vercel.com](https://vercel.com), **Add New → Project** → import the repo. Vercel auto-detects Vite (settings come from [vercel.json](vercel.json)).
3. Add two **Environment Variables**:
   - `VITE_SUPABASE_URL` = your Project URL
   - `VITE_SUPABASE_ANON_KEY` = your anon public key
4. **Deploy.** Open the URL, sign in with one of the accounts you created, and complete onboarding.

Both of you sign in with your own accounts and edit the same shared wedding. To reset everything, use the reset action in Settings (it clears all data and the onboarding flag).

## Scripts

```bash
npm run dev          # vite dev server (port 5173)
npm run build        # tsc + vite build → dist/  (what Vercel runs)
npm run preview      # serve the built app locally
npm run typecheck
npm run lint
npm run format
```

## Layout

```
.
├── index.html
├── vite.config.ts
├── vercel.json            # Vercel build + SPA rewrite config
├── .env.example           # Supabase env vars
├── supabase/
│   └── schema.sql         # tables + RLS — run once in Supabase
└── src/
    ├── App.tsx            # gates wizard vs. app on `onboarded`
    ├── main.tsx           # AuthProvider → AuthGate → WeddingProvider → App
    ├── data/
    │   ├── types.ts            # shared domain types
    │   ├── repository.ts       # WeddingRepository interface
    │   ├── supabaseClient.ts   # Supabase client (reads env vars)
    │   ├── supabaseRepository.ts  # active repo
    │   ├── httpRepository.ts   # legacy Express/SQLite impl (unused)
    │   └── index.ts            # active repo export
    ├── hooks/
    │   ├── AuthContext.ts, AuthProvider.tsx, useAuth.ts
    │   ├── WeddingContext.ts, WeddingProvider.tsx, useWedding.ts
    │   ├── useTweaks.ts, useConfirm.tsx
    ├── components/        # AuthGate, LoginScreen, Modal, Icon, TopNav, …
    └── pages/            # Onboarding + Overview/Venues/Budget/… pages
```

## Data model

A single shared wedding. Each collection is a Postgres table `wp_<key>` of `(id, seq, data jsonb)` where `data` is the full item; scalar settings (`couple`, `budgetTotal`, `onboarded`) live in `wp_settings` as key/value JSON. Storing items as JSONB keeps the schema stable as the domain model evolves — no migrations for new fields.

## Swapping backends

All UI goes through [`WeddingRepository`](src/data/repository.ts). To change backends, implement that interface and change one export in [src/data/index.ts](src/data/index.ts). Nothing else in the frontend changes.
