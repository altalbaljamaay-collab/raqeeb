-- ============================================================================
-- Migration 003: جدول events_log للتطبيق المدمج (Single-File HTML) وتطبيق React
-- تحذير: لا تعدّل 001_initial.sql أو 002_unified_cameras.sql
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.events_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_slug TEXT NOT NULL DEFAULT 'default',
  camera_name TEXT,
  event_type TEXT,
  details TEXT,
  size_label TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- فهرس لتسريع الاستعلامات حسب العقار والوقت
CREATE INDEX IF NOT EXISTS idx_events_log_tenant_created
  ON public.events_log (tenant_slug, created_at DESC);

ALTER TABLE public.events_log ENABLE ROW LEVEL SECURITY;

-- السماح بالإدراج من التطبيق المدمج (REST) أو التطبيق الرئيسي
DROP POLICY IF EXISTS "events_log_public_insert" ON public.events_log;
CREATE POLICY "events_log_public_insert" ON public.events_log
  FOR INSERT WITH CHECK (true);

-- قصر القراءة على المستخدمين المصادق عليهم
DROP POLICY IF EXISTS "events_log_authenticated_read" ON public.events_log;
CREATE POLICY "events_log_authenticated_read" ON public.events_log
  FOR SELECT USING (auth.role() = 'authenticated');

-- ملاحظة أمنية: يُنصح في بيئة الإنتاج بتشديد سياسة الإدراج والقراءة لعزل كل tenant_slug لكل عائلة.
