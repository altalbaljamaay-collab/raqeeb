import { supabase, isSupabaseReady } from './client';
import type { CameraKind } from '../types';

export interface SupabaseCameraRow {
  id?: string;
  family_group_id: string;
  name: string;
  location?: string | null;
  owner_user_id?: string | null;
  whep_path?: string | null;
  camera_type?: 'phone' | 'ip' | 'simulated' | 'device';
  camera_kind?: CameraKind;
  tenant_property?: string;
  stream_config?: Record<string, unknown>;
  is_active?: boolean;
  last_heartbeat?: string | null;
  signal_strength?: number;
  created_at?: string;
}

/**
 * جلب الكاميرات المرتبطة بمجموعة العائلة ومعرّف العقار (tenant_slug / tenant_property)
 */
export async function getCameras(
  familyGroupId: string,
  tenantSlug?: string
): Promise<SupabaseCameraRow[]> {
  if (!isSupabaseReady || !supabase) return [];
  let query = supabase
    .from('cameras')
    .select('*')
    .eq('family_group_id', familyGroupId)
    .order('created_at', { ascending: true });

  if (tenantSlug && tenantSlug !== 'all') {
    query = query.eq('tenant_property', tenantSlug);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as SupabaseCameraRow[];
}

/**
 * إضافة كاميرا إلى Supabase مع التحقق من حد الخطة وربط tenant_property وfamily_group_id
 */
export async function addCamera(
  camera: SupabaseCameraRow,
  tenantSlug?: string
): Promise<SupabaseCameraRow> {
  if (!isSupabaseReady || !supabase) {
    throw new Error('وضع Supabase غير مفعّل');
  }

  const resolvedTenant = tenantSlug && tenantSlug !== 'all'
    ? tenantSlug
    : camera.tenant_property && camera.tenant_property !== 'all'
      ? camera.tenant_property
      : 'main-home';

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

  const payload: SupabaseCameraRow = {
    ...camera,
    tenant_property: resolvedTenant,
    stream_config: {
      ...(camera.stream_config ?? {}),
      tenant_slug: resolvedTenant,
    },
  };

  const { data, error } = await supabase
    .from('cameras')
    .insert([payload])
    .select()
    .single();
  if (error) throw error;
  return data as SupabaseCameraRow;
}

export async function deleteCamera(cameraId: string, tenantSlug?: string): Promise<void> {
  if (!isSupabaseReady || !supabase) return;
  let query = supabase.from('cameras').delete().eq('id', cameraId);
  if (tenantSlug && tenantSlug !== 'all') {
    query = query.eq('tenant_property', tenantSlug);
  }
  const { error } = await query;
  if (error) throw error;
}

export async function heartbeat(cameraId: string, tenantSlug?: string): Promise<void> {
  if (!isSupabaseReady || !supabase) return;
  let query = supabase
    .from('cameras')
    .update({ last_heartbeat: new Date().toISOString() })
    .eq('id', cameraId);
  if (tenantSlug && tenantSlug !== 'all') {
    query = query.eq('tenant_property', tenantSlug);
  }
  await query;
}

