import { supabase, isSupabaseReady } from './client';

export async function uploadSnapshot(
  familyGroupId: string,
  cameraId: string,
  blob: Blob
): Promise<{ path: string; size: number }> {
  if (!isSupabaseReady || !supabase) {
    throw new Error('وضع Supabase غير مفعّل');
  }
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const path = `${familyGroupId}/${cameraId}/snapshot-${timestamp}.png`;

  const { data, error } = await supabase.storage
    .from('raqeeb-snapshots')
    .upload(path, blob, { contentType: 'image/png' });
  if (error) throw error;
  return { path: data.path, size: blob.size };
}

export async function uploadClip(
  familyGroupId: string,
  cameraId: string,
  blob: Blob
): Promise<{ path: string; size: number }> {
  if (!isSupabaseReady || !supabase) {
    throw new Error('وضع Supabase غير مفعّل');
  }
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const path = `${familyGroupId}/${cameraId}/clip-${timestamp}.webm`;

  const { data, error } = await supabase.storage
    .from('raqeeb-clips')
    .upload(path, blob, { contentType: 'video/webm' });
  if (error) throw error;
  return { path: data.path, size: blob.size };
}

export async function getSignedUrl(bucket: 'raqeeb-snapshots' | 'raqeeb-clips', path: string): Promise<string> {
  if (!isSupabaseReady || !supabase) {
    throw new Error('وضع Supabase غير مفعّل');
  }
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, 3600);
  if (error) throw error;
  return data.signedUrl;
}
