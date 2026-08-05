# Plate Bot

WhatsApp-native profit bot for a single Nigerian food-seller (customer zero). No web frontend — the entire interface is a WhatsApp conversation. See the project blueprint for full scope; this README covers what's built so far (Phase 1: Foundation) and how to run it.

## Status

**Phase 1 — Foundation.** Config validation, DB schema, and seeding exist. Webhook I/O, parsing, the gate state machine, and reminders are not built yet — see the blueprint's phased build order.

## Env setup

```bash
cp .env.example .env
```

Fill in every variable under "App" in `.env.example` — `src/config.ts` fails fast at startup if any are missing. `DATABASE_URL` and the `BUSINESS_*` vars are only needed for the migration/seed scripts below, not for `npm run dev` itself.

```bash
npm install
```

## Migration

Applies `src/db/migrations/001_init.sql` directly to the Supabase Postgres database.

1. Set `DATABASE_URL` in `.env` (Supabase → Project Settings → Database → Connection string, URI form). This is separate from `SUPABASE_URL`/`SUPABASE_SERVICE_ROLE_KEY`, which the app itself uses via `@supabase/supabase-js`.
2. Run:

```bash
npm run migrate
```

Re-running is safe to attempt but the SQL uses plain `create table` (no `if not exists`) — it's meant to be applied once per fresh database. If you need to re-apply, drop the tables first or extend the migration rather than re-running blindly.

## Seeding customer zero

```bash
npm run seed
```

Requires `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `BUSINESS_NAME`, and `PILOT_WHATSAPP_NUMBER` in `.env`. Also **strongly** requires `BUSINESS_MONTHLY_FIXED_COSTS` and `BUSINESS_AVG_PLATES_PER_MONTH` — real figures from the business owner, not estimates. Per the blueprint's rules, this script will not guess them: if they're missing it seeds with the schema's placeholder defaults (`monthly_fixed_costs=0`, `avg_plates_per_month=1`) and prints a loud warning, because every margin and breakeven-ROAS calculation downstream is wrong until real numbers are in. Re-run `npm run seed` (it upserts on `whatsapp_number`) once you have them.

## Running the app

```bash
npm run dev
```

Boots an Express server on `PORT` (default `3000`) with a `GET /healthz` check. That's all Phase 1 does — no webhook, no cron yet.

## Swapping the transcription provider

Not applicable yet — voice transcription is built in a later phase (`parse/transcribe.ts`, benchmarked against at least two providers per the blueprint before one is committed to). This section will document the swap once that interface exists.
