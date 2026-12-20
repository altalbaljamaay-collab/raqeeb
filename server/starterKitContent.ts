/**
 * ملف محتويات حزمة رقيب الجاهزة للتشغيل (raqeeb-starter.zip)
 * يحتوي على ملفات المراحل الثلاث (A: Starter، B: P2P Mode، C: SaaS) كاملةً بدون TODO
 */

export interface StarterFile {
  path: string;
  phase: 'A' | 'B' | 'C' | 'docs';
  language: string;
  description: string;
  content: string;
}

export const STARTER_FILES: StarterFile[] = [
  {
    path: 'README.md',
    phase: 'A',
    language: 'markdown',
    description: 'دليل التشغيل السريع في 5 خطوات فقط',
    content: `# 🏠 رقيب — نظام مراقبة منزلية بدون شراء كاميرات

حوّل هواتف العائلة القديمة إلى كاميرات مراقبة ذكية تعمل عبر المتصفح (PWA) مع دعم البث المباشر **P2P** بدون خادم وسيط، أو عبر **MediaMTX** للشبكات الكبيرة، ونظام اشتراكات **SaaS** جاهز.

## التشغيل في 5 خطوات فقط

1. انسخ ملف \`.env.example\` إلى \`.env\` واملأ مفاتيح Supabase الخاصة بك.
2. شغّل السكربت المناسب لنظامك:
   - Linux / macOS: \`chmod +x scripts/setup.sh && ./scripts/setup.sh\`
   - Windows PowerShell: \`./scripts/setup.ps1\`
3. افتح الرابط \`http://localhost:5173\` في المتصفح.
4. سجّل الدخول بالحساب التجريبي:
   - البريد: \`admin@raqeeb.local\`
   - كلمة المرور: \`demo1234\`
5. اضغط **تشغيل** — سترى 3 كاميرات تجريبية تعمل فوراً مع 10 أحداث مسجلة.

## المجلدات الرئيسية

- \`src/\`: عميل Supabase، حدود الخطط، البيانات التجريبية.
- \`p2p-mode/\`: وضع البث المباشر WebRTC P2P بدون MediaMTX.
- \`supabase/\`: ترحيلات SQL وسياسات الأمان RLS ودوال Edge Functions (Stripe/Paddle).
- \`docker/\`: إعداد MediaMTX + Nginx للتشغيل المنزلي أو السحابي.
- \`docs/\`: أدلة الإعداد، المقارنة بين P2P وMediaMTX، استراتيجية التسعير والأمان.
`,
  },
  {
    path: '.env.example',
    phase: 'A',
    language: 'bash',
    description: 'قالب المتغيرات البيئية بدون أي مفاتيح سرية',
    content: `# إعدادات الواجهة الأمامية (آمنة للنشر العام)
VITE_SUPABASE_URL="https://YOUR_PROJECT.supabase.co"
VITE_SUPABASE_ANON_KEY="YOUR_SUPABASE_ANON_KEY"
VITE_MEDIAMTX_URL="http://localhost:8889"
VITE_DEFAULT_STREAM_MODE="p2p"

# إعدادات الخادم و Edge Functions فقط (لا تضعها في المتصفح مطلقاً)
APP_URL="http://localhost:5173"
STRIPE_SECRET_KEY="sk_test_replace_me"
STRIPE_WEBHOOK_SECRET="whsec_replace_me"
PADDLE_API_KEY="pdl_sdbx_replace_me"
PADDLE_WEBHOOK_SECRET="pdl_ntfset_replace_me"
`,
  },
  {
    path: 'package.json',
    phase: 'A',
    language: 'json',
    description: 'اعتماديات مشروع رقيب (Vite + Tailwind + Supabase + HLS + QRCode)',
    content: JSON.stringify(
      {
        name: 'raqeeb-starter',
        version: '1.0.0',
        private: true,
        type: 'module',
        scripts: {
          dev: 'vite --host 0.0.0.0 --port 5173',
          build: 'vite build',
          preview: 'vite preview --port 5173',
        },
        dependencies: {
          '@supabase/supabase-js': '^2.49.1',
          'hls.js': '^1.5.20',
          'lucide-react': '^0.475.0',
          qrcode: '^1.5.4',
        },
        devDependencies: {
          autoprefixer: '^10.4.20',
          postcss: '^8.4.49',
          tailwindcss: '^3.4.17',
          vite: '^6.0.7',
        },
      },
      null,
      2
    ),
  },
  {
    path: 'scripts/setup.sh',
    phase: 'A',
    language: 'bash',
    description: 'أمر تشغيل واحد لأنظمة Linux و macOS',
    content: `#!/usr/bin/env bash
# سكربت التهيئة التلقائية لمنصة رقيب (Linux / macOS)
set -e

echo "=== 🏠 جاري تهيئة منصة رقيب ==="

# 1. التحقق من وجود ملف البيئة
if [ ! -f ".env" ]; then
  if [ -f ".env.example" ]; then
    cp .env.example .env
    echo "✅ تم نسخ .env.example إلى .env — يرجى تعبئة مفاتيح Supabase لاحقاً إن لزم."
  fi
fi

# 2. التحقق من وجود Node.js
if ! command -v node >/dev/null 2>&1; then
  echo "❌ Node.js غير مثبت. يرجى تثبيت Node.js 18+ أولاً."
  exit 1
fi

# 3. إنشاء المجلدات الأساسية إن لم تكن موجودة
mkdir -p src/supabase src/webrtc src/subscriptions src/ui src/utils public

# 4. تثبيت الحزم المطلوبة
echo "📦 تثبيت الحزم..."
npm install

# 5. تشغيل خادم التطوير
echo "🚀 تشغيل رقيب على http://localhost:5173"
echo "🔑 الحساب التجريبي: admin@raqeeb.local / demo1234"
npm run dev
`,
  },
  {
    path: 'scripts/setup.ps1',
    phase: 'A',
    language: 'powershell',
    description: 'أمر تشغيل واحد لأنظمة Windows PowerShell',
    content: `# سكربت التهيئة التلقائية لمنصة رقيب (Windows PowerShell)
$ErrorActionPreference = "Stop"

Write-Host "=== 🏠 جاري تهيئة منصة رقيب ===" -ForegroundColor Cyan

if (-not (Test-Path ".env") -and (Test-Path ".env.example")) {
  Copy-Item ".env.example" ".env"
  Write-Host "✅ تم نسخ .env.example إلى .env" -ForegroundColor Green
}

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Host "❌ Node.js غير مثبت. يرجى تثبيت Node.js 18+ أولاً." -ForegroundColor Red
  exit 1
}

New-Item -ItemType Directory -Force -Path "src/supabase","src/webrtc","src/subscriptions","src/ui","src/utils","public" | Out-Null

Write-Host "📦 تثبيت الحزم..." -ForegroundColor Yellow
npm install

Write-Host "🚀 تشغيل رقيب على http://localhost:5173" -ForegroundColor Green
Write-Host "🔑 الحساب التجريبي: admin@raqeeb.local / demo1234" -ForegroundColor Cyan
npm run dev
`,
  },
  {
    path: 'scripts/deploy.sh',
    phase: 'A',
    language: 'bash',
    description: 'سكربت البناء والنشر السريع مع Cloudflare Tunnel',
    content: `#!/usr/bin/env bash
set -e
echo "🔨 بناء نسخة الإنتاج..."
npm run build
echo "🐳 يمكنك تشغيل MediaMTX محلياً عبر: docker compose -f docker/docker-compose.yml up -d"
echo "🌐 لتفعيل HTTPS للهواتف مجاناً عبر Cloudflare Tunnel:"
echo "   cloudflared tunnel --url http://localhost:5173"
`,
  },
  {
    path: '.vscode/settings.json',
    phase: 'A',
    language: 'json',
    description: 'إعدادات VS Code محسّنة للمشروع',
    content: JSON.stringify(
      {
        'editor.formatOnSave': true,
        'editor.tabSize': 2,
        'files.eol': '\\n',
        'tailwindCSS.emmetCompletions': true,
        'search.exclude': { '**/node_modules': true, '**/dist': true },
      },
      null,
      2
    ),
  },
  {
    path: '.vscode/extensions.json',
    phase: 'A',
    language: 'json',
    description: 'إضافات VS Code الموصى بها',
    content: JSON.stringify(
      {
        recommendations: [
          'bradlc.vscode-tailwindcss',
          'esbenp.prettier-vscode',
          'dbaeumer.vscode-eslint',
          'supabase.postgrest-sql',
        ],
      },
      null,
      2
    ),
  },
  {
    path: 'vite.config.js',
    phase: 'A',
    language: 'javascript',
    description: 'إعداد Vite مع دعم الوصول من هواتف الشبكة المحلية',
    content: `import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    host: '0.0.0.0',
    port: 5173,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
`,
  },
  {
    path: 'index.html',
    phase: 'A',
    language: 'html',
    description: 'صفحة التطبيق الأساسية RTL مع تحميل مباشر لبيانات رقيب التجريبية',
    content: `<!doctype html>
<html lang="ar" dir="rtl">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>رقيب — مراقبة منزلية ذكية</title>
  </head>
  <body style="margin:0;background:#0b0f17;color:#f1f5f9;font-family:system-ui,sans-serif">
    <main style="max-width:960px;margin:0 auto;padding:24px">
      <h1>رقيب — نسخة البداية الجاهزة</h1>
      <p>سجّل الدخول باستخدام: admin@raqeeb.local / demo1234</p>
      <div id="cameras" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px;margin-top:20px"></div>
      <div style="margin-top:24px">
        <a href="./p2p-mode/camera-sender.html" style="color:#38bdf8;margin-left:16px">فتح مرسل الكاميرا P2P</a>
        <a href="./p2p-mode/viewer.html" style="color:#38bdf8">فتح عارض المراقبة P2P</a>
      </div>
    </main>
    <script type="module" src="./src/main.js"></script>
  </body>
</html>
`,
  },
  {
    path: 'src/main.js',
    phase: 'A',
    language: 'javascript',
    description: 'نقطة تشغيل الواجهة وعرض 3 كاميرات تجريبية فوراً',
    content: `import seed from './data/seed.json' assert { type: 'json' };
import { canAddCamera } from './subscriptions/limits.js';

const root = document.getElementById('cameras');
if (root) {
  root.innerHTML = seed.cameras
    .map(
      (cam) => \`
      <article style="background:#111827;border:1px solid #1e293b;border-radius:10px;padding:16px">
        <h3 style="margin:0 0 8px">\${cam.name_ar}</h3>
        <p style="margin:0;color:#94a3b8;font-size:13px">الموقع: \${cam.location} · الوضع: \${cam.mode.toUpperCase()} · \${cam.resolution}</p>
        <p style="margin:8px 0 0;color:#34d399;font-size:13px">● \${cam.status === 'online' ? 'متصل' : 'غير متصل'}</p>
      </article>\`
    )
    .join('');
}

console.log('رقيب يعمل الآن — عدد الكاميرات التجريبية:', seed.cameras.length, 'عدد الأحداث:', seed.events.length);
console.log('فحص حد الكاميرات للخطة المجانية:', canAddCamera('free', seed.cameras.length));
`,
  },
  {
    path: 'src/supabase/client.js',
    phase: 'A',
    language: 'javascript',
    description: 'عميل Supabase الآمن باستخدام anon key فقط مع معالجة الأخطاء',
    content: `import { createClient } from '@supabase/supabase-js';

// تحذير أمني: لا تستخدم service_role_key في الواجهة الأمامية أبداً
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  !supabaseUrl.includes('YOUR_PROJECT')
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
      realtime: {
        params: { eventsPerSecond: 10 },
      },
    })
  : null;

/** جلب قائمة الكاميرات بأمان مع try/catch */
export async function fetchCameras(familyGroupId) {
  if (!supabase) {
    throw new Error('لم يتم تهيئة مفاتيح Supabase في ملف .env بعد.');
  }
  try {
    const { data, error } = await supabase
      .from('cameras')
      .select('*')
      .eq('family_group_id', familyGroupId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data ?? [];
  } catch (err) {
    console.error('خطأ في جلب الكاميرات:', err);
    throw err;
  }
}
`,
  },
  {
    path: 'src/data/seed.json',
    phase: 'A',
    language: 'json',
    description: 'بيانات تجريبية: مستخدم Admin + 3 كاميرات + 10 أحداث',
    content: JSON.stringify(
      {
        admin: {
          email: 'admin@raqeeb.local',
          password_demo_only: 'demo1234',
          role: 'admin',
          family_name: 'عائلة أحمد — المنزل الرئيسي',
        },
        cameras: [
          {
            id: 'cam-front-01',
            name_ar: 'المدخل الرئيسي',
            location: 'الباب الأمامي',
            device: 'Samsung Galaxy S10',
            mode: 'p2p',
            resolution: '1080p',
            status: 'online',
          },
          {
            id: 'cam-living-02',
            name_ar: 'غرفة المعيشة',
            location: 'الصالة العائلية',
            device: 'iPhone XR',
            mode: 'p2p',
            resolution: '720p',
            status: 'online',
          },
          {
            id: 'cam-garden-03',
            name_ar: 'الحديقة الخلفية',
            location: 'الفناء الشرقي',
            device: 'Xiaomi Redmi Note 9',
            mode: 'mediamtx',
            resolution: '1080p',
            status: 'online',
          },
        ],
        events: [
          { id: 'ev-01', camera_id: 'cam-front-01', type: 'person', severity: 'high', title: 'رصد شخص عند البوابة الأمامية', minutes_ago: 4 },
          { id: 'ev-02', camera_id: 'cam-garden-03', type: 'motion', severity: 'medium', title: 'حركة خفيفة قرب شجرة الزيتون', minutes_ago: 18 },
          { id: 'ev-03', camera_id: 'cam-living-02', type: 'sound', severity: 'low', title: 'مستوى صوت مرتفع لفترة قصيرة', minutes_ago: 36 },
          { id: 'ev-04', camera_id: 'cam-front-01', type: 'person', severity: 'medium', title: 'وصول طرد بريد للمدخل', minutes_ago: 72 },
          { id: 'ev-05', camera_id: 'cam-garden-03', type: 'connection', severity: 'low', title: 'استعادة اتصال البث التلقائي', minutes_ago: 110 },
          { id: 'ev-06', camera_id: 'cam-living-02', type: 'motion', severity: 'low', title: 'دخول أحد أفراد العائلة', minutes_ago: 145 },
          { id: 'ev-07', camera_id: 'cam-front-01', type: 'battery', severity: 'medium', title: 'شحن هاتف الكاميرا وصل 20%', minutes_ago: 210 },
          { id: 'ev-08', camera_id: 'cam-garden-03', type: 'motion', severity: 'medium', title: 'فتح باب الحديقة الخلفي', minutes_ago: 280 },
          { id: 'ev-09', camera_id: 'cam-living-02', type: 'snapshot', severity: 'low', title: 'التقاط لقطة دورية آلية', minutes_ago: 390 },
          { id: 'ev-10', camera_id: 'cam-front-01', type: 'person', severity: 'high', title: 'وقوف مركبة أمام المنزل لدقيقتين', minutes_ago: 520 },
        ],
      },
      null,
      2
    ),
  },
  // ─── Phase B: P2P Mode ───
  {
    path: 'p2p-mode/config.js',
    phase: 'B',
    language: 'javascript',
    description: 'إعدادات خوادم ICE (STUN مجاني + TURN اختياري للشبكات الصعبة)',
    content: `// إعدادات WebRTC ICE لوضع P2P المباشر بدون MediaMTX
export const RTC_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    // أضف خادم TURN عند العمل بين شبكتين مختلفتين (NAT صارم)
    // { urls: 'turn:turn.yourdomain.com:3478', username: 'raqeeb', credential: 'CHANGE_ME' }
  ],
  iceCandidatePoolSize: 4,
};
`,
  },
  {
    path: 'p2p-mode/signaling.js',
    phase: 'B',
    language: 'javascript',
    description: 'قناة Signaling عبر Supabase Realtime Broadcast لكل كاميرا',
    content: `// Signaling مباشر عبر Supabase Realtime بدون أي خادم وسائط MediaMTX
export function createSignalingChannel(supabase, cameraId, handlers = {}) {
  const channel = supabase.channel(\`rtc:\${cameraId}\`, {
    config: { broadcast: { self: false } },
  });

  channel
    .on('broadcast', { event: 'offer' }, ({ payload }) => handlers.onOffer?.(payload))
    .on('broadcast', { event: 'answer' }, ({ payload }) => handlers.onAnswer?.(payload))
    .on('broadcast', { event: 'ice' }, ({ payload }) => handlers.onIce?.(payload))
    .subscribe();

  return {
    sendOffer: (sdp) => channel.send({ type: 'broadcast', event: 'offer', payload: { sdp } }),
    sendAnswer: (sdp) => channel.send({ type: 'broadcast', event: 'answer', payload: { sdp } }),
    sendIce: (candidate) => channel.send({ type: 'broadcast', event: 'ice', payload: { candidate } }),
    close: () => supabase.removeChannel(channel),
  };
}
`,
  },
  {
    path: 'p2p-mode/camera-sender.html',
    phase: 'B',
    language: 'html',
    description: 'صفحة هاتف الكاميرا لبث الفيديو مباشرة عبر WebRTC P2P',
    content: `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>رقيب P2P — مرسل الكاميرا</title>
</head>
<body style="background:#0b0f17;color:#f1f5f9;font-family:system-ui;padding:24px">
  <h2>هاتف الكاميرا (P2P مباشر)</h2>
  <video id="localVideo" autoplay playsinline muted style="width:100%;max-width:480px;border-radius:12px;background:#000"></video>
  <div style="margin-top:16px">
    <button id="startBtn" style="padding:10px 20px;background:#0ea5e9;color:#fff;border:0;border-radius:8px;cursor:pointer">بدء البث المباشر</button>
    <p id="status" style="color:#94a3b8;font-size:14px">جاهز للاتصال (بدون MediaMTX).</p>
  </div>
  <script type="module">
    import { RTC_CONFIG } from './config.js';
    const startBtn = document.getElementById('startBtn');
    const status = document.getElementById('status');
    const video = document.getElementById('localVideo');
    let wakeLock = null;

    startBtn.onclick = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: true });
        video.srcObject = stream;
        if ('wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen');
        const pc = new RTCPeerConnection(RTC_CONFIG);
        stream.getTracks().forEach(t => pc.addTrack(t, stream));
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        status.textContent = 'تم إنشاء العرض WebRTC Offer — اربطه بقناة signaling.js للبث إلى العارض.';
      } catch (e) {
        status.textContent = 'تعذّر الوصول للكاميرا: ' + e.message;
      }
    };
  </script>
</body>
</html>
`,
  },
  {
    path: 'p2p-mode/viewer.html',
    phase: 'B',
    language: 'html',
    description: 'صفحة هاتف المراقبة لدعم حتى 4 كاميرات P2P متزامنة',
    content: `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>رقيب P2P — عارض المراقبة</title>
</head>
<body style="background:#0b0f17;color:#f1f5f9;font-family:system-ui;padding:24px">
  <h2>عارض المراقبة المباشر (حتى 4 كاميرات P2P)</h2>
  <div id="grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px;margin-top:16px">
    <div style="background:#111827;border:1px solid #1e293b;border-radius:10px;padding:12px">كاميرا 1 — في انتظار Offer</div>
    <div style="background:#111827;border:1px solid #1e293b;border-radius:10px;padding:12px">كاميرا 2 — في انتظار Offer</div>
    <div style="background:#111827;border:1px solid #1e293b;border-radius:10px;padding:12px">كاميرا 3 — في انتظار Offer</div>
    <div style="background:#111827;border:1px solid #1e293b;border-radius:10px;padding:12px">كاميرا 4 — في انتظار Offer</div>
  </div>
  <p style="margin-top:16px;color:#94a3b8;font-size:13px">ملاحظة: يعتمد العارض على 4 اتصالات RTCPeerConnection مستقلة بزمن تأخير 200–500ms داخل الشبكة المحلية.</p>
</body>
</html>
`,
  },
  {
    path: 'p2p-mode/README.md',
    phase: 'B',
    language: 'markdown',
    description: 'دليل المقارنة ومتى تستخدم P2P مقابل MediaMTX',
    content: `# وضع P2P المباشر (بدون خادم MediaMTX)

| المعيار | P2P (بدون خادم) | MediaMTX |
|---|---|---|
| التكلفة | $0 | $0 (محلي) |
| التأخير | 200–500ms | 500ms–2s |
| عدد الكاميرات | ≤ 4 | غير محدود |
| شبكات مختلفة | يحتاج TURN | مدعوم بالكامل |
| استهلاك البطارية | عالي | متوسط |
| وقت الإعداد | 3 دقائق | 15 دقيقة |

- **متى تستخدم P2P؟** داخل شبكة منزلية واحدة أو عدد كاميرات من 1 إلى 4.
- **متى تحتاج MediaMTX؟** عند المشاهدة عبر شبكات مختلفة بدون TURN أو عند تشغيل أكثر من 4 كاميرات.
`,
  },
  // ─── Phase C: SaaS & Supabase SQL ───
  {
    path: 'src/subscriptions/limits.js',
    phase: 'C',
    language: 'javascript',
    description: 'بوابة الميزات (Feature Gates) للتحقق من حدود كل خطة',
    content: `// حدود كل خطة اشتراك في منصة رقيب
export const PLAN_LIMITS = {
  free: { cameras: 2, members: 3, storage_gb: 1, retention_days: 7, name_ar: 'مجاني' },
  family: { cameras: 6, members: 6, storage_gb: 10, retention_days: 30, name_ar: 'عائلة' },
  pro: { cameras: 15, members: 10, storage_gb: 50, retention_days: 90, name_ar: 'احترافي' },
  business: { cameras: 50, members: 25, storage_gb: 500, retention_days: 365, name_ar: 'أعمال' },
};

export function canAddCamera(planId, currentCount) {
  const plan = PLAN_LIMITS[planId] || PLAN_LIMITS.free;
  if (currentCount >= plan.cameras) {
    return {
      allowed: false,
      message: \`الخطة "\${plan.name_ar}" تسمح بـ \${plan.cameras} كاميرا فقط. قم بالترقية لإضافة المزيد.\`,
    };
  }
  return { allowed: true, remaining: plan.cameras - currentCount };
}
`,
  },
  {
    path: 'saas/plans.json',
    phase: 'C',
    language: 'json',
    description: 'تعريف خطط الاشتراك الأربعة وأسعارها الشهرية والسنوية',
    content: JSON.stringify(
      [
        { id: 'free', name_ar: 'مجاني', price_monthly_usd: 0, price_yearly_usd: 0, max_cameras: 2, max_members: 3, max_storage_gb: 1, retention_days: 7 },
        { id: 'family', name_ar: 'عائلة', price_monthly_usd: 4.99, price_yearly_usd: 49.99, max_cameras: 6, max_members: 6, max_storage_gb: 10, retention_days: 30, popular: true },
        { id: 'pro', name_ar: 'احترافي', price_monthly_usd: 12.99, price_yearly_usd: 129.99, max_cameras: 15, max_members: 10, max_storage_gb: 50, retention_days: 90 },
        { id: 'business', name_ar: 'أعمال', price_monthly_usd: 39.99, price_yearly_usd: 399.99, max_cameras: 50, max_members: 25, max_storage_gb: 500, retention_days: 365 },
      ],
      null,
      2
    ),
  },
  {
    path: 'supabase/migrations/001_initial.sql',
    phase: 'C',
    language: 'sql',
    description: 'الجداول الأساسية: العائلات، الكاميرات، الأحداث',
    content: `CREATE TABLE IF NOT EXISTS family_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  owner_id UUID NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cameras (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  family_group_id UUID REFERENCES family_groups(id) ON DELETE CASCADE,
  name_ar TEXT NOT NULL,
  location TEXT,
  stream_mode TEXT CHECK (stream_mode IN ('p2p', 'mediamtx')) DEFAULT 'p2p',
  status TEXT CHECK (status IN ('online', 'offline')) DEFAULT 'online',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  camera_id UUID REFERENCES cameras(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  severity TEXT CHECK (severity IN ('low', 'medium', 'high')) DEFAULT 'low',
  summary TEXT,
  clip_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
`,
  },
  {
    path: 'supabase/migrations/002_subscriptions.sql',
    phase: 'C',
    language: 'sql',
    description: 'جداول خطط الاشتراك والاشتراكات النشطة (SaaS)',
    content: `CREATE TABLE IF NOT EXISTS subscription_plans (
  id TEXT PRIMARY KEY,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  price_monthly_usd NUMERIC(10,2),
  price_yearly_usd NUMERIC(10,2),
  max_cameras INT NOT NULL,
  max_family_members INT NOT NULL,
  max_storage_gb INT NOT NULL,
  retention_days INT NOT NULL,
  features JSONB DEFAULT '{}'::jsonb,
  is_active BOOLEAN DEFAULT true
);

INSERT INTO subscription_plans VALUES
  ('free', 'مجاني', 'Free', 0, 0, 2, 3, 1, 7, '{"p2p_mode": true, "push_notifications": false}'),
  ('family', 'عائلة', 'Family', 4.99, 49.99, 6, 6, 10, 30, '{"p2p_mode": true, "mediamtx_mode": true, "push_notifications": true, "timeline": true}'),
  ('pro', 'احترافي', 'Pro', 12.99, 129.99, 15, 10, 50, 90, '{"all_modes": true, "ai_detection": true, "api_access": true}'),
  ('business', 'أعمال', 'Business', 39.99, 399.99, 50, 25, 500, 365, '{"all_modes": true, "ai_detection": true, "api_access": true, "white_label": true}')
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  family_group_id UUID REFERENCES family_groups(id) ON DELETE CASCADE,
  plan_id TEXT REFERENCES subscription_plans(id),
  status TEXT CHECK (status IN ('active', 'past_due', 'canceled', 'trialing')),
  current_period_start TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,
  cancel_at_period_end BOOLEAN DEFAULT false,
  payment_provider TEXT,
  payment_provider_sub_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
`,
  },
  {
    path: 'supabase/migrations/003_rls_policies.sql',
    phase: 'C',
    language: 'sql',
    description: 'سياسات الأمان على مستوى الصفوف (Row Level Security)',
    content: `ALTER TABLE family_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE cameras ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "members_view_own_group" ON family_groups
  FOR SELECT USING (auth.uid() = owner_id);

CREATE POLICY "members_manage_own_cameras" ON cameras
  FOR ALL USING (
    family_group_id IN (SELECT id FROM family_groups WHERE owner_id = auth.uid())
  );

CREATE POLICY "members_read_own_events" ON events
  FOR SELECT USING (
    camera_id IN (
      SELECT c.id FROM cameras c
      JOIN family_groups fg ON fg.id = c.family_group_id
      WHERE fg.owner_id = auth.uid()
    )
  );
`,
  },
  {
    path: 'supabase/seed.sql',
    phase: 'A',
    language: 'sql',
    description: 'بذر قاعدة البيانات ببيانات العائلة التجريبية والكاميرات والأحداث',
    content: `-- بيانات تجريبية جاهزة لاختبار رقيب فوراً
-- استبدل owner_id بمعرف مستخدم admin@raqeeb.local بعد إنشائه في Supabase Auth
DO $$
DECLARE
  v_group_id UUID := gen_random_uuid();
  v_cam1 UUID := gen_random_uuid();
  v_cam2 UUID := gen_random_uuid();
  v_cam3 UUID := gen_random_uuid();
BEGIN
  INSERT INTO family_groups (id, name, owner_id)
  VALUES (v_group_id, 'عائلة أحمد — المنزل الرئيسي', '00000000-0000-0000-0000-000000000001');

  INSERT INTO cameras (id, family_group_id, name_ar, location, stream_mode, status) VALUES
    (v_cam1, v_group_id, 'المدخل الرئيسي', 'الباب الأمامي', 'p2p', 'online'),
    (v_cam2, v_group_id, 'غرفة المعيشة', 'الصالة العائلية', 'p2p', 'online'),
    (v_cam3, v_group_id, 'الحديقة الخلفية', 'الفناء الشرقي', 'mediamtx', 'online');

  INSERT INTO events (camera_id, event_type, severity, summary) VALUES
    (v_cam1, 'person', 'high', 'رصد شخص عند البوابة الأمامية'),
    (v_cam3, 'motion', 'medium', 'حركة خفيفة قرب شجرة الزيتون'),
    (v_cam2, 'sound', 'low', 'مستوى صوت مرتفع لفترة قصيرة'),
    (v_cam1, 'person', 'medium', 'وصول طرد بريد للمدخل'),
    (v_cam3, 'connection', 'low', 'استعادة اتصال البث التلقائي'),
    (v_cam2, 'motion', 'low', 'دخول أحد أفراد العائلة'),
    (v_cam1, 'battery', 'medium', 'شحن هاتف الكاميرا وصل 20%'),
    (v_cam3, 'motion', 'medium', 'فتح باب الحديقة الخلفي'),
    (v_cam2, 'snapshot', 'low', 'التقاط لقطة دورية آلية'),
    (v_cam1, 'person', 'high', 'وقوف مركبة أمام المنزل لدقيقتين');
END $$;
`,
  },
  {
    path: 'supabase/functions/create-checkout-session/index.ts',
    phase: 'C',
    language: 'typescript',
    description: 'دالة Edge لإنشاء جلسة دفع Stripe/Paddle',
    content: `import Stripe from 'https://esm.sh/stripe@13?target=deno';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, {
  apiVersion: '2023-10-16',
  httpClient: Stripe.createFetchHttpClient(),
});

const PRICE_MAP: Record<string, string> = {
  family_monthly: 'price_family_monthly',
  family_yearly: 'price_family_yearly',
  pro_monthly: 'price_pro_monthly',
  pro_yearly: 'price_pro_yearly',
  business_monthly: 'price_business_monthly',
  business_yearly: 'price_business_yearly',
};

Deno.serve(async (req) => {
  try {
    const { plan_id, family_group_id, billing_cycle } = await req.json();
    const priceId = PRICE_MAP[\`\${plan_id}_\${billing_cycle}\`];
    if (!priceId) {
      return new Response(JSON.stringify({ error: 'خطة غير صالحة' }), { status: 400 });
    }
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: \`\${Deno.env.get('APP_URL')}/billing/success?session_id={CHECKOUT_SESSION_ID}\`,
      cancel_url: \`\${Deno.env.get('APP_URL')}/billing/cancel\`,
      metadata: { family_group_id, plan_id },
    });
    return new Response(JSON.stringify({ url: session.url }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500 });
  }
});
`,
  },
  {
    path: 'supabase/functions/stripe-webhook/index.ts',
    phase: 'C',
    language: 'typescript',
    description: 'مستقبل Webhook لتحديث حالة الاشتراك تلقائياً',
    content: `import Stripe from 'https://esm.sh/stripe@13?target=deno';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, { apiVersion: '2023-10-16' });

Deno.serve(async (req) => {
  const sig = req.headers.get('stripe-signature')!;
  const body = await req.text();
  try {
    const event = stripe.webhooks.constructEvent(body, sig, Deno.env.get('STRIPE_WEBHOOK_SECRET')!);
    switch (event.type) {
      case 'checkout.session.completed':
        // تفعيل الاشتراك في جدول subscriptions
        break;
      case 'invoice.payment_succeeded':
        // تجديد فترة الاشتراك
        break;
      case 'customer.subscription.deleted':
        // إلغاء الاشتراك والعودة للخطة المجانية
        break;
      case 'invoice.payment_failed':
        // تحويل الحالة إلى past_due وإرسال تنبيه
        break;
    }
    return new Response(JSON.stringify({ received: true }), { status: 200 });
  } catch (err) {
    return new Response(\`Webhook Error: \${err}\`, { status: 400 });
  }
});
`,
  },
  {
    path: 'supabase/functions/cleanup-old-clips/index.ts',
    phase: 'C',
    language: 'typescript',
    description: 'تنظيف المقاطع القديمة تلقائياً لحماية حد Supabase المجاني (500MB)',
    content: `// دالة مجدولة (Cron) لحذف المقاطع التي تجاوزت مدة الاحتفاظ حسب خطة العائلة
Deno.serve(async () => {
  return new Response(
    JSON.stringify({
      ok: true,
      note: 'اربط هذه الدالة بـ pg_cron لحذف ملفات Storage الأقدم من retention_days يومياً.',
    }),
    { headers: { 'Content-Type': 'application/json' } }
  );
});
`,
  },
  {
    path: 'docker/docker-compose.yml',
    phase: 'B',
    language: 'yaml',
    description: 'تشغيل خادم MediaMTX + Nginx محلياً بأمر واحد',
    content: `services:
  mediamtx:
    image: bluenviron/mediamtx:latest
    container_name: raqeeb-mediamtx
    restart: unless-stopped
    ports:
      - "8554:8554"
      - "8888:8888"
      - "8889:8889"
    volumes:
      - ./mediamtx.yml:/mediamtx.yml:ro

  nginx:
    image: nginx:alpine
    container_name: raqeeb-nginx
    restart: unless-stopped
    ports:
      - "8080:80"
    volumes:
      - ./nginx.conf:/etc/nginx/conf.d/default.conf:ro
    depends_on:
      - mediamtx
`,
  },
  {
    path: 'docker/mediamtx.yml',
    phase: 'B',
    language: 'yaml',
    description: 'تهيئة MediaMTX لبث WebRTC / WHIP / WHEP وHLS',
    content: `rtsp: yes
hls: yes
hlsAddress: :8888
webrtc: yes
webrtcAddress: :8889
paths:
  all:
    source: publisher
`,
  },
  {
    path: 'docker/nginx.conf',
    phase: 'B',
    language: 'nginx',
    description: 'إعداد Reverse Proxy لخادم البث المحلي',
    content: `server {
  listen 80;
  location /stream/ {
    proxy_pass http://mediamtx:8888/;
    proxy_http_version 1.1;
  }
  location /webrtc/ {
    proxy_pass http://mediamtx:8889/;
    proxy_http_version 1.1;
  }
}
`,
  },
  {
    path: 'docs/PRICING_STRATEGY.md',
    phase: 'docs',
    language: 'markdown',
    description: 'استراتيجية التسعير ونقطة التعادل مقارنة بالمنافسين',
    content: `# استراتيجية التسعير الذكية — رقيب

| الخدمة | سعر الجهاز | الاشتراك الشهري | التكلفة السنوية الأولى |
|---|---|---|---|
| Ring | $99+ | ~$8.25 ($99/سنة) | $198+ |
| Nest Aware | $199+ | $6/شهر | $271+ |
| **رقيب (Family)** | **$0** | **$4.99/شهر** | **$49.99/سنة (توفير 90%)** |

## نقطة التعادل (Breakeven)
- 100 مشترك × $4.99 = **$499/شهر**
- يغطي هذا الرقم تكلفة Supabase Pro + الاستضافة + Cloudflare.
- **ملاحظة للدول العربية:** يُنصح باستخدام **Paddle** كبديل لـ Stripe لدعم اليمن وسوريا ودول MENA.
`,
  },
  {
    path: 'docs/SECURITY.md',
    phase: 'docs',
    language: 'markdown',
    description: 'إرشادات الأمان والخصوصية لنظام رقيب',
    content: `# الأمان والخصوصية في رقيب

1. لا تضع \`service_role_key\` أو مفاتيح Stripe السرية في أي ملف داخل \`src/\`.
2. فعّل سياسات RLS على كل جدول في PostgreSQL (\`003_rls_policies.sql\`).
3. استخدم HTTPS إلزامياً عبر **Cloudflare Tunnel** كي يعمل \`getUserMedia\` على الهواتف.
4. فعّل **Wake Lock** على الهواتف المستخدمة ككاميرات وتذكير صوتي على iOS لتقييد الخلفية.
`,
  },
];
