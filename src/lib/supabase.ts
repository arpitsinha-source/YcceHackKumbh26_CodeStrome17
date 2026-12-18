import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { APP_ENV, isSupabaseConfigured } from '@/config/env';

let client: SupabaseClient | null = null;

/**
 * Returns the singleton Supabase client ONLY when VITE_SUPABASE_PUBLISHABLE_KEY
 * is genuinely configured. Never exposes or accepts a service-role key.
 */
export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  if (!client) {
    client = createClient(APP_ENV.supabaseUrl, APP_ENV.supabasePublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'campusflow_ycce_auth',
      },
      realtime: {
        params: { eventsPerSecond: 10 },
      },
    });
  }
  return client;
}

export function getSupabaseConfigError(): string | null {
  if (isSupabaseConfigured) return null;
  return `Supabase publishable key is not configured yet for ${APP_ENV.supabaseUrl}. Set VITE_SUPABASE_PUBLISHABLE_KEY in .env.local.`;
}
