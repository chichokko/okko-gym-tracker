import { createClient } from '@supabase/supabase-js';



const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const rawSupabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const hasSecretSupabaseKey = Boolean(rawSupabaseKey?.startsWith('sb_secret_'));
const supabaseKey = hasSecretSupabaseKey ? '' : rawSupabaseKey;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

if (hasSecretSupabaseKey) {
  console.error(
    'Forbidden use of secret API key in browser: VITE_SUPABASE_ANON_KEY must use a publishable/anon key (sb_publishable_...), never a secret key (sb_secret_...).'
  );
} else if (!isSupabaseConfigured) {
  console.warn(
    'Missing Supabase environment variables (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY). Running with placeholder client until configured.'
  );
}

// @supabase/supabase-js throws synchronously if URL or key is empty,
// which crashes the app before rendering. Use valid placeholders when unset.
export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseKey || 'placeholder-anon-key'
);