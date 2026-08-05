import 'dotenv/config';

// Fail-fast environment validation. This module throws on import if any
// required variable is missing, per the blueprint's operating rules
// (secrets in env vars, never a silent placeholder reaching production).
//
// Note: db/migrate.ts and db/seed.ts deliberately do NOT import this module.
// Both need only a slice of these vars (Supabase / DATABASE_URL), and
// requiring WhatsApp/Anthropic/etc. secrets just to run a migration or a
// seed would be an unrelated blocker.

const REQUIRED_KEYS = [
  'SUPABASE_URL',
  'SUPABASE_SERVICE_ROLE_KEY',
  'ANTHROPIC_API_KEY',
  'WHATSAPP_TOKEN',
  'WHATSAPP_PHONE_NUMBER_ID',
  'WHATSAPP_VERIFY_TOKEN',
  'WHATSAPP_APP_SECRET',
  'TRANSCRIPTION_API_KEY',
  'AFRICASTALKING_USERNAME',
  'AFRICASTALKING_API_KEY',
  'PILOT_WHATSAPP_NUMBER',
  'OWNER_WHATSAPP_NUMBER',
] as const;

type RequiredKey = (typeof REQUIRED_KEYS)[number];

export interface Config extends Record<RequiredKey, string> {
  TZ: string;
  LOG_LEVEL: string;
  PORT: number;
}

function loadConfig(): Config {
  const missing = REQUIRED_KEYS.filter((key) => {
    const value = process.env[key];
    return value === undefined || value.trim() === '';
  });

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variable(s): ${missing.join(', ')}.\n` +
        'Copy plate-bot/.env.example to plate-bot/.env and fill these in before starting Plate Bot.',
    );
  }

  const values = Object.fromEntries(
    REQUIRED_KEYS.map((key) => [key, process.env[key] as string]),
  ) as Record<RequiredKey, string>;

  return {
    ...values,
    TZ: process.env.TZ ?? 'Africa/Lagos',
    LOG_LEVEL: process.env.LOG_LEVEL ?? 'info',
    PORT: Number(process.env.PORT ?? 3000),
  };
}

export const config: Config = loadConfig();
