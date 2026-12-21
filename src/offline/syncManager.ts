import { localDb, type LocalPendingEvent } from '../db/localDb';
import { isSupabaseReady, supabase } from '../supabase/client';
import { uploadClip, uploadSnapshot } from '../supabase/storage';

export async function queueOfflineEvent(ev: LocalPendingEvent): Promise<void> {
  await localDb.pendingEvents.add(ev);
}

export async function getOfflineStats(): Promise<{ events: number; uploads: number }> {
  const [events, uploads] = await Promise.all([
    localDb.pendingEvents.count(),
    localDb.pendingUploads.count(),
  ]);
  return { events, uploads };
}

/** مزامنة الأحداث والملفات المعلّقة من Dexie إلى Supabase تلقائياً */
export async function syncAllOfflineData(
  familyGroupId?: string | null
): Promise<{ syncedEvents: number; syncedUploads: number }> {
  if (!isSupabaseReady || !supabase || !navigator.onLine) {
    return { syncedEvents: 0, syncedUploads: 0 };
  }

  let syncedEvents = 0;
  let syncedUploads = 0;

  const events = await localDb.pendingEvents.toArray();
  for (const ev of events) {
    const fg = ev.familyGroupId || familyGroupId;
    if (!fg || ev.id === undefined) continue;
    try {
      const { error } = await supabase.from('events').insert([{
        family_group_id: fg,
        camera_id: ev.cameraId ?? null,
        event_type: ev.eventType,
        details: ev.details,
        occurred_at: ev.occurredAt,
      }]);
      if (!error) {
        await localDb.pendingEvents.delete(ev.id);
        syncedEvents += 1;
      }
    } catch {
      // الاحتفاظ بالحدث لإعادة المحاولة لاحقاً
    }
  }

  const uploads = await localDb.pendingUploads.toArray();
  for (const up of uploads) {
    const fg = up.familyGroupId || familyGroupId;
    if (!fg || up.id === undefined) continue;
    try {
      if (up.bucket === 'raqeeb-snapshots') {
        await uploadSnapshot(fg, up.cameraId, up.blob);
      } else {
        await uploadClip(fg, up.cameraId, up.blob);
      }
      await localDb.pendingUploads.delete(up.id);
      syncedUploads += 1;
    } catch {
      // الاحتفاظ بالملف لإعادة المحاولة لاحقاً
    }
  }

  return { syncedEvents, syncedUploads };
}
