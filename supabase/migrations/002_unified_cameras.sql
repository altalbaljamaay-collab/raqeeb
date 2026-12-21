-- ترقية قاعدة البيانات لدعم منصة الكاميرات الموحّدة (هواتف + Dahua/Hikvision)
-- ملاحظة: لا نعدّل 001_initial.sql؛ هذه migration إضافية متوافقة مع البيانات القائمة

-- دالة مساعدة آمنة لجلب family_group_id للمستخدم الحالي (إن لم تكن موجودة)
CREATE OR REPLACE FUNCTION public.current_family_group_id()
RETURNS UUID
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT family_group_id FROM public.profiles WHERE id = auth.uid() LIMIT 1;
$$;

-- إضافة أعمدة التصنيف وإعدادات البث والعقار على جدول cameras
ALTER TABLE cameras
  ADD COLUMN IF NOT EXISTS camera_kind TEXT DEFAULT 'simulated'
    CHECK (camera_kind IN ('simulated','local_device','phone_p2p','phone_whip','ip_camera','hls'));

ALTER TABLE cameras
  ADD COLUMN IF NOT EXISTS stream_config JSONB DEFAULT '{}'::jsonb;

ALTER TABLE cameras
  ADD COLUMN IF NOT EXISTS tenant_property TEXT DEFAULT 'main-home';

CREATE INDEX IF NOT EXISTS idx_cameras_kind ON cameras(camera_kind);
CREATE INDEX IF NOT EXISTS idx_cameras_property ON cameras(tenant_property);

-- جدول مصادر كاميرات IP (يخزّن rtsp_url مشفّراً عبر Edge Function فقط)
CREATE TABLE IF NOT EXISTS ip_camera_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  family_group_id UUID REFERENCES family_groups(id) ON DELETE CASCADE,
  camera_id UUID REFERENCES cameras(id) ON DELETE CASCADE,
  vendor TEXT CHECK (vendor IN ('dahua','hikvision','generic','onvif')),
  rtsp_url TEXT NOT NULL,
  mediamtx_path TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  last_probe TIMESTAMPTZ,
  last_probe_status TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE ip_camera_sources ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ip_sources_family_all" ON ip_camera_sources;
CREATE POLICY "ip_sources_family_all" ON ip_camera_sources
  FOR ALL
  USING (family_group_id = public.current_family_group_id())
  WITH CHECK (family_group_id = public.current_family_group_id());
