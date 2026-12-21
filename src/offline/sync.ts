import { supabase, isSupabaseReady } from '../supabase/client';
import type { SupabaseEventRow } from '../supabase/events';

const PENDING_KEY = 'raqeeb_pending_events';

type QueuedEvent = SupabaseEventRow & { _queued_at: number };

let syncInitialized = false;
let familyGroupGetter: (() => string | null) | null = null;
let onFlushCallback: ((count: number) => void) | null = null;
let onPendingCallback: ((count: number) => void) | null = null;

function readQueue(): QueuedEvent[] {
  try {
    const raw = localStorage.getItem(PENDING_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as QueuedEvent[]) : [];
  } catch {
    return [];
  }
}

function writeQueue(queue: QueuedEvent[]): void {
  try {
    localStorage.setItem(PENDING_KEY, JSON.stringify(queue));
    onPendingCallback?.(queue.length);
  } catch (err) {
    console.warn('تعذّر تحديث قائمة الانتظار المحلية:', err);
  }
}

export function getPendingEventsCount(): number {
  return readQueue().length;
}

export function queueEvent(event: SupabaseEventRow): void {
  const pending = readQueue();
  pending.push({ ...event, _queued_at: Date.now() });
  writeQueue(pending);
}

export async function flushPendingEvents(
  getFamilyGroupId?: () => string | null
): Promise<number> {
  if (!isSupabaseReady || !supabase || !navigator.onLine) return 0;

  const pending = readQueue();
  if (pending.length === 0) return 0;

  const resolveFamilyId = getFamilyGroupId ?? familyGroupGetter;
  const fallbackFamilyId = resolveFamilyId?.() ?? null;

  const remaining: QueuedEvent[] = [];
  let syncedCount = 0;

  for (const ev of pending) {
    const { _queued_at, ...cleanEvent } = ev;
    void _queued_at;
    const finalFamilyId = cleanEvent.family_group_id || fallbackFamilyId;
    if (!finalFamilyId) {
      remaining.push(ev);
      continue;
    }

    try {
      const { error } = await supabase
        .from('events')
        .insert([{ ...cleanEvent, family_group_id: finalFamilyId }]);
      if (error) throw error;
      syncedCount += 1;
    } catch (err) {
      console.warn('فشل مزامنة حدث:', err);
      remaining.push(ev);
    }
  }

  writeQueue(remaining);
  if (syncedCount > 0) {
    onFlushCallback?.(syncedCount);
  }
  return syncedCount;
}

export function initOfflineSync(
  getFamilyGroupId: () => string | null,
  onSynced?: (count: number) => void,
  onPendingChange?: (count: number) => void
): () => void {
  familyGroupGetter = getFamilyGroupId;
  onFlushCallback = onSynced ?? null;
  onPendingCallback = onPendingChange ?? null;
  onPendingCallback?.(getPendingEventsCount());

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
    familyGroupGetter = null;
    onFlushCallback = null;
    onPendingCallback = null;
    window.removeEventListener('online', handleOnline);
    window.clearInterval(timer);
  };
}
