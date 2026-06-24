# Flowgenix

**AI automation for teams that move fast.** A production-ready landing page with a serverless email waitlist.

Flowgenix deploys AI agents that handle repetitive work — data entry, follow-ups, reporting, lead routing — end to end. This repo is the marketing site + waitlist that collects early-access signups.

## What's inside

```
index.html          Landing page (hero, features, how-it-works, FAQ, CTA)
styles.css          Brand styling (dark theme, gradient accents)
script.js           Waitlist form handling + live signup count
favicon.svg / og.svg Brand assets (icon + social share card)
api/waitlist.js     Serverless endpoint: collects + dedupes signups, returns count
api/admin/export.js Serverless endpoint: export signups as JSON or CSV (token-protected)
vercel.json         Static hosting + security headers config
```

No build step. Pure static front end + Vercel serverless functions.

## How the waitlist works

- The form POSTs `{ email }` to `/api/waitlist`.
- The function validates, de-duplicates (a Redis set), stores metadata, and returns the new total.
- The hero shows a live signup count via `GET /api/waitlist`.
- Storage is **Upstash Redis** — owned entirely by you.

### One-time setup to persist signups

1. Deploy to Vercel (see below).
2. In the Vercel dashboard → your project → **Storage** → create / connect an **Upstash Redis** (or KV) store, and link it to the project.
   This auto-injects `KV_REST_API_URL` and `KV_REST_API_TOKEN`.
3. Redeploy. Signups now persist.

> Before a store is connected, the form still works in preview — signups are accepted and logged but not persisted. Connect a store before launch.

### Exporting your signups

Set an `ADMIN_TOKEN` env var in Vercel, then:

```
GET /api/admin/export?token=YOUR_TOKEN              # JSON
GET /api/admin/export?token=YOUR_TOKEN&format=csv   # CSV download
```

## Deploy

**Vercel (recommended):**

```bash
npm i -g vercel
vercel          # preview
vercel --prod   # production
```

Or connect this GitHub repo in the Vercel dashboard for automatic deploys on push.

## Local development

```bash
npm i -g vercel
vercel dev      # runs the static site + serverless functions at localhost:3000
```

To test persistence locally, add `.env.local` with `KV_REST_API_URL` and `KV_REST_API_TOKEN` from your Upstash store.

## Customizing the brand

- **Copy / headlines:** edit `index.html`.
- **Colors:** the `--brand`, `--brand-2`, and `--grad` variables at the top of `styles.css`.
- **Name / logo:** the inline SVG `brand-mark` in `index.html` and the `favicon.svg` / `og.svg` assets.
