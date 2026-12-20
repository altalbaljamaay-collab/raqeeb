import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const url = process.env.VITE_SUPABASE_URL;
const key = process.env.VITE_SUPABASE_ANON_KEY;

if (!url || !key) {
  console.error('❌ مفاتيح Supabase مفقودة في ملف .env');
  process.exit(1);
}

const supabase = createClient(url, key);

async function test() {
  console.log('🔍 اختبار الاتصال بـ Supabase...\n');
  console.log('   URL:', url);

  // 1. اختبار الاتصال
  try {
    const { data, error } = await supabase.from('subscription_plans').select('*');
    if (error) throw error;
    console.log(`✅ الاتصال ناجح — عدد الخطط: ${data.length}`);
    console.log('   الخطط:', data.map((p) => p.name_ar).join(', '));
  } catch (err) {
    const e = err && typeof err === 'object' ? err : { message: String(err) };
    const message = e.message || e.error_description || e.details || JSON.stringify(e);
    console.log('❌ فشل قراءة جدول subscription_plans:', message);
    console.log('   تأكد من تنفيذ supabase/migrations/001_initial.sql في SQL Editor أولاً.');
    return;
  }

  // 2. اختبار المصادقة
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: 'admin@raqeeb.local',
      password: 'demo1234',
    });
    if (error) throw error;
    console.log('✅ تسجيل الدخول ناجح:', data.user?.email);
    await supabase.auth.signOut();
  } catch (err) {
    const e = err && typeof err === 'object' ? err : { message: String(err) };
    const message = e.message || e.error_description || JSON.stringify(e);
    console.log('⚠️  مستخدم admin غير موجود أو غير مؤكد:', message);
    console.log('   أنشئه من: https://supabase.com/dashboard/project/erbshpfehdtilkqwrmvr/auth/users');
  }

  console.log('\n✅ الاختبار اكتمل');
}

test();
