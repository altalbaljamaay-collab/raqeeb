import { useMemo, useState } from 'react';
import { Bell, BatteryLow, Camera, CheckCircle2, Search, UserCheck, Volume2, Wifi } from 'lucide-react';
import type { Locale, SecurityEvent } from '../types';

interface Props {
  locale: Locale;
  events: SecurityEvent[];
  onClearEvents: () => void;
}

function formatRelative(iso: string, locale: Locale): string {
  const diffMin = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (diffMin < 1) return locale === 'ar' ? 'الآن' : 'Just now';
  if (diffMin < 60) return locale === 'ar' ? `منذ ${diffMin} د` : `${diffMin}m ago`;
  const hrs = Math.round(diffMin / 60);
  return locale === 'ar' ? `منذ ${hrs} س` : `${hrs}h ago`;
}

export function EventsTimelineView({ locale, events, onClearEvents }: Props) {
  const [severityFilter, setSeverityFilter] = useState<'all' | SecurityEvent['severity']>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((e) => {
      const okSev = severityFilter === 'all' || e.severity === severityFilter;
      const okQ =
        !q ||
        e.titleAr.toLowerCase().includes(q) ||
        e.titleEn.toLowerCase().includes(q) ||
        e.cameraNameAr.toLowerCase().includes(q) ||
        e.cameraNameEn.toLowerCase().includes(q);
      return okSev && okQ;
    });
  }, [events, severityFilter, query]);

  const iconFor = (type: SecurityEvent['type']) => {
    switch (type) {
      case 'person':
        return <UserCheck className="w-4 h-4" />;
      case 'battery':
        return <BatteryLow className="w-4 h-4" />;
      case 'sound':
        return <Volume2 className="w-4 h-4" />;
      case 'connection':
        return <Wifi className="w-4 h-4" />;
      case 'snapshot':
        return <Camera className="w-4 h-4" />;
      default:
        return <Bell className="w-4 h-4" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            {locale === 'ar' ? 'سجل الأحداث والخط الزمني' : 'Security Events Timeline'}
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {locale === 'ar'
              ? 'يتم حفظ الأحداث محلياً عند انقطاع الإنترنت ومزامنتها تلقائياً.'
              : 'Events cache locally while offline and sync automatically when reconnected.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onClearEvents}
          className="self-start rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          {locale === 'ar' ? 'مسح السجل' : 'Clear log'}
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          {(['all', 'high', 'medium', 'low'] as const).map((sev) => (
            <button
              key={sev}
              type="button"
              onClick={() => setSeverityFilter(sev)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                severityFilter === sev
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {sev === 'all'
                ? locale === 'ar' ? 'الكل' : 'All'
                : sev === 'high'
                  ? locale === 'ar' ? 'مرتفع' : 'High'
                  : sev === 'medium'
                    ? locale === 'ar' ? 'متوسط' : 'Medium'
                    : locale === 'ar' ? 'منخفض' : 'Low'}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-2.5" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={locale === 'ar' ? 'ابحث في الأحداث...' : 'Filter events...'}
            className="w-56 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 ps-8 pe-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
          />
        </div>
      </div>

      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] divide-y divide-slate-100 dark:divide-slate-800/70">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            {locale === 'ar' ? 'لا توجد أحداث مطابقة للفلتر الحالي.' : 'No events match your current filter.'}
          </div>
        ) : (
          filtered.map((ev) => {
            const sevColor =
              ev.severity === 'high'
                ? 'text-red-500'
                : ev.severity === 'medium'
                  ? 'text-amber-500'
                  : 'text-sky-500';
            const sevText =
              ev.severity === 'high'
                ? locale === 'ar' ? 'أولوية عالية' : 'High'
                : ev.severity === 'medium'
                  ? locale === 'ar' ? 'تنبيه متوسط' : 'Medium'
                  : locale === 'ar' ? 'عادي' : 'Normal';

            return (
              <div key={ev.id} className="px-5 py-4 flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/35">
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className={`shrink-0 ${sevColor}`}>{iconFor(ev.type)}</span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {locale === 'ar' ? ev.titleAr : ev.titleEn}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                      {locale === 'ar' ? ev.cameraNameAr : ev.cameraNameEn} · {sevText}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {ev.synced ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <span className="text-amber-500 font-sans text-[11px]">
                      {locale === 'ar' ? 'بانتظار المزامنة' : 'Pending sync'}
                    </span>
                  )}
                  <span className="whitespace-nowrap">{formatRelative(ev.timestamp, locale)}</span>
                </div>
              </div>
            );
          })
        )}
      </section>
    </div>
  );
}
