import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { Locale } from '../types';

interface Props {
  locale: Locale;
}

export function PWAInstallButton({ locale }: Props) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="w-full flex items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>{locale === 'ar' ? 'تثبيت كتطبيق (PWA)' : 'Install App (PWA)'}</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className="w-full flex items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors cursor-pointer whitespace-nowrap"
      >
        <Smartphone className="w-3.5 h-3.5 shrink-0" />
        <span>{isIOS ? (locale === 'ar' ? 'تثبيت على iPhone' : 'Install on iOS') : (locale === 'ar' ? 'دليل التثبيت على الهاتف' : 'Mobile Install Guide')}</span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 shadow-xl">
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {locale === 'ar' ? 'تثبيت رقيب على الهاتف (PWA)' : 'Install Raqeeb on Mobile (PWA)'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label={locale === 'ar' ? 'إغلاق' : 'Close'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              <p>
                {locale === 'ar'
                  ? '1. على iPhone / iPad (Safari): اضغط زر المشاركة أسفل الشاشة ثم اختر "إضافة إلى الشاشة الرئيسية".'
                  : '1. On iPhone / iPad (Safari): Tap the Share icon and select "Add to Home Screen".'}
              </p>
              <p>
                {locale === 'ar'
                  ? '2. على Android (Chrome): افتح القائمة العلوية واختر "تثبيت التطبيق" أو "الإضافة إلى الشاشة الرئيسية".'
                  : '2. On Android (Chrome): Open the browser menu and select "Install app" or "Add to Home screen".'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {locale === 'ar'
                  ? 'يعمل التطبيق بدون إنترنت لحفظ الأحداث محلياً ومزامنتها تلقائياً عند عودة الاتصال. لتشغيل الكاميرا على الهواتف عبر الشبكة المحلية يلزم HTTPS (Cloudflare Tunnel مجاني).'
                  : 'Events cache offline and sync automatically when online. HTTPS (e.g., free Cloudflare Tunnel) is required for mobile camera access.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full rounded-lg bg-sky-600 hover:bg-sky-500 px-4 py-2 text-sm font-medium text-white transition-colors cursor-pointer"
            >
              {locale === 'ar' ? 'حسناً' : 'Done'}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
