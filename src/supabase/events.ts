import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase, isSupabaseReady } from './client';
import { queueEvent } from '../offline/sync';

export interface SupabaseEventRow {
  id?: string;
  family_group_id: string;
  camera_id?: string | null;
  event_type: 'motion' | 'recording' | 'snapshot' | 'connection' | 'offline';
  details: string;
  storage_path?: string | null;
  file_size_bytes?: number | null;
  file_mime_type?: string | null;
  occurred_at?: string;
  metadata?: Record<string, unknown>;
}

export async function addEvent(event: SupabaseEventRow): Promise<SupabaseEventRow> {
  if (!isSupabaseReady || !supabase || !navigator.onLine) {
    queueEvent(event);
    return event;
  }
  try {
    const { data, error } = await supabase
      .from('events')
      .insert([event])
      .select()
      .single();
    if (error) throw error;
    return data as SupabaseEventRow;
  } catch (err) {
    queueEvent(event);
    throw err;
  }
}

export async function getEvents(familyGroupId: string, limit = 50): Promise<SupabaseEventRow[]> {
  if (!isSupabaseReady || !supabase) return [];
  const { data, error } = await supabase
    .from('events')
    .select('*')
    .eq('family_group_id', familyGroupId)
    .order('occurred_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as SupabaseEventRow[];
}

export function subscribeToNewEvents(
  familyGroupId: string,
  onEvent: (event: SupabaseEventRow) => void
): RealtimeChannel | null {
  if (!isSupabaseReady || !supabase) return null;
  return supabase
    .channel(`family:${familyGroupId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'events',
        filter: `family_group_id=eq.${familyGroupId}`,
      },
      (payload) => onEvent(payload.new as SupabaseEventRow)
    )
    .subscribe();
}
