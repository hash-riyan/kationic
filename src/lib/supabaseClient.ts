import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured: boolean = Boolean(
  url && anonKey && url.startsWith('http') && anonKey.length > 20,
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url!, anonKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export async function sbSignIn(email: string, password: string): Promise<string | null> {
  if (!supabase) return 'Supabase is not configured on this device.';
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  return error ? error.message : null;
}

export async function sbSignUp(email: string, password: string): Promise<string | null> {
  if (!supabase) return 'Supabase is not configured on this device.';
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) return error.message;
  if (data.user && !data.session) {
    return 'CONFIRM_EMAIL';
  }
  return null;
}

export async function sbSignOut(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}
