import { WifiOff } from 'lucide-react';
import type { Locale } from '../types';

interface Props {
  locale: Locale;
  isOnline: boolean;
  pendingCount: number;
  onSyncNow: () => void;
}

/** شريط الحالة السفلية (SAP Horizon Critical Banner) لوضع Offline والأحداث المعلقة */
export function OfflineBanner({ locale, isOnline, pendingCount, onSyncNow }: Props) {
  if (isOnline && pendingCount === 0) return null;

  return (
    <div
      className="fixed bottom-4 start-4 z-50 flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-white border"
      style={{
        backgroundColor: 'var(--sapCriticalColor)',
        borderColor: 'rgba(255,255,255,0.2)',
        borderRadius: 'var(--sapRadius-M)',
        boxShadow: 'var(--sapShadow-M)',
      }}
      role="status"
      aria-live="polite"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>
        {!isOnline
          ? locale === 'ar'
            ? 'وضع غير متصل — تُحفظ الأحداث محلياً'
            : 'Offline mode — caching locally'
          : locale === 'ar'
            ? 'أحداث بانتظار المزامنة'
            : 'Pending cloud sync'}
      </span>
      {pendingCount > 0 && (
        <span className="rounded bg-black/25 px-1.5 py-0.5 font-mono text-[11px] tabular-nums">
          {pendingCount}
        </span>
      )}
      {isOnline && pendingCount > 0 && (
        <button
          type="button"
          onClick={onSyncNow}
          className="underline underline-offset-2 hover:opacity-90 cursor-pointer whitespace-nowrap sap-focus"
        >
          {locale === 'ar' ? 'مزامنة الآن' : 'Sync now'}
        </button>
      )}
    </div>
  );
}
