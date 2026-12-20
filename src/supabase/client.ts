import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { useSupabase } from '../config';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? '';
const supabaseKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ?? '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseKey &&
  !supabaseUrl.includes('YOUR_PROJECT') &&
  !supabaseKey.includes('YOUR_SUPABASE')
);

export const isSupabaseReady = useSupabase && isSupabaseConfigured;

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
      realtime: {
        params: { eventsPerSecond: 10 },
      },
    })
  : null;

if (useSupabase && !isSupabaseConfigured) {
  console.warn('مفاتيح Supabase مفقودة في .env — سيتم التشغيل في الوضع التجريبي المحلي.');
}
