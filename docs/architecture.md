# Architecture

Status: Phase 1 complete (project foundation). No backend exists yet -- see
`database.md` and `security.md` for what Phase 2/3 will add.

## Stack

- **React 19 + TypeScript** via Vite 8 (`@vitejs/plugin-react`)
- **Tailwind CSS 3** for styling, with a project-specific token set (see
  `tailwind.config.js`: `paper`/`ink`/`teal`/`gold`/`maroon`/`line`)
- **React Router 7** (`createBrowserRouter`) for routing
- **TanStack Query** for server state (Supabase reads/writes) -- not yet wired
  to any real queries; `QueryClientProvider` is in place in `src/main.tsx`
- **React Hook Form + Zod** (`@hookform/resolvers`) for forms and validation,
  installed but not yet used anywhere
- **Supabase** (`@supabase/supabase-js`) for Auth, Postgres, Storage, RLS --
  client created in `src/lib/supabase.ts`, but no Supabase project exists yet
- **lucide-react** for icons (note: this version ships no brand/logo icons --
  social links are plain text for now)

## Folder layout

```
src/
  assets/            static images/illustrations
  components/
    common/          shared, feature-agnostic UI (PagePlaceholder, etc.)
    layout/           Header, Footer, Layout (page shell)
    books/            book-specific UI (Phase 4+)
    forms/            shared form building blocks (Phase 4+)
  pages/
    public/           routes anyone can reach without logging in
    member/           routes behind member auth (Phase 3 adds the guard)
    admin/            routes behind admin auth (Phase 3 adds the guard)
  features/           one folder per domain (auth, catalog, inventory,
                       members, loans, donations, notices) -- empty until
                       their own phase; each will hold its Supabase queries,
                       types, and feature-specific components/hooks
  hooks/              shared hooks not tied to one feature
  lib/                low-level clients (supabase.ts)
  services/           cross-feature service helpers (empty for now)
  types/              shared TypeScript types (empty for now)
  utils/              generic helpers (empty for now)
  routes/             router configuration (index.tsx)
  styles/             reserved for any non-Tailwind CSS (empty for now)

supabase/
  migrations/         SQL migrations (Phase 2)
  functions/          Supabase Edge Functions, if any are needed later
  seed.sql            local dev seed data (Phase 2)

docs/                 this folder
```

The `@/` import alias points at `src/` (configured in both `vite.config.ts`
and `tsconfig.app.json`).

## Routing

All routes currently render under one shared `Layout` (`Header` + `Outlet` +
`Footer`). Member and admin routes are reachable without a login today --
Phase 3 adds real route guards once Supabase Auth exists. Every non-home
route is a `PagePlaceholder` stub naming the phase that will build it, so the
app is navigable end to end without claiming functionality that isn't there
yet.

## Design direction

Primary interface language is Bengali (`<html lang="bn">`); English appears
only where names/technical terms require it. Font stacks list a Latin face
first and a Bengali face second (`Fraunces`/`Tiro Bangla` for display,
`Archivo`/`Hind Siliguri` for body) so the browser picks the right glyphs per
script in mixed-language text without separate component variants. Palette
is a warm parchment background with deep-teal ink and a restrained
brass/gold accent -- deliberately avoiding the generic cream-background/
terracotta-accent and SaaS-card-grid defaults.
