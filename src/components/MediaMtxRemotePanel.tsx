import { useState } from 'react';
import { CheckCircle2, Radio, RefreshCw, XCircle } from 'lucide-react';
import { useAppStore } from '../store/appStore';
import type { Locale } from '../types';

interface Props {
  locale: Locale;
}

/** لوحة إدارة MediaMTX Control API (:9997) المحلية/الآمنة */
export function MediaMtxRemotePanel({ locale }: Props) {
  const mediamtxApiUrl = useAppStore((s) => s.mediamtxApiUrl);
  const setMediamtxApiUrl = useAppStore((s) => s.setMediamtxApiUrl);
  const [status, setStatus] = useState<'idle' | 'checking' | 'online' | 'unreachable'>('idle');
  const [pathsCount, setPathsCount] = useState<number | null>(null);

  const checkHealth = async () => {
    setStatus('checking');
    try {
      const base = mediamtxApiUrl.replace(/\/$/, '');
      const res = await fetch(`${base}/v3/paths/list`, { method: 'GET' });
      if (!res.ok) throw new Error('HTTP error');
      const data = await res.json();
      setPathsCount(Array.isArray(data.items) ? data.items.length : 0);
      setStatus('online');
    } catch {
      setPathsCount(null);
      setStatus('unreachable');
    }
  };

  return (
    <section className="sap-card p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold flex items-center gap-2" style={{ color: 'var(--sapTextColor)' }}>
            <Radio className="w-4 h-4" style={{ color: 'var(--sapBrandColor)' }} />
            <span>{locale === 'ar' ? 'خادم MediaMTX Control API (:9997)' : 'MediaMTX Remote API (:9997)'}</span>
          </h3>
          <p className="mt-1 text-xs" style={{ color: 'var(--sapContent_LabelColor)' }}>
            {locale === 'ar'
              ? 'أبقِ المنفذ محلياً (127.0.0.1:9997) أو خلف Cloudflare Access لحماية إعدادات البث.'
              : 'Keep port 9997 bound locally (127.0.0.1:9997) or behind Cloudflare Access.'}
          </p>
        </div>

        {status === 'online' && (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--sapPositiveColor)' }}>
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {locale === 'ar' ? `متصل (${pathsCount ?? 0} مسار)` : `Online (${pathsCount ?? 0} paths)`}
            </span>
          </span>
        )}
        {status === 'unreachable' && (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--sapCriticalColor)' }}>
            <XCircle className="w-4 h-4" />
            <span>
              {locale === 'ar' ? 'غير متاح محلياً الآن (تأكد من تشغيل Docker)' : 'Unreachable (ensure Docker is running)'}
            </span>
          </span>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="url"
          dir="ltr"
          value={mediamtxApiUrl}
          onChange={(e) => setMediamtxApiUrl(e.target.value)}
          className="sap-input flex-1 font-mono text-xs"
          aria-label="MediaMTX API URL"
        />
        <button
          type="button"
          onClick={checkHealth}
          disabled={status === 'checking'}
          className="sap-btn text-white whitespace-nowrap"
          style={{ backgroundColor: 'var(--sapBrandColor)' }}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${status === 'checking' ? 'animate-spin' : ''}`} />
          <span>{locale === 'ar' ? 'فحص الاتصال' : 'Check Status'}</span>
        </button>
      </div>
    </section>
  );
}
