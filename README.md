# Ibn Uthaymeen Dawah And Guidance Centre (IUDGC)

**Community Library & Blood Donor Network** is a Bengali-first web app being built for Ibn Uthaymeen Dawah And Guidance Centre (IUDGC), a community organization in Cumilla, Bangladesh.

## Why this project exists

The centre currently keeps library and blood donor information in spreadsheets. Spreadsheets are familiar and useful, but searching and maintaining them gets harder as the community grows. This project is intended to give visitors an easier way to find books and availability, and give staff a safer place to manage the collection and member information.

Behind each record is a person: a reader looking for a book, a volunteer caring for the collection, or someone willing to donate blood. The system is being designed around those needs. Public visitors should be able to find books without seeing borrower details, and donor information should only appear with consent.

This is a real project for a real community centre, not just a sample app. It is being developed and verified locally before any production launch. The builder is learning through the process with coding assistants, reviewing changes and testing each step.

## What works today

- Public book catalogue with title/author search, category filter, pagination, and copy availability counts.
- Public book detail pages with title, authors, category, publisher, language, and copy information.
- Phone-and-password authentication, member/admin route guards, and logout.
- Admin book tools to add, edit, archive, and restore titles; manage lookup values; and add physical copies with unique copy codes.
- Supabase database schema, row-level security, and local seed data. The database has 21 ordered migrations and has been verified against local Supabase.

## Still being built

- Admin member management screens, although secure account-creation and password-reset Edge Functions exist.
- Member dashboard, borrowing history, and donation views.
- Book issue/return workflows, donation entry, and fuller notice and donor management.
- Production hosting and a hosted Supabase deployment.

Features listed here as planned are not yet available in the live app.

## Technology

- React, TypeScript, Vite, and Tailwind CSS
- Supabase Auth, PostgreSQL, Edge Functions, and Row Level Security
- React Router, TanStack Query, React Hook Form, Zod, and Lucide

## Run locally

Install Node.js and Docker Desktop, then from this directory:

```powershell
npm.cmd install
npx.cmd supabase@latest start
```

Copy `.env.example` to `.env.local` and fill in the local Supabase URL and anon key shown by `npx.cmd supabase@latest status`. Then start the app:

```powershell
npm.cmd run dev
```

Useful checks:

```powershell
npm.cmd run build
npx.cmd oxlint
```

Never commit `.env.local`, service-role keys, passwords, or other secrets. The local Supabase database is for development and testing; it is not the production service.

## Project notes

- [Development progress](docs/progress.md)
- [Database design and verification](docs/database.md)
- [Security model](docs/security.md)
- [Architecture](docs/architecture.md)

## Contact

Ibn Uthaymeen Dawah And Guidance Centre (IUDGC)  
01878-434444  
Planet SR, Lift 6 (7th floor), Jill School Road, Kandirpar, Cumilla, Bangladesh

- [Facebook](https://www.facebook.com/iudawahcentre)
- [Instagram](https://www.instagram.com/iudawahcentre)
- [YouTube](https://www.youtube.com/@IbnUthaymeenDawahCentre)
