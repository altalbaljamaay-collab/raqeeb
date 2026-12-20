-- ملاحظة: يجب إنشاء المستخدم admin@raqeeb.local أولاً عبر Auth Dashboard
-- ثم تشغيل هذا الملف في SQL Editor لربطه بمجموعة عائلة تجريبية

DO $$
DECLARE
  admin_user_id UUID;
  new_family_id UUID;
BEGIN
  SELECT id INTO admin_user_id FROM auth.users WHERE email = 'admin@raqeeb.local' LIMIT 1;

  IF admin_user_id IS NULL THEN
    RAISE NOTICE 'لم يتم العثور على admin@raqeeb.local — أنشئه أولاً من Dashboard → Authentication';
    RETURN;
  END IF;

  INSERT INTO family_groups (name, owner_id) VALUES ('عائلة تجريبية', admin_user_id)
  RETURNING id INTO new_family_id;

  UPDATE profiles SET family_group_id = new_family_id, role = 'admin' WHERE id = admin_user_id;

  INSERT INTO subscriptions (family_group_id, plan_id) VALUES (new_family_id, 'free');

  RAISE NOTICE 'تم إنشاء عائلة تجريبية: %', new_family_id;
END $$;
