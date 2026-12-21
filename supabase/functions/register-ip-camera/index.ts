// Edge Function: تسجيل كاميرا IP بأمان (تشفير RTSP URL + إضافة مسار MediaMTX)
// تحذير أمني: لا تسجّل rtsp_url في console.log مطلقاً
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const ALLOWED_ROLES = new Set(['owner', 'admin', 'supervisor']);

/** تشفير رابط RTSP باستخدام AES-GCM ومفتاح RTSP_ENC_KEY */
async function encryptRtspUrl(plainUrl: string, hexKey: string): Promise<string> {
  const keyBytes = new Uint8Array(
    hexKey.slice(0, 64).match(/.{1,2}/g)?.map((b) => parseInt(b, 16)) ?? []
  );
  const cryptoKey = await crypto.subtle.importKey('raw', keyBytes, 'AES-GCM', false, ['encrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plainUrl);
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, cryptoKey, encoded));
  const ivHex = Array.from(iv).map((b) => b.toString(16).padStart(2, '0')).join('');
  const ctB64 = btoa(String.fromCharCode(...cipher));
  return `enc:v1:${ivHex}:${ctB64}`;
}

Deno.serve(async (req) => {
  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const encKey = Deno.env.get('RTSP_ENC_KEY');
    const mediamtxApi = Deno.env.get('MEDIAMTX_API_URL') || 'http://host.docker.internal:9997';

    // التحقق من المستخدم ودوره
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: userErr } = await userClient.auth.getUser();
    if (userErr || !user) {
      return new Response(JSON.stringify({ error: 'Invalid session' }), { status: 401 });
    }

    const adminClient = createClient(supabaseUrl, serviceKey);
    const { data: profile } = await adminClient
      .from('profiles')
      .select('role, family_group_id')
      .eq('id', user.id)
      .single();

    if (!profile || !ALLOWED_ROLES.has(profile.role)) {
      return new Response(JSON.stringify({ error: 'Insufficient role permissions' }), { status: 403 });
    }

    const body = await req.json();
    const { camera_id, vendor, rtsp_url, mediamtx_path } = body ?? {};
    if (!camera_id || !rtsp_url || !mediamtx_path) {
      return new Response(JSON.stringify({ error: 'Missing required fields' }), { status: 400 });
    }

    if (!encKey || encKey.length < 64) {
      return new Response(JSON.stringify({ error: 'Server RTSP_ENC_KEY not configured' }), { status: 500 });
    }

    // تشفير رابط RTSP قبل التخزين في قاعدة البيانات
    const encryptedUrl = await encryptRtspUrl(String(rtsp_url), encKey);

    const { data: saved, error: insertErr } = await adminClient
      .from('ip_camera_sources')
      .insert([{
        family_group_id: profile.family_group_id,
        camera_id,
        vendor: vendor || 'generic',
        rtsp_url: encryptedUrl,
        mediamtx_path: String(mediamtx_path).replace(/[^a-zA-Z0-9/_-]/g, ''),
        is_active: true,
        last_probe: new Date().toISOString(),
        last_probe_status: 'registered',
      }])
      .select('id, camera_id, vendor, mediamtx_path, is_active, last_probe_status')
      .single();

    if (insertErr) {
      return new Response(JSON.stringify({ error: insertErr.message }), { status: 500 });
    }

    // إضافة المسار إلى MediaMTX Control API (:9997) بشكل اختياري
    let mediamtxSynced = false;
    try {
      const apiRes = await fetch(`${mediamtxApi}/v3/config/paths/add/${saved.mediamtx_path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source: String(rtsp_url), sourceOnDemand: true }),
      });
      mediamtxSynced = apiRes.ok;
    } catch {
      mediamtxSynced = false;
    }

    return new Response(JSON.stringify({ source: saved, mediamtxSynced }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500 });
  }
});
