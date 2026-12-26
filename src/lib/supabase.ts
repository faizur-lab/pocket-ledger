import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(url && anonKey);

// createClient throws on an empty URL, so use a placeholder until .env is filled in.
// The login screen checks isSupabaseConfigured and shows a notice instead of calling it.
export const supabase = createClient(url || 'http://localhost', anonKey || 'missing-key', {
  auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true },
});
