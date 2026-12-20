# 🏠 رقيب — نظام مراقبة منزلية ذكية

منصة SaaS متكاملة لتحويل هواتف العائلة القديمة إلى كاميرات مراقبة ذكية مع لوحة تحكم سحابية، وضع **P2P** مباشر بدون خادم وسيط، ووضع **MediaMTX**، واشتراكات **SaaS**.

## 🔗 الربط بـ Supabase (جاهز)

المفاتيح مضبوطة في `.env`. لتفعيل المزامنة السحابية:

1. **أنشئ الجداول (مرة واحدة):**
   - افتح: https://supabase.com/dashboard/project/erbshpfehdtilkqwrmvr/sql/new
   - الصق محتوى `supabase/migrations/001_initial.sql`
   - اضغط **Run**
2. **أنشئ مستخدم admin (مرة واحدة):**
   - افتح: https://supabase.com/dashboard/project/erbshpfehdtilkqwrmvr/auth/users
   - **Add user** → `admin@raqeeb.local` / `demo1234` (فعّل Auto-confirm user)
   - شغّل `scripts/seed-admin.sql` في SQL Editor
3. **أنشئ Storage Buckets:**
   - `raqeeb-snapshots` (Private)
   - `raqeeb-clips` (Private)
4. **اختبر الاتصال:**
   ```bash
   npm run test:supabase
   ```
5. **شغّل التطبيق:**
   ```bash
   npm run dev
   ```

راجع التفاصيل الكاملة في [`docs/SUPABASE_SETUP.md`](docs/SUPABASE_SETUP.md).
