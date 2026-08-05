import { createClient } from '@supabase/supabase-js';
import { config } from '../config.js';

// Server-side client using the service role key. Never expose this key or
// this client to anything client-facing — there is no web frontend in v1,
// so this should only ever be imported from server-side code (routes, jobs).
export const supabase = createClient(config.SUPABASE_URL, config.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
