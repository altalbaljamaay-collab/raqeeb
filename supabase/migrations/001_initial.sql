-- 1. جدول العائلات
CREATE TABLE IF NOT EXISTS family_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  owner_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. جدول المستخدمين
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  role TEXT DEFAULT 'viewer' CHECK (role IN ('admin', 'viewer', 'camera')),
  family_group_id UUID REFERENCES family_groups(id) ON DELETE SET NULL,
  phone_number TEXT,
  language TEXT DEFAULT 'ar',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. جدول الكاميرات
CREATE TABLE IF NOT EXISTS cameras (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  family_group_id UUID REFERENCES family_groups(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  location TEXT,
  owner_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  whep_path TEXT UNIQUE,
  camera_type TEXT DEFAULT 'phone' CHECK (camera_type IN ('phone', 'ip', 'simulated', 'device')),
  is_active BOOLEAN DEFAULT true,
  last_heartbeat TIMESTAMPTZ,
  signal_strength INT DEFAULT 100,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. جدول الأحداث
CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  family_group_id UUID REFERENCES family_groups(id) ON DELETE CASCADE,
  camera_id UUID REFERENCES cameras(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('motion', 'recording', 'snapshot', 'connection', 'offline')),
  details TEXT,
  storage_path TEXT,
  file_size_bytes BIGINT,
  file_mime_type TEXT,
  occurred_at TIMESTAMPTZ DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_events_family_time ON events(family_group_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_events_camera_time ON events(camera_id, occurred_at DESC);

-- 5. جدول الاشتراكات
CREATE TABLE IF NOT EXISTS subscription_plans (
  id TEXT PRIMARY KEY,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  price_monthly_usd NUMERIC(10,2) DEFAULT 0,
  price_yearly_usd NUMERIC(10,2) DEFAULT 0,
  max_cameras INT NOT NULL,
  max_family_members INT NOT NULL,
  max_storage_gb INT NOT NULL,
  retention_days INT NOT NULL,
  features JSONB DEFAULT '{}'::jsonb,
  is_active BOOLEAN DEFAULT true
);

CREATE TABLE IF NOT EXISTS subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  family_group_id UUID REFERENCES family_groups(id) ON DELETE CASCADE,
  plan_id TEXT REFERENCES subscription_plans(id) DEFAULT 'free',
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'past_due', 'canceled', 'trialing')),
  current_period_start TIMESTAMPTZ DEFAULT NOW(),
  current_period_end TIMESTAMPTZ DEFAULT NOW() + INTERVAL '30 days',
  cancel_at_period_end BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- الخطط الافتراضية
INSERT INTO subscription_plans (id, name_ar, name_en, price_monthly_usd, price_yearly_usd, max_cameras, max_family_members, max_storage_gb, retention_days, features)
VALUES
  ('free',     'مجاني',   'Free',     0,     0,      2,  3,  1,   7,   '{"p2p_mode":true,"push_notifications":false}'::jsonb),
  ('family',   'عائلة',   'Family',   4.99,  49.99,  6,  6,  10,  30,  '{"p2p_mode":true,"mediamtx_mode":true,"push_notifications":true,"timeline":true}'::jsonb),
  ('pro',      'احترافي', 'Pro',      12.99, 129.99, 15, 10, 50,  90,  '{"all_modes":true,"ai_detection":true,"api_access":true}'::jsonb),
  ('business', 'أعمال',   'Business', 39.99, 399.99, 50, 25, 500, 365, '{"all_modes":true,"ai_detection":true,"api_access":true,"white_label":true}'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- RLS
ALTER TABLE family_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE cameras ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_plans ENABLE ROW LEVEL SECURITY;

-- سياسة مبسطة للبداية (تُشدد لاحقاً)
DROP POLICY IF EXISTS "allow_all_authenticated" ON family_groups;
CREATE POLICY "allow_all_authenticated" ON family_groups FOR ALL USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "allow_all_authenticated" ON profiles;
CREATE POLICY "allow_all_authenticated" ON profiles FOR ALL USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "allow_all_authenticated" ON cameras;
CREATE POLICY "allow_all_authenticated" ON cameras FOR ALL USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "allow_all_authenticated" ON events;
CREATE POLICY "allow_all_authenticated" ON events FOR ALL USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "allow_all_authenticated" ON subscriptions;
CREATE POLICY "allow_all_authenticated" ON subscriptions FOR ALL USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "plans_public_read" ON subscription_plans;
CREATE POLICY "plans_public_read" ON subscription_plans FOR SELECT USING (true);

-- Trigger: إنشاء profile تلقائياً عند تسجيل مستخدم جديد
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, display_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'role', 'viewer')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
