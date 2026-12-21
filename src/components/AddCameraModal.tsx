import { useMemo, useState } from 'react';
import { Camera, Lock, X } from 'lucide-react';
import { CAMERA_KIND_LIST, maskRtspUrl } from '../config/cameraKinds';
import { useAppStore } from '../store/appStore';
import { isSupabaseReady, supabase } from '../supabase/client';
import type {
  CameraItem,
  CameraKind,
  IpCameraSourceItem,
  IpCameraVendor,
  Locale,
} from '../types';

interface Props {
  locale: Locale;
  isOpen: boolean;
  familyGroupId: string | null;
  onClose: () => void;
  onSaveCamera: (camera: CameraItem, ipSource?: IpCameraSourceItem) => void;
}

export function AddCameraModal({
  locale,
  isOpen,
  familyGroupId,
  onClose,
  onSaveCamera,
}: Props) {
  // اختيار المرجع المستقر من Zustand ثم التصفية بـ useMemo لمنع حلقة التحديث اللانهائية (#185)
  const allProperties = useAppStore((s) => s.properties);
  const properties = useMemo(
    () => allProperties.filter((p) => p.id !== 'all'),
    [allProperties]
  );
  const [kind, setKind] = useState<CameraKind>('phone_p2p');
  const [nameAr, setNameAr] = useState('');
  const [locationAr, setLocationAr] = useState('');
  const [propertyId, setPropertyId] = useState('main-home');

  // حقول ديناميكية حسب النوع
  const [room, setRoom] = useState('raqeeb-room-1');
  const [whipUrl, setWhipUrl] = useState('http://localhost:8889/cam1/whip');
  const [whepUrl, setWhepUrl] = useState('http://localhost:8889/cam1/whep');
  const [hlsUrl, setHlsUrl] = useState('http://localhost:8888/cam1/index.m3u8');
  const [vendor, setVendor] = useState<IpCameraVendor>('dahua');
  const [rtspUrl, setRtspUrl] = useState('');
  const [mediamtxPath, setMediamtxPath] = useState('dahua_front');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const resetForm = () => {
    setNameAr('');
    setLocationAr('');
    setRtspUrl('');
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!nameAr.trim()) {
      setError(locale === 'ar' ? 'يرجى إدخال اسم الكاميرا.' : 'Please enter a camera name.');
      return;
    }

    if (kind === 'ip_camera' && !rtspUrl.trim().toLowerCase().startsWith('rtsp')) {
      setError(
        locale === 'ar'
          ? 'يرجى إدخال رابط RTSP صالح (يبدأ بـ rtsp://).'
          : 'Please enter a valid RTSP URL starting with rtsp://.'
      );
      return;
    }

    setSaving(true);
    try {
      const id = `cam-${Date.now()}`;
      const masked = kind === 'ip_camera' ? maskRtspUrl(rtspUrl) : undefined;
      const mode = kind === 'phone_p2p' || kind === 'local_device' || kind === 'simulated' ? 'p2p' : 'mediamtx';

      const newCamera: CameraItem = {
        id,
        nameAr: nameAr.trim(),
        nameEn: nameAr.trim(),
        locationAr: locationAr.trim() || (locale === 'ar' ? 'موقع مخصص' : 'Custom Location'),
        locationEn: locationAr.trim() || 'Custom Location',
        device:
          kind === 'ip_camera'
            ? `${vendor.toUpperCase()} IP Cam`
            : kind === 'phone_p2p'
              ? 'PeerJS Mobile'
              : kind === 'phone_whip'
                ? 'WHIP Phone'
                : kind === 'hls'
                  ? 'HLS Stream'
                  : 'Browser Camera',
        resolution: '1080p',
        mode,
        status: 'online',
        imageUrl: '/src/assets/images/cam_front_entrance_1797797952763.jpg',
        batteryPct: 100,
        nightVision: kind === 'ip_camera',
        latencyMsP2P: 260,
        latencyMsMediaMTX: 850,
        fps: 24,
        cameraKind: kind,
        tenantProperty: propertyId,
        streamConfig: {
          room: kind === 'phone_p2p' ? room.trim() : undefined,
          whipUrl: kind === 'phone_whip' ? whipUrl.trim() : undefined,
          whepUrl: kind === 'phone_whip' || kind === 'ip_camera' ? whepUrl.trim() : undefined,
          hlsUrl: kind === 'phone_whip' || kind === 'ip_camera' || kind === 'hls' ? hlsUrl.trim() : undefined,
          vendor: kind === 'ip_camera' ? vendor : undefined,
          mediamtxPath: kind === 'ip_camera' ? mediamtxPath.trim() : undefined,
          maskedRtspUrl: masked,
        },
      };

      let ipSource: IpCameraSourceItem | undefined;
      if (kind === 'ip_camera') {
        ipSource = {
          id: `ipsrc-${Date.now()}`,
          cameraId: id,
          nameAr: newCamera.nameAr,
          nameEn: newCamera.nameEn,
          vendor,
          maskedRtspUrl: masked || 'rtsp://***:***@host:554',
          mediamtxPath: mediamtxPath.trim(),
          hlsUrl: hlsUrl.trim(),
          isActive: true,
          lastProbe: new Date().toISOString(),
          lastProbeStatus: 'registered',
        };

        // إذا كان المستخدم متصلاً بـ Supabase الحقيقي، أرسل رابط RTSP عبر Edge Function فقط لتشفيره
        if (isSupabaseReady && supabase && familyGroupId) {
          await supabase.functions
            .invoke('register-ip-camera', {
              body: {
                camera_id: id,
                vendor,
                rtsp_url: rtspUrl.trim(),
                mediamtx_path: mediamtxPath.trim(),
              },
            })
            .catch(() => {
              // لا نُفشل الواجهة إذا لم تُنشر Edge Function بعد
            });
        }
      }

      onSaveCamera(newCamera, ipSource);
      resetForm();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-camera-dialog-title"
    >
      <div className="sap-dialog w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* رأس الحوار وفق معيار SAP Fiori Dialog */}
        <div
          className="flex items-center justify-between gap-4 px-6 py-4 border-b"
          style={{ borderColor: 'var(--sapList_BorderColor)' }}
        >
          <div className="flex items-center gap-2.5">
            <Camera className="w-5 h-5" style={{ color: 'var(--sapBrandColor)' }} />
            <h2
              id="add-camera-dialog-title"
              className="text-base font-bold"
              style={{ color: 'var(--sapTextColor)' }}
            >
              {locale === 'ar' ? 'إضافة كاميرا جديدة (المنصة الموحّدة)' : 'Add Unified Camera'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded hover:opacity-75 sap-focus cursor-pointer"
            aria-label={locale === 'ar' ? 'إغلاق' : 'Close'}
            style={{ color: 'var(--sapContent_LabelColor)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* جسم الحوار */}
        <form id="add-camera-form" onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-5">
          {/* اختيار النوع (6 أنواع) */}
          <div className="space-y-2">
            <p className="text-xs font-semibold" style={{ color: 'var(--sapContent_LabelColor)' }}>
              {locale === 'ar' ? 'نوع الكاميرا' : 'Camera Source Type'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {CAMERA_KIND_LIST.map((meta) => {
                const selected = kind === meta.id;
                return (
                  <button
                    key={meta.id}
                    type="button"
                    onClick={() => {
                      setKind(meta.id);
                      setError(null);
                    }}
                    className="text-start p-3 rounded border transition-colors sap-focus cursor-pointer"
                    style={{
                      borderRadius: 'var(--sapRadius-S)',
                      borderColor: selected ? 'var(--sapBrandColor)' : 'var(--sapList_BorderColor)',
                      backgroundColor: selected ? 'rgba(10, 110, 209, 0.12)' : 'transparent',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold" style={{ color: 'var(--sapTextColor)' }}>
                        {locale === 'ar' ? meta.labelAr : meta.labelEn}
                      </span>
                      <span
                        className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded"
                        style={{ backgroundColor: meta.badgeBg, color: meta.dotColor }}
                      >
                        {meta.shortCode}
                      </span>
                    </div>
                    <p
                      className="mt-1 text-[11px] leading-snug"
                      style={{ color: 'var(--sapContent_LabelColor)' }}
                    >
                      {locale === 'ar' ? meta.descriptionAr : meta.descriptionEn}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* بيانات عامة */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="cam-name" className="block text-xs font-medium mb-1" style={{ color: 'var(--sapContent_LabelColor)' }}>
                {locale === 'ar' ? 'اسم الكاميرا *' : 'Camera Name *'}
              </label>
              <input
                id="cam-name"
                type="text"
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                placeholder={locale === 'ar' ? 'مثال: بوابة الشارع' : 'e.g. Street Gate'}
                className="sap-input w-full"
              />
            </div>
            <div>
              <label htmlFor="cam-location" className="block text-xs font-medium mb-1" style={{ color: 'var(--sapContent_LabelColor)' }}>
                {locale === 'ar' ? 'الموقع' : 'Location'}
              </label>
              <input
                id="cam-location"
                type="text"
                value={locationAr}
                onChange={(e) => setLocationAr(e.target.value)}
                placeholder={locale === 'ar' ? 'الدور الأرضي' : 'Ground floor'}
                className="sap-input w-full"
              />
            </div>
            <div>
              <label htmlFor="cam-property" className="block text-xs font-medium mb-1" style={{ color: 'var(--sapContent_LabelColor)' }}>
                {locale === 'ar' ? 'العقار' : 'Property'}
              </label>
              <select
                id="cam-property"
                value={propertyId}
                onChange={(e) => setPropertyId(e.target.value)}
                className="sap-input w-full"
              >
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {locale === 'ar' ? p.nameAr : p.nameEn}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* الحقول الديناميكية */}
          {kind === 'phone_p2p' && (
            <div>
              <label htmlFor="cam-room" className="block text-xs font-medium mb-1" style={{ color: 'var(--sapContent_LabelColor)' }}>
                {locale === 'ar' ? 'رمز الغرفة (PeerJS Room Code)' : 'PeerJS Room Code'}
              </label>
              <input
                id="cam-room"
                type="text"
                dir="ltr"
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                className="sap-input w-full font-mono"
              />
            </div>
          )}

          {kind === 'phone_whip' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="cam-whip" className="block text-xs font-medium mb-1" style={{ color: 'var(--sapContent_LabelColor)' }}>
                  WHIP Publish URL
                </label>
                <input
                  id="cam-whip"
                  type="url"
                  dir="ltr"
                  value={whipUrl}
                  onChange={(e) => setWhipUrl(e.target.value)}
                  className="sap-input w-full font-mono text-xs"
                />
              </div>
              <div>
                <label htmlFor="cam-whep" className="block text-xs font-medium mb-1" style={{ color: 'var(--sapContent_LabelColor)' }}>
                  WHEP Playback URL
                </label>
                <input
                  id="cam-whep"
                  type="url"
                  dir="ltr"
                  value={whepUrl}
                  onChange={(e) => setWhepUrl(e.target.value)}
                  className="sap-input w-full font-mono text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="cam-whip-hls" className="block text-xs font-medium mb-1" style={{ color: 'var(--sapContent_LabelColor)' }}>
                  {locale === 'ar' ? 'رابط HLS الاحتياطي (Fallback)' : 'HLS Fallback URL'}
                </label>
                <input
                  id="cam-whip-hls"
                  type="url"
                  dir="ltr"
                  value={hlsUrl}
                  onChange={(e) => setHlsUrl(e.target.value)}
                  className="sap-input w-full font-mono text-xs"
                />
              </div>
            </div>
          )}

          {kind === 'ip_camera' && (
            <div className="space-y-3 rounded p-4 border" style={{ borderColor: 'var(--sapList_BorderColor)', borderRadius: 'var(--sapRadius-S)' }}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ip-vendor" className="block text-xs font-medium mb-1" style={{ color: 'var(--sapContent_LabelColor)' }}>
                    {locale === 'ar' ? 'الشركة المصنّعة (Vendor)' : 'Camera Vendor'}
                  </label>
                  <select
                    id="ip-vendor"
                    value={vendor}
                    onChange={(e) => setVendor(e.target.value as IpCameraVendor)}
                    className="sap-input w-full"
                  >
                    <option value="dahua">Dahua</option>
                    <option value="hikvision">Hikvision</option>
                    <option value="onvif">ONVIF</option>
                    <option value="generic">Generic RTSP</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="ip-mtx-path" className="block text-xs font-medium mb-1" style={{ color: 'var(--sapContent_LabelColor)' }}>
                    {locale === 'ar' ? 'مسار MediaMTX' : 'MediaMTX Path'}
                  </label>
                  <input
                    id="ip-mtx-path"
                    type="text"
                    dir="ltr"
                    value={mediamtxPath}
                    onChange={(e) => setMediamtxPath(e.target.value)}
                    className="sap-input w-full font-mono text-xs"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="ip-rtsp" className="block text-xs font-medium mb-1" style={{ color: 'var(--sapContent_LabelColor)' }}>
                  {locale === 'ar' ? 'رابط RTSP (يُقنّع في الواجهة ويُشفّر عبر Edge Function)' : 'RTSP URL (masked in UI & encrypted server-side)'}
                </label>
                <input
                  id="ip-rtsp"
                  type="password"
                  dir="ltr"
                  value={rtspUrl}
                  onChange={(e) => setRtspUrl(e.target.value)}
                  placeholder="rtsp://user:pass@192.168.1.50:554/cam/realmonitor?channel=1&subtype=1"
                  className="sap-input w-full font-mono text-xs"
                />
                <p className="mt-1.5 text-[11px] flex items-center gap-1.5" style={{ color: 'var(--sapPositiveColor)' }}>
                  <Lock className="w-3 h-3 shrink-0" />
                  <span>
                    {locale === 'ar'
                      ? 'لن يُعرض أو يُسجَّل رابط RTSP الخام في المتصفح أو Logs.'
                      : 'Raw RTSP credentials are never logged or exposed in client storage.'}
                  </span>
                </p>
              </div>
              <div>
                <label htmlFor="ip-hls" className="block text-xs font-medium mb-1" style={{ color: 'var(--sapContent_LabelColor)' }}>
                  {locale === 'ar' ? 'رابط HLS Fallback من MediaMTX' : 'MediaMTX HLS Fallback URL'}
                </label>
                <input
                  id="ip-hls"
                  type="url"
                  dir="ltr"
                  value={hlsUrl}
                  onChange={(e) => setHlsUrl(e.target.value)}
                  className="sap-input w-full font-mono text-xs"
                />
              </div>
            </div>
          )}

          {kind === 'hls' && (
            <div>
              <label htmlFor="cam-only-hls" className="block text-xs font-medium mb-1" style={{ color: 'var(--sapContent_LabelColor)' }}>
                {locale === 'ar' ? 'رابط بث HLS (.m3u8)' : 'HLS Stream URL (.m3u8)'}
              </label>
              <input
                id="cam-only-hls"
                type="url"
                dir="ltr"
                value={hlsUrl}
                onChange={(e) => setHlsUrl(e.target.value)}
                className="sap-input w-full font-mono text-xs"
              />
            </div>
          )}

          {error && (
            <p className="text-xs font-medium" style={{ color: 'var(--sapNegativeColor)' }}>
              {error}
            </p>
          )}
        </form>

        {/* تذييل الحوار بأزرار مرتبة وفق SAP Fiori RTL */}
        <div
          className="flex items-center justify-end gap-2 px-6 py-3 border-t"
          style={{ borderColor: 'var(--sapList_BorderColor)' }}
        >
          <button
            type="button"
            onClick={onClose}
            className="sap-btn border"
            style={{
              borderColor: 'var(--sapList_BorderColor)',
              color: 'var(--sapTextColor)',
            }}
          >
            {locale === 'ar' ? 'إلغاء' : 'Cancel'}
          </button>
          <button
            type="submit"
            form="add-camera-form"
            disabled={saving}
            className="sap-btn text-white"
            style={{ backgroundColor: 'var(--sapBrandColor)' }}
          >
            {saving
              ? locale === 'ar' ? 'جاري الحفظ...' : 'Saving...'
              : locale === 'ar' ? 'حفظ وإضافة الكاميرا' : 'Save Camera'}
          </button>
        </div>
      </div>
    </div>
  );
}
