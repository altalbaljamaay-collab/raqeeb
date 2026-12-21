# 🤝 المساهمة في رقيب

## قبل البدء
- اقرأ `README.md` أولاً
- تأكد أن `npm run build` و`npm run lint` ينجحان

## خطوات المساهمة
1. Fork المستودع
2. أنشئ فرعاً جديداً: `git checkout -b feat/your-feature`
3. طبّق تغييراتك
4. التزم بمتغيرات تصميم SAP Horizon في `src/styles/sap-tokens.css`
5. تأكد من نجاح `npm run build` و`npm run lint`
6. أرسل Pull Request مع وصف واضح

## قواعد الكود
- TypeScript إلزامي
- تعليقات بالعربية للأجزاء المهمة
- استخدم SAP Tokens (`var(--sap*)`) — تجنّب الألوان hard-coded قدر الإمكان
- لا ترفع `.env` أو أي مفاتيح أو ملفات `mediamtx.yml` محلية

## الأمان
- 🔴 **لا تشارك** مفاتيح Supabase الحقيقية أو `service_role`
- 🔴 **لا ترفع** كلمات مرور كاميرات IP أو روابط RTSP حقيقية
- استخدم `.env.example` للتوثيق فقط
