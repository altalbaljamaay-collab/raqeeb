export const MODE = (import.meta.env.VITE_MODE as 'supabase' | 'demo') || 'demo';
export const useSupabase = MODE === 'supabase';
