# Community Islamic Library & Dawah Center

Web app for a community Islamic library/dawah center -- public catalog,
member dashboard, and admin panel. See `docs/architecture.md` for the stack
and folder layout, `docs/progress.md` for current build status, and
`docs/database.md` / `docs/security.md` for the planned schema and RLS
rules (not yet implemented).

## Getting started

```bash
npm install
cp .env.example .env.local   # then fill in your Supabase project's URL and anon key
npm run dev
```

Other scripts:

```bash
npm run build     # type-check (tsc -b) and build for production
npm run preview   # preview the production build locally
npm run lint      # oxlint
```

## Status

Phase 1 (project foundation) is complete. There is no Supabase project, no
database schema, and no authentication yet -- every route beyond the
homepage is a placeholder naming the phase that will build it. See
`docs/progress.md` for the full phase-by-phase plan and what's done so far.
