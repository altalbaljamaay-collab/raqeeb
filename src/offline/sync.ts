import { supabase, isSupabaseReady } from '../supabase/client';
import type { SupabaseEventRow } from '../supabase/events';

const PENDING_KEY = 'raqeeb_pending_events';

type QueuedEvent = SupabaseEventRow & { _queued_at: number };

let syncInitialized = false;
let onFlushCallback: ((count: number) => void) | null = null;

export function queueEvent(event: SupabaseEventRow): void {
  try {
    const pending = JSON.parse(localStorage.getItem(PENDING_KEY) || '[]') as QueuedEvent[];
    pending.push({ ...event, _queued_at: Date.now() });
    localStorage.setItem(PENDING_KEY, JSON.stringify(pending.slice(-200)));
  } catch (err) {
    console.warn('تعذّر حفظ الحدث في قائمة الانتظار المحلية:', err);
  }
}

export function getPendingEventsCount(): number {
  try {
    const pending = JSON.parse(localStorage.getItem(PENDING_KEY) || '[]') as QueuedEvent[];
    return pending.length;
  } catch {
    return 0;
  }
}

export async function flushPendingEvents(): Promise<number> {
  if (!isSupabaseReady || !supabase || !navigator.onLine) return 0;

  let pending: QueuedEvent[] = [];
  try {
    pending = JSON.parse(localStorage.getItem(PENDING_KEY) || '[]') as QueuedEvent[];
  } catch {
    return 0;
  }
  if (pending.length === 0) return 0;

  const remaining: QueuedEvent[] = [];
  let syncedCount = 0;

  for (const ev of pending) {
    try {
      const { _queued_at, ...cleanEvent } = ev;
      void _queued_at;
      const { error } = await supabase.from('events').insert([cleanEvent]);
      if (error) throw error;
      syncedCount += 1;
    } catch (err) {
      console.warn('فشل مزامنة حدث:', err);
      remaining.push(ev);
    }
  }

  localStorage.setItem(PENDING_KEY, JSON.stringify(remaining));
  if (syncedCount > 0) {
    onFlushCallback?.(syncedCount);
  }
  return syncedCount;
}

export function initOfflineSync(onSynced?: (count: number) => void): () => void {
  onFlushCallback = onSynced ?? null;
  if (syncInitialized || typeof window === 'undefined') {
    return () => {};
  }
  syncInitialized = true;

  const handleOnline = () => {
    window.setTimeout(() => {
      flushPendingEvents().catch(() => {});
    }, 1000);
  };

  window.addEventListener('online', handleOnline);
  const timer = window.setInterval(() => {
    flushPendingEvents().catch(() => {});
  }, 60_000);

  return () => {
    syncInitialized = false;
    window.removeEventListener('online', handleOnline);
    window.clearInterval(timer);
  };
}
