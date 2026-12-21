import { useState } from 'react';
import { Activity, Lock, Plus, RefreshCw, Server, Trash2 } from 'lucide-react';
import { ROLE_PERMS } from '../config/roles';
import { useAppStore } from '../store/appStore';
import type { IpCameraSourceItem, Locale } from '../types';

interface Props {
  locale: Locale;
  sources: IpCameraSourceItem[];
  onProbe: (id: string) => void;
  onDelete: (id: string) => void;
  onOpenAddModal: () => void;
}

/** قسم إدارة كاميرات IP (Dahua / Hikvision / ONVIF) وفق نظام تصميم SAP Horizon */
export function IpCamerasManager({
  locale,
  sources,
  onProbe,
  onDelete,
  onOpenAddModal,
}: Props) {
  const currentRole = useAppStore((s) => s.currentRole);
  const perms = ROLE_PERMS[currentRole];
  const [probingId, setProbingId] = useState<string | null>(null);

  const triggerProbe = (id: string) => {
    setProbingId(id);
    onProbe(id);
    window.setTimeout(() => setProbingId(null), 900);
  };

  return (
    <section className="sap-card overflow-hidden">
      <div
        className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b"
        style={{ borderColor: 'var(--sapList_BorderColor)' }}
      >
        <div>
          <h3 className="text-base font-bold flex items-center gap-2" style={{ color: 'var(--sapTextColor)' }}>
            <Server className="w-4 h-4" style={{ color: 'var(--raqeeb-accent-gold)' }} />
            <span>
              {locale === 'ar'
                ? 'كاميرات المراقبة IP (Dahua / Hikvision / ONVIF)'
                : 'IP Cameras Manager (Dahua / Hikvision / ONVIF)'}
            </span>
          </h3>
          <p className="mt-1 text-xs" style={{ color: 'var(--sapContent_LabelColor)' }}>
            {locale === 'ar'
              ? 'جميع روابط RTSP مقنّعة في الواجهة ومشفّرة عبر Edge Function قبل الحفظ.'
              : 'All RTSP URLs are masked in the UI and encrypted server-side via Edge Function.'}
          </p>
        </div>

        <button
          type="button"
          disabled={!perms.canManageIpCameras}
          onClick={onOpenAddModal}
          className="sap-btn text-white whitespace-nowrap"
          style={{ backgroundColor: 'var(--raqeeb-accent-gold)', color: '#0A192F' }}
        >
          <Plus className="w-4 h-4" />
          <span>{locale === 'ar' ? 'إضافة كاميرا IP' : 'Add IP Camera'}</span>
        </button>
      </div>

      {!perms.canManageIpCameras && (
        <div
          className="px-5 py-3 text-xs flex items-center gap-2 border-b"
          style={{
            borderColor: 'var(--sapList_BorderColor)',
            color: 'var(--sapCriticalColor)',
            backgroundColor: 'rgba(233, 115, 12, 0.08)',
          }}
        >
          <Lock className="w-3.5 h-3.5 shrink-0" />
          <span>
            {locale === 'ar'
              ? `الدور الحالي (${ROLE_PERMS[currentRole].labelAr}) لا يملك صلاحية تعديل أو حذف كاميرات IP.`
              : `Current role (${ROLE_PERMS[currentRole].labelEn}) cannot modify or delete IP cameras.`}
          </span>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr
              className="border-b"
              style={{
                borderColor: 'var(--sapList_TableBorderColor)',
                color: 'var(--sapContent_LabelColor)',
              }}
            >
              <th className="py-3 px-4 text-start font-semibold">{locale === 'ar' ? 'الكاميرا' : 'Camera'}</th>
              <th className="py-3 px-4 text-start font-semibold">{locale === 'ar' ? 'النوع' : 'Vendor'}</th>
              <th className="py-3 px-4 text-start font-semibold">{locale === 'ar' ? 'رابط RTSP (مقنّع)' : 'RTSP URL (Masked)'}</th>
              <th className="py-3 px-4 text-start font-semibold">MediaMTX Path</th>
              <th className="py-3 px-4 text-start font-semibold">{locale === 'ar' ? 'الحالة' : 'Status'}</th>
              <th className="py-3 px-4 text-start font-semibold">{locale === 'ar' ? 'إجراءات' : 'Actions'}</th>
            </tr>
          </thead>
          <tbody className="divide-y" style={{ borderColor: 'var(--sapList_TableBorderColor)' }}>
            {sources.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 px-4 text-center" style={{ color: 'var(--sapContent_LabelColor)' }}>
                  {locale === 'ar'
                    ? 'لم تتم إضافة كاميرات IP بعد. اضغط "إضافة كاميرا IP" لربط Dahua أو Hikvision.'
                    : 'No IP camera sources configured yet.'}
                </td>
              </tr>
            ) : (
              sources.map((src) => {
                const statusColor =
                  src.lastProbeStatus === 'online'
                    ? 'var(--sapPositiveColor)'
                    : src.lastProbeStatus === 'offline'
                      ? 'var(--sapNegativeColor)'
                      : 'var(--sapInformativeColor)';
                const statusLabel =
                  src.lastProbeStatus === 'online'
                    ? locale === 'ar' ? 'متصل' : 'Online'
                    : src.lastProbeStatus === 'offline'
                      ? locale === 'ar' ? 'غير متصل' : 'Offline'
                      : src.lastProbeStatus === 'testing'
                        ? locale === 'ar' ? 'جاري الفحص...' : 'Testing...'
                        : locale === 'ar' ? 'مسجّل' : 'Registered';

                return (
                  <tr key={src.id} className="sap-table-row transition-colors">
                    <td className="py-3 px-4 font-semibold" style={{ color: 'var(--sapTextColor)' }}>
                      {locale === 'ar' ? src.nameAr : src.nameEn}
                    </td>
                    <td className="py-3 px-4 font-mono uppercase" style={{ color: 'var(--sapContent_LabelColor)' }}>
                      {src.vendor}
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px]" dir="ltr" style={{ color: 'var(--sapTextColor)' }}>
                      {src.maskedRtspUrl}
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px]" dir="ltr" style={{ color: 'var(--sapBrandColor)' }}>
                      /{src.mediamtxPath}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1.5 font-medium" style={{ color: statusColor }}>
                        <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: statusColor }} />
                        <span>{statusLabel}</span>
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => triggerProbe(src.id)}
                          disabled={!perms.canManageIpCameras || probingId === src.id}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium border sap-focus cursor-pointer disabled:opacity-40"
                          style={{ borderColor: 'var(--sapList_BorderColor)', color: 'var(--sapBrandColor)' }}
                        >
                          {probingId === src.id ? (
                            <RefreshCw className="w-3 h-3 animate-spin" />
                          ) : (
                            <Activity className="w-3 h-3" />
                          )}
                          <span>{locale === 'ar' ? 'اختبار' : 'Probe'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(src.id)}
                          disabled={!perms.canManageIpCameras}
                          aria-label={locale === 'ar' ? 'حذف' : 'Delete'}
                          className="p-1.5 rounded sap-focus cursor-pointer disabled:opacity-40"
                          style={{ color: 'var(--sapNegativeColor)' }}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
