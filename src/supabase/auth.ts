import type { AuthChangeEvent, User } from '@supabase/supabase-js';
import { supabase, isSupabaseReady } from './client';

export async function signIn(email: string, password: string): Promise<User> {
  if (!isSupabaseReady || !supabase) {
    throw new Error('وضع Supabase غير مفعّل في ملف .env');
  }
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  if (!data.user) throw new Error('لم يتم إرجاع بيانات المستخدم');
  return data.user;
}

export async function signUp(email: string, password: string, displayName: string): Promise<User | null> {
  if (!isSupabaseReady || !supabase) {
    throw new Error('وضع Supabase غير مفعّل في ملف .env');
  }
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { display_name: displayName } },
  });
  if (error) throw error;
  return data.user;
}

export async function signOut(): Promise<void> {
  if (!isSupabaseReady || !supabase) return;
  await supabase.auth.signOut();
}

export async function getCurrentUser(): Promise<User | null> {
  if (!isSupabaseReady || !supabase) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error) return null;
  return data.user;
}

export function onAuthChange(
  callback: (event: AuthChangeEvent, user: User | null) => void
) {
  if (!isSupabaseReady || !supabase) {
    return { data: { subscription: { unsubscribe: () => {} } } };
  }
  return supabase.auth.onAuthStateChange((event, session) => {
    callback(event, session?.user ?? null);
  });
}
