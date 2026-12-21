import { useEffect, useState } from 'react';
import { BatteryCharging, Database, Lock } from 'lucide-react';
import { useAppStore } from '../store/appStore';
import { readBatteryStatus, type BatterySnapshot } from '../utils/battery';
import { isWakeLockSupported, releaseWakeLock, requestWakeLock } from '../utils/wakeLock';
import type { Locale } from '../types';

interface Props {
  locale: Locale;
  pendingCount: number;
}

/** لوحة حالة Offline Queue + Wake Lock + وضع توفير البطارية */
export function OfflineStatusPanel({ locale, pendingCount }: Props) {
  const batteryEcoMode = useAppStore((s) => s.batteryEcoMode);
  const setBatteryEcoMode = useAppStore((s) => s.setBatteryEcoMode);
  const wakeLockEnabled = useAppStore((s) => s.wakeLockEnabled);
  const setWakeLockEnabled = useAppStore((s) => s.setWakeLockEnabled);
  const [battery, setBattery] = useState<BatterySnapshot | null>(null);

  useEffect(() => {
    readBatteryStatus().then(setBattery).catch(() => {});
  }, []);

  const toggleWakeLock = async () => {
    if (wakeLockEnabled) {
      await releaseWakeLock();
      setWakeLockEnabled(false);
    } else {
      const ok = await requestWakeLock();
      setWakeLockEnabled(ok);
    }
  };

  return (
    <section className="sap-card p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--sapContent_LabelColor)' }}>
          <Database className="w-4 h-4" style={{ color: 'var(--sapBrandColor)' }} />
          <span>{locale === 'ar' ? 'طابور الأوفلاين (Dexie + localStorage)' : 'Offline Queue (Dexie)'}</span>
        </div>
        <p className="text-lg font-bold font-mono tabular-nums" style={{ color: 'var(--sapTextColor)' }}>
          {pendingCount} {locale === 'ar' ? 'حدث معلّق' : 'pending'}
        </p>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--sapTextColor)' }}>
            <Lock className="w-3.5 h-3.5" style={{ color: 'var(--sapPositiveColor)' }} />
            <span>{locale === 'ar' ? 'إبقاء الشاشة نشطة (Wake Lock)' : 'Screen Wake Lock'}</span>
          </p>
          <p className="text-[11px]" style={{ color: 'var(--sapContent_LabelColor)' }}>
            {isWakeLockSupported()
              ? locale === 'ar' ? 'مدعوم في هذا المتصفح' : 'Supported in browser'
              : locale === 'ar' ? 'غير مدعوم على هذا المتصفح' : 'Not supported'}
          </p>
        </div>
        <button
          type="button"
          onClick={toggleWakeLock}
          className="sap-btn border text-xs whitespace-nowrap"
          style={{
            borderColor: wakeLockEnabled ? 'var(--sapPositiveColor)' : 'var(--sapList_BorderColor)',
            color: wakeLockEnabled ? 'var(--sapPositiveColor)' : 'var(--sapTextColor)',
          }}
        >
          {wakeLockEnabled ? (locale === 'ar' ? 'مفعّل' : 'Active') : (locale === 'ar' ? 'تفعيل' : 'Enable')}
        </button>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--sapTextColor)' }}>
            <BatteryCharging className="w-3.5 h-3.5" style={{ color: 'var(--sapCriticalColor)' }} />
            <span>{locale === 'ar' ? 'وضع توفير البطارية' : 'Battery Eco Mode'}</span>
          </p>
          <p className="text-[11px] font-mono tabular-nums" style={{ color: 'var(--sapContent_LabelColor)' }}>
            {battery?.supported
              ? `${battery.levelPct}% ${battery.charging ? (locale === 'ar' ? 'يشحن' : 'charging') : ''}`
              : locale === 'ar' ? 'تقليل FPS تلقائياً' : 'Lower FPS when active'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setBatteryEcoMode(!batteryEcoMode)}
          className="sap-btn border text-xs whitespace-nowrap"
          style={{
            borderColor: batteryEcoMode ? 'var(--sapCriticalColor)' : 'var(--sapList_BorderColor)',
            color: batteryEcoMode ? 'var(--sapCriticalColor)' : 'var(--sapTextColor)',
          }}
        >
          {batteryEcoMode ? (locale === 'ar' ? 'نشط' : 'Eco On') : (locale === 'ar' ? 'إيقاف' : 'Off')}
        </button>
      </div>
    </section>
  );
}
