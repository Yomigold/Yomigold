import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

// Seeds (upserts) customer zero into `businesses` and reads the row back.
// Deliberately does NOT import ../config or ./client — seeding only needs
// Supabase credentials, and requiring WhatsApp/Anthropic/etc. secrets just
// to seed a business row would be an unrelated blocker.
//
// Per the blueprint's operating rules ("never invent business data"), this
// script refuses to guess monthly_fixed_costs / avg_plates_per_month. If
// they aren't supplied, it warns loudly and lets the schema defaults
// (0 / 1) through as visibly-unusable placeholders rather than silently
// treating them as real numbers.

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value || value.trim() === '') {
    throw new Error(`${key} is required to seed the business. Set it in plate-bot/.env.`);
  }
  return value;
}

async function seed() {
  const supabaseUrl = requireEnv('SUPABASE_URL');
  const serviceRoleKey = requireEnv('SUPABASE_SERVICE_ROLE_KEY');
  const name = requireEnv('BUSINESS_NAME');
  const whatsappNumber = requireEnv('PILOT_WHATSAPP_NUMBER');

  const monthlyFixedCostsRaw = process.env.BUSINESS_MONTHLY_FIXED_COSTS;
  const avgPlatesPerMonthRaw = process.env.BUSINESS_AVG_PLATES_PER_MONTH;

  if (!monthlyFixedCostsRaw || !avgPlatesPerMonthRaw) {
    console.warn(
      '\n⚠️  BUSINESS_MONTHLY_FIXED_COSTS and/or BUSINESS_AVG_PLATES_PER_MONTH are not set.\n' +
        '    This seed will NOT guess her real numbers. The row will fall back to the schema\n' +
        '    defaults (monthly_fixed_costs=0, avg_plates_per_month=1) — visible placeholders,\n' +
        '    not real figures. Every margin/breakeven-ROAS calculation will be wrong until you\n' +
        '    re-run `npm run seed` with her real numbers in these two env vars.\n',
    );
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const payload: Record<string, unknown> = {
    name,
    whatsapp_number: whatsappNumber,
  };
  if (monthlyFixedCostsRaw) payload.monthly_fixed_costs = Number(monthlyFixedCostsRaw);
  if (avgPlatesPerMonthRaw) payload.avg_plates_per_month = Number(avgPlatesPerMonthRaw);

  const { data: inserted, error: upsertError } = await supabase
    .from('businesses')
    .upsert(payload, { onConflict: 'whatsapp_number' })
    .select()
    .single();

  if (upsertError) throw upsertError;

  const { data: readBack, error: readError } = await supabase
    .from('businesses')
    .select('*')
    .eq('id', inserted.id)
    .single();

  if (readError) throw readError;

  console.log('Seeded business row (inserted, then read back):');
  console.log(readBack);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exitCode = 1;
});
