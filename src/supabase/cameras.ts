import { supabase, isSupabaseReady } from './client';

export interface SupabaseCameraRow {
  id?: string;
  family_group_id: string;
  name: string;
  location?: string | null;
  owner_user_id?: string | null;
  whep_path?: string | null;
  camera_type?: 'phone' | 'ip' | 'simulated' | 'device';
  is_active?: boolean;
  last_heartbeat?: string | null;
  signal_strength?: number;
  created_at?: string;
}

export async function getCameras(familyGroupId: string): Promise<SupabaseCameraRow[]> {
  if (!isSupabaseReady || !supabase) return [];
  const { data, error } = await supabase
    .from('cameras')
    .select('*')
    .eq('family_group_id', familyGroupId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as SupabaseCameraRow[];
}

export async function addCamera(camera: SupabaseCameraRow): Promise<SupabaseCameraRow> {
  if (!isSupabaseReady || !supabase) {
    throw new Error('وضع Supabase غير مفعّل');
  }

  // التحقق من حدود الخطة
  const { data: sub } = await supabase
    .from('subscriptions')
    .select('plan_id, subscription_plans(max_cameras)')
    .eq('family_group_id', camera.family_group_id)
    .maybeSingle();

  const { count } = await supabase
    .from('cameras')
    .select('*', { count: 'exact', head: true })
    .eq('family_group_id', camera.family_group_id);

  const planJoin = sub?.subscription_plans as { max_cameras?: number } | Array<{ max_cameras?: number }> | null;
  const maxCameras = Array.isArray(planJoin) ? planJoin[0]?.max_cameras : planJoin?.max_cameras;

  if (typeof maxCameras === 'number' && typeof count === 'number' && count >= maxCameras) {
    throw new Error(`تجاوزت الحد المسموح (${maxCameras} كاميرا)`);
  }

  const { data, error } = await supabase
    .from('cameras')
    .insert([camera])
    .select()
    .single();
  if (error) throw error;
  return data as SupabaseCameraRow;
}

export async function deleteCamera(cameraId: string): Promise<void> {
  if (!isSupabaseReady || !supabase) return;
  const { error } = await supabase.from('cameras').delete().eq('id', cameraId);
  if (error) throw error;
}

export async function heartbeat(cameraId: string): Promise<void> {
  if (!isSupabaseReady || !supabase) return;
  await supabase
    .from('cameras')
    .update({ last_heartbeat: new Date().toISOString() })
    .eq('id', cameraId);
}
