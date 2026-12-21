# 🚀 دليل الرفع على GitHub

## 1. أنشئ Repository على GitHub

1. افتح: `https://github.com/new`
2. املأ:
   - **Repository name**: `raqeeb`
   - **Visibility**: 🔒 **Private** (مهم!)
   - **Initialize**: ❌ (بدون README / `.gitignore` / License)
3. اضغط **Create repository**
4. انسخ الرابط (مثل: `https://github.com/USERNAME/raqeeb.git`)

## 2. ارفع الكود

```bash
cd ~/raqeeb-main
git init
git branch -M main
git add -A
git status  # تحقق قبل الرفع!
git commit -m "feat: رقيب — نظام مراقبة منزلية موحّد"
git remote add origin https://github.com/USERNAME/raqeeb.git
git push -u origin main
```

## 3. تحقق من الأمان

```bash
# تأكد أن .env غير مرفوع
git ls-files | grep -E "^\.env$" && echo "❌ .env مرفوع!" || echo "✅ آمن"

# تأكد من عدم وجود مفاتيح في الكود
git ls-files | xargs grep -l "sb_publishable" 2>/dev/null | grep -v "\.example\|\.md" || echo "✅ لا تسريب"
```

## 4. اربط Vercel بـ GitHub (نشر تلقائي)

1. اذهب إلى: `https://vercel.com/dashboard`
2. اختر مشروع `raqeeb`
3. **Settings → Git → Connect Git Repository**
4. اختر `USERNAME/raqeeb`
5. ✅ من الآن: كل `git push` → نشر تلقائي

## 5. Environment Variables في Vercel

تأكد من وجودها في **Settings → Environment Variables**:

| Key | Value | Environments |
|---|---|---|
| `VITE_SUPABASE_URL` | `https://YOUR-PROJECT.supabase.co` | Production, Preview, Development |
| `VITE_SUPABASE_ANON_KEY` | `YOUR_PUBLIC_ANON_OR_PUBLISHABLE_KEY` | Production, Preview, Development |
| `VITE_MODE` | `supabase` | Production, Preview, Development |

## 6. GitHub Actions (CI/CD)

تم تجهيز `.github/workflows/ci.yml` ليشغّل تلقائياً عند كل `push` أو `pull_request` على `main`:
- تثبيت الحزم (`npm install --legacy-peer-deps --no-audit --no-fund`)
- فحص TypeScript (`npm run lint`)
- بناء الإنتاج (`npm run build`)
- رفع ناتج البناء `dist/` كـ Artifact
