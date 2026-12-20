# دليل ربط رقيب بـ Supabase

المفاتيح العامة مضبوطة في `.env` (ومُستثناة من Git عبر `.gitignore`). لإكمال التفعيل في حساب Supabase:

## 1. إنشاء الجداول وسياسات RLS (مرة واحدة)

1. افتح لوحة SQL Editor:
   https://supabase.com/dashboard/project/erbshpfehdtilkqwrmvr/sql/new
2. الصق كامل محتوى الملف `supabase/migrations/001_initial.sql`.
3. اضغط **Run**.

## 2. إنشاء مستخدم Admin تجريبي

1. افتح صفحة المستخدمين:
   https://supabase.com/dashboard/project/erbshpfehdtilkqwrmvr/auth/users
2. اضغط **Add user → Create new user**:
   - Email: `admin@raqeeb.local`
   - Password: `demo1234`
   - فعّل **Auto-confirm user**.
3. شغّل `scripts/seed-admin.sql` في SQL Editor لربط المستخدم بمجموعة عائلة تجريبية وخطة `free`.

## 3. إنشاء Storage Buckets

من قسم **Storage → New bucket** أنشئ حاويتين خاصتين (**Private**):
- `raqeeb-snapshots`
- `raqeeb-clips`

## 4. اختبار الاتصال

```bash
npm run test:supabase
```

## 5. التشغيل

```bash
npm run dev
```

ثم سجّل الدخول بـ `admin@raqeeb.local` / `demo1234`.
