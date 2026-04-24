# Nexo

## Overview

Nexo is a mobile-first, dark-themed Spotify-style web app for sharing Audio Series, Comics, Short Videos, and Long Videos. It's built as a pnpm monorepo with three artifacts:

- **artifacts/api-server** — Express 5 API with Clerk auth, Drizzle ORM, Postgres, Object Storage routes, and per-route validation via shared Zod schemas.
- **artifacts/nexo** — React + Vite web frontend (PWA-ready) wired to the API via the generated Orval client.
- **artifacts/mockup-sandbox** — Component preview server (not used in production).

## Tech stack

- TypeScript everywhere (project references)
- React 18 + Vite, Tailwind v4, Wouter routing
- Clerk authentication via `@clerk/react` v6 (with the AI Integrations Clerk proxy)
- Postgres + Drizzle ORM
- Replit Object Storage for media + thumbnails
- TanStack Query for caching
- Lucide icons + Inter font; `rose → fuchsia` gradient on `zinc-950` background

## Frontend structure (artifacts/nexo)

- `src/App.tsx` — ClerkProvider + Wouter routes. Signed-out root shows the Landing page; signed-in root shows the AppShell with Home.
- `src/components/AppShell.tsx` — Mobile bottom nav + desktop sidebar; the center "+" Upload button is a gradient FAB.
- `src/components/ContentCard.tsx`, `ContentGrid.tsx` — Reusable cards with type/age badges and dedupe.
- Pages: `Landing`, `Home`, `Explore`, `Upload`, `Notifications`, `Profile`, `UserProfile`, `ContentDetail`, `Watch`, `Shorts`.
- `src/lib/media.ts` — `objectUrl()`, `dedupeById()`, `formatDuration()`, `formatCount()`, `timeAgo()`.
- `Watch.tsx` — Renders Audio, Video, or Comic player with an age-gate modal for 18+ content. Watch position is throttled and persisted every 5s using `deltaSec` increments.
- `Shorts.tsx` — Vertical snap-scroll feed with autoplay-on-visible.
- `public/logo.svg`, `public/manifest.webmanifest` — Brand mark + PWA manifest.

## Content types (API enum)

- `audio` — Audio Series
- `short` — Short videos
- `long` — Long videos
- `comic` — Comics (paged)

## Backend structure (artifacts/api-server)

- `src/lib/auth.ts` — `requireUserId`, `getOptionalUserId`, `ensureUser`, `strParam` helpers (Express 5 `req.params` typing fix).
- Routes: `/api/me`, `/api/users/:id`, `/api/users/:id/uploads`, `/api/content`, `/api/content/:id`, `/api/content/:id/comments`, `/api/content/:id/like`, `/api/users/:id/follow`, `/api/content/:id/watch`, `/api/me/watch-time`, `/api/storage/*`.
- All write routes require auth via Clerk middleware; reads are public.

## Decisions / conventions

- Web auth is cookie-based (same-origin). Do **not** call `setAuthTokenGetter` on the web client.
- All `Link` paths are root-relative; Wouter is configured with `base={import.meta.env.BASE_URL}`.
- All `objectUrl()` references go through `${BASE_URL}/api/storage<path>` so they work behind the artifact's path prefix.
- The Clerk SignIn/SignUp components use `routing="path"` with the full base-prefixed path.
- Tailwind v4 is configured with `tailwindcss({ optimize: false })` in vite.config to bypass an upstream Lightning CSS issue.

## Environment

Provided by Replit:
- `DATABASE_URL`, `SESSION_SECRET`
- `DEFAULT_OBJECT_STORAGE_BUCKET_ID`, `PRIVATE_OBJECT_DIR`, `PUBLIC_OBJECT_SEARCH_PATHS`
- `VITE_CLERK_PUBLISHABLE_KEY`, `VITE_CLERK_PROXY_URL` (frontend), `CLERK_SECRET_KEY` (backend)

## Workflows

- `artifacts/api-server: API Server` — `pnpm --filter @workspace/api-server run dev`
- `artifacts/nexo: web` — `pnpm --filter @workspace/nexo run dev`
- `artifacts/mockup-sandbox: Component Preview Server` — `pnpm --filter @workspace/mockup-sandbox run dev`
