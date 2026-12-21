# 🏠 رقيب | Raqeeb

> نظام مراقبة منزلية ذكي يحوّل هواتف العائلة القديمة إلى كاميرات مراقبة — بدون شراء أي أجهزة.

[![Vercel](https://img.shields.io/badge/Deployed-Vercel-black?logo=vercel)](https://raqeeb-sigma-red.vercel.app)
[![Supabase](https://img.shields.io/badge/Backend-Supabase-green?logo=supabase)](https://supabase.com)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

## ✨ المميزات

- 📱 **هواتف العائلة ككاميرات** (P2P فوري عبر PeerJS أو WHIP عبر MediaMTX)
- 📹 **دعم كاميرات IP** (Dahua / Hikvision / ONVIF) عبر MediaMTX
- ☁️ **مزامنة سحابية** عبر Supabase (Auth + DB + Storage + Realtime)
- 📴 **Offline-First** — يعمل بدون إنترنت ويزامن عند العودة (Dexie + localStorage)
- 🎨 **تصميم SAP Fiori / Horizon** (فاتح + داكن + RTL/LTR كامل)
- 🔐 **RBAC** — 5 أدوار (`owner` / `admin` / `supervisor` / `viewer` / `sender`)
- 🏘️ **Multi-Property** — إدارة عدة عقارات في نفس الحساب
- 📊 **Timeline + Events + CSV/JSON Export**
- 💰 **اشتراكات SaaS** (4 خطط)
- 🚀 **PWA** قابل للتثبيت على Android/iOS

## 🚀 التثبيت السريع

```bash
# 1. استنسخ المشروع
git clone https://github.com/YOUR_USERNAME/raqeeb.git
cd raqeeb

# 2. ثبّت الحزم
npm install --legacy-peer-deps --no-audit --no-fund

# 3. انسخ متغيرات البيئة
cp .env.example .env
# ثم املأ القيم الحقيقية من لوحة Supabase

# 4. شغّل التطبيق
npm run dev
```

افتح: `http://localhost:3000`

## 🔧 متغيرات البيئة المطلوبة

| المتغير | الوصف | إلزامي |
|---|---|---|
| `VITE_SUPABASE_URL` | رابط مشروع Supabase | ✅ |
| `VITE_SUPABASE_ANON_KEY` | مفتاح `anon` العام (لا تضع `service_role` أبداً) | ✅ |
| `VITE_MODE` | `demo` أو `supabase` | ✅ |
| `VITE_MEDIAMTX_*` | إعدادات MediaMTX | ❌ |
| `VITE_ENABLE_*` | تفعيل/تعطيل الميزات | ❌ |

## 🗄️ إعداد Supabase

### 1. إنشاء الجداول
في SQL Editor، نفّذ بالترتيب:
```text
supabase/migrations/001_initial.sql
supabase/migrations/002_unified_cameras.sql
```

### 2. إنشاء مستخدم Admin
```sql
-- بعد إنشاء المستخدم من Auth → Users
-- شغّل scripts/seed-admin.sql
```

### 3. Storage Buckets
أنشئ bucket-ين Private:
- `raqeeb-snapshots`
- `raqeeb-clips`

### 4. Edge Functions
```bash
supabase functions deploy register-ip-camera --project-ref YOUR_REF
supabase functions deploy probe-rtsp --project-ref YOUR_REF

supabase secrets set --project-ref YOUR_REF \
  RTSP_ENC_KEY="$(openssl rand -hex 32)" \
  MEDIAMTX_API_URL="http://host.docker.internal:9997"
```

## 📹 ربط كاميرات Dahua / Hikvision

انظر الدليل الكامل: [docs/MEDIAMTX_DAHUA.md](docs/MEDIAMTX_DAHUA.md)

ملخص سريع:
```bash
docker compose up -d mediamtx
```

ثم من التطبيق → **كاميرات IP وMediaMTX** → **إضافة كاميرا**:
- **Dahua RTSP**: `rtsp://user:PASS@192.168.1.50:554/cam/realmonitor?channel=1&subtype=1`
- **Hikvision RTSP**: `rtsp://user:PASS@192.168.1.50:554/Streaming/Channels/102`

## 🏗️ هيكل المشروع

```text
raqeeb/
├── src/
│   ├── components/       # مكوّنات React (SAP Fiori / Horizon)
│   ├── config/           # إعدادات (cameraKinds, roles)
│   ├── db/               # IndexedDB (Dexie)
│   ├── offline/          # مزامنة offline
│   ├── store/            # Zustand state
│   ├── streaming/        # PeerJS + WHEP + HLS
│   ├── styles/           # SAP Horizon tokens
│   └── supabase/         # Supabase client
├── supabase/
│   ├── migrations/       # SQL migrations
│   └── functions/        # Edge Functions
├── docs/                 # أدلة التثبيت والنشر وGitHub
├── scripts/              # سكريبتات مساعدة
└── public/               # PWA icons + assets
```

## 🚀 النشر على Vercel

1. ارفع المشروع إلى GitHub (انظر [docs/GITHUB_SETUP.md](docs/GITHUB_SETUP.md))
2. اذهب إلى `https://vercel.com/new` → Import Repository
3. أضف Environment Variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_MODE=supabase`
4. اضغط **Deploy**

## 🧪 الاختبار

```bash
npm run test:supabase   # اختبار الاتصال بـ Supabase
npm run lint            # فحص TypeScript (tsc --noEmit)
npm run build           # بناء للإنتاج + PWA
```

## 📚 التوثيق

- [دليل إعداد Supabase](docs/SUPABASE_SETUP.md)
- [دليل MediaMTX + Dahua/Hikvision](docs/MEDIAMTX_DAHUA.md)
- [دليل الرفع على GitHub](docs/GITHUB_SETUP.md)
- [متغيرات نظام التصميم SAP Horizon](src/styles/sap-tokens.css)
- [دليل المساهمة](CONTRIBUTING.md)

## 📄 الرخصة

MIT © 2026 — انظر [LICENSE](LICENSE)

## 🙏 شكر خاص

- [Supabase](https://supabase.com)
- [MediaMTX](https://github.com/bluenviron/mediamtx)
- [PeerJS](https://peerjs.com)
- [SAP Fiori Horizon](https://experience.sap.com/fiori-design-web/)
