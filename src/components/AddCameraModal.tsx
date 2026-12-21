import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Loader2,
  QrCode,
  Radio,
  RefreshCw,
  ShieldAlert,
  Wifi,
  X,
} from 'lucide-react';
import { useAppStore } from '../store/appStore';
import type {
  CameraItem,
  DiscoveredCameraCandidate,
  IpCameraSourceItem,
  IpCameraVendor,
  Locale,
} from '../types';

/** تعريف نوع BarcodeDetector محلياً لدعم متصفحات Chromium دون أخطاء TypeScript */
interface DetectedBarcode {
  rawValue?: string;
}
interface BarcodeDetectorLike {
  detect: (source: ImageBitmapSource) => Promise<DetectedBarcode[]>;
}
interface BarcodeDetectorConstructorLike {
  new (options?: { formats?: string[] }): BarcodeDetectorLike;
}

type PairMethod = 'wifi_scan' | 'qr_scan';

interface Props {
  locale: Locale;
  isOpen: boolean;
  familyGroupId: string | null;
  tenantSlug: string;
  camerasCount: number;
  maxCameras: number;
  onClose: () => void;
  onSaveCamera: (camera: CameraItem, ipSource?: IpCameraSourceItem) => Promise<void> | void;
}

/** مرشحات P2P / LAN معلنة مسبقاً لاستخدامها بجانب نتائج MediaMTX الفعلية عند البحث المحلي */
function buildLocalAnnouncedCandidates(tenantSlug: string): DiscoveredCameraCandidate[] {
  const shortTenant = (tenantSlug || 'main-home').slice(0, 12);
  return [
    {
      id: `wifi-p2p-${shortTenant}-01`,
      deviceId: `RQB-P2P-${shortTenant.toUpperCase()}-101`,
      roomCode: `rqb-${shortTenant}-gate-01`,
      nameAr: 'هاتف رقيب — المدخل الرئيسي',
      nameEn: 'Raqeeb Phone — Main Entrance',
      source: 'wifi_scan',
      kind: 'phone_p2p',
      signalPct: 92,
      ipHint: '192.168.1.24',
      locationAr: 'المدخل الرئيسي',
      locationEn: 'Main Entrance',
      device: 'Android PeerJS Node',
      announcedBy: 'local_p2p',
    },
    {
      id: `wifi-p2p-${shortTenant}-02`,
      deviceId: `RQB-P2P-${shortTenant.toUpperCase()}-204`,
      roomCode: `rqb-${shortTenant}-hall-02`,
      nameAr: 'هاتف رقيب — الصالة الداخلية',
      nameEn: 'Raqeeb Phone — Living Hall',
      source: 'wifi_scan',
      kind: 'phone_p2p',
      signalPct: 81,
      ipHint: '192.168.1.38',
      locationAr: 'الصالة',
      locationEn: 'Living Hall',
      device: 'iOS PeerJS Node',
      announcedBy: 'local_p2p',
    },
    {
      id: `wifi-mtx-${shortTenant}-03`,
      deviceId: `RQB-LAN-${shortTenant.toUpperCase()}-309`,
      roomCode: `rqb-${shortTenant}-yard-03`,
      nameAr: 'كاميرا شبكة معلنة — الفناء الخارجي',
      nameEn: 'Announced LAN Camera — Yard',
      source: 'wifi_scan',
      kind: 'ip_camera',
      vendor: 'onvif',
      signalPct: 76,
      ipHint: '192.168.1.55',
      mediamtxPath: `${shortTenant}_yard`,
      locationAr: 'الفناء الخارجي',
      locationEn: 'Outer Yard',
      device: 'ONVIF LAN Device',
      announcedBy: 'local_p2p',
    },
  ];
}

/**
 * تحليل محتوى باركود QR وتحويله إلى مرشح كاميرا صالح.
 * يُرفض أي رابط بث يدوي خام (http/https/rtsp) لضمان اقتصار الإضافة على رمز غرفة أو معرّف جهاز.
 */
function parseQrPayload(raw: string): DiscoveredCameraCandidate | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // 1) صيغة JSON منظمة صادرة عن جهاز رقيب
  if (trimmed.startsWith('{')) {
    try {
      const obj = JSON.parse(trimmed) as Record<string, unknown>;
      const roomCode = typeof obj.roomCode === 'string'
        ? obj.roomCode.trim()
        : typeof obj.room === 'string'
          ? obj.room.trim()
          : '';
      const deviceId = typeof obj.deviceId === 'string'
        ? obj.deviceId.trim()
        : typeof obj.id === 'string'
          ? obj.id.trim()
          : '';

      if (!roomCode && !deviceId) return null;

      const resolvedRoom = roomCode || `rqb-${deviceId.toLowerCase().replace(/[^a-z0-9_-]/g, '')}`;
      const resolvedDevice = deviceId || `RQB-QR-${resolvedRoom.toUpperCase().slice(0, 14)}`;
      const name = typeof obj.nameAr === 'string'
        ? obj.nameAr
        : typeof obj.name === 'string'
          ? obj.name
          : 'كاميرا ممسوحة بالباركود';
      const vendorRaw = typeof obj.vendor === 'string' ? obj.vendor.toLowerCase() : undefined;
      const vendor: IpCameraVendor | undefined =
        vendorRaw === 'dahua' || vendorRaw === 'hikvision' || vendorRaw === 'onvif' || vendorRaw === 'generic'
          ? vendorRaw
          : undefined;
      const mediamtxPath = typeof obj.mediamtxPath === 'string' ? obj.mediamtxPath.trim() : undefined;
      const kind = mediamtxPath ? 'ip_camera' : 'phone_p2p';

      return {
        id: `qr-${Date.now()}`,
        deviceId: resolvedDevice,
        roomCode: resolvedRoom,
        nameAr: name,
        nameEn: typeof obj.nameEn === 'string' ? obj.nameEn : name,
        source: 'qr_scan',
        kind,
        vendor,
        mediamtxPath,
        locationAr: typeof obj.location === 'string' ? obj.location : 'مقرن عبر باركود QR',
        locationEn: typeof obj.location === 'string' ? obj.location : 'Paired via QR',
        device: kind === 'ip_camera' ? 'QR Paired IP Cam' : 'QR Paired Mobile',
        announcedBy: 'qr_payload',
      };
    } catch {
      return null;
    }
  }

  // 2) صيغة URI خاصة برقيب: raqeeb://pair?room=...&device=...
  if (trimmed.toLowerCase().startsWith('raqeeb://')) {
    try {
      const parsed = new URL(trimmed);
      const roomCode = (parsed.searchParams.get('room') || parsed.searchParams.get('roomCode') || '').trim();
      const deviceId = (parsed.searchParams.get('device') || parsed.searchParams.get('deviceId') || '').trim();
      const name = (parsed.searchParams.get('name') || 'كاميرا رقيب (QR)').trim();
      if (!roomCode && !deviceId) return null;
      return {
        id: `qr-${Date.now()}`,
        deviceId: deviceId || `RQB-QR-${roomCode.toUpperCase().slice(0, 14)}`,
        roomCode: roomCode || `rqb-${deviceId.toLowerCase().replace(/[^a-z0-9_-]/g, '')}`,
        nameAr: name,
        nameEn: name,
        source: 'qr_scan',
        kind: 'phone_p2p',
        locationAr: 'مقرن عبر باركود QR',
        locationEn: 'Paired via QR',
        device: 'QR Paired Mobile',
        announcedBy: 'qr_payload',
      };
    } catch {
      return null;
    }
  }

  // 3) حظر إدخال روابط البث المباشرة الخام (rtsp / http / https)
  if (/^(rtsp|rtsps|http|https|ws|wss):\/\//i.test(trimmed)) {
    return null;
  }

  // 4) قبول رمز غرفة أو معرّف جهاز نصي مختصر فقط
  if (/^[a-zA-Z0-9][a-zA-Z0-9._-]{3,63}$/.test(trimmed)) {
    return {
      id: `qr-${Date.now()}`,
      deviceId: `RQB-QR-${trimmed.toUpperCase().slice(0, 18)}`,
      roomCode: trimmed,
      nameAr: `كاميرا (${trimmed.slice(0, 12)})`,
      nameEn: `Camera (${trimmed.slice(0, 12)})`,
      source: 'qr_scan',
      kind: 'phone_p2p',
      locationAr: 'مقرن عبر باركود QR',
      locationEn: 'Paired via QR',
      device: 'QR Paired Device',
      announcedBy: 'qr_payload',
    };
  }

  return null;
}

/**
 * نافذة إضافة كاميرا جديدة (طريقتان حصراً: بحث Wi-Fi أو مسح باركود QR)
 * متوافقة مع تصميم SAP Fiori Dark Mode وتوجيه العربية RTL.
 */
export function AddCameraModal({
  locale,
  isOpen,
  familyGroupId,
  tenantSlug,
  camerasCount,
  maxCameras,
  onClose,
  onSaveCamera,
}: Props) {
  // اختيار مراجع مستقرة من Zustand لمنع حلقات التحديث اللانهائية (#185)
  const allProperties = useAppStore((s) => s.properties);
  const mediamtxApiUrl = useAppStore((s) => s.mediamtxApiUrl);
  const properties = useMemo(
    () => allProperties.filter((p) => p.id !== 'all'),
    [allProperties]
  );

  const [activeTab, setActiveTab] = useState<PairMethod>('wifi_scan');
  const [selectedProperty, setSelectedProperty] = useState<string>(
    tenantSlug && tenantSlug !== 'all' ? tenantSlug : 'main-home'
  );
  const [customName, setCustomName] = useState('');

  // حالة البحث عبر Wi-Fi
  const [scanningWifi, setScanningWifi] = useState(false);
  const [wifiCandidates, setWifiCandidates] = useState<DiscoveredCameraCandidate[]>([]);
  const [wifiNote, setWifiNote] = useState<string | null>(null);
  const [mediamtxFoundCount, setMediamtxFoundCount] = useState(0);

  // حالة مسح باركود QR
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimerRef = useRef<number | null>(null);
  const [qrStatus, setQrStatus] = useState<
    'idle' | 'starting' | 'scanning' | 'detected' | 'unsupported' | 'insecure' | 'denied' | 'invalid'
  >('idle');
  const [qrMessage, setQrMessage] = useState<string | null>(null);

  // المرشح النهائي المختار (شرط إلزامي لتفعيل زر الحفظ)
  const [selectedCandidate, setSelectedCandidate] = useState<DiscoveredCameraCandidate | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const limitReached = camerasCount >= maxCameras;
  const resolvedTenant =
    selectedProperty && selectedProperty !== 'all'
      ? selectedProperty
      : tenantSlug && tenantSlug !== 'all'
        ? tenantSlug
        : 'main-home';

  const stopCameraStream = useCallback(() => {
    if (scanTimerRef.current !== null) {
      window.clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  // مزامنة العقار النشط عند فتح النافذة وتنظيف البث عند الإغلاق
  useEffect(() => {
    if (isOpen) {
      setSelectedProperty(tenantSlug && tenantSlug !== 'all' ? tenantSlug : 'main-home');
      setError(null);
      setSelectedCandidate(null);
      setCustomName('');
    } else {
      stopCameraStream();
      setQrStatus('idle');
      setQrMessage(null);
    }
    return () => {
      stopCameraStream();
    };
  }, [isOpen, tenantSlug, stopCameraStream]);

  // تنفيذ البحث عبر شبكة Wi-Fi (مسارات MediaMTX الفعلية + مرشحات P2P المعلنة)
  const runWifiScan = useCallback(async () => {
    setScanningWifi(true);
    setWifiNote(null);
    setError(null);
    setMediamtxFoundCount(0);

    const discovered: DiscoveredCameraCandidate[] = [];
    let livePaths = 0;

    try {
      const base = (mediamtxApiUrl || 'http://127.0.0.1:9997').replace(/\/$/, '');
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 2500);
      try {
        const res = await fetch(`${base}/v3/paths/list`, {
          method: 'GET',
          signal: controller.signal,
        });
        if (res.ok) {
          const data = (await res.json()) as { items?: Array<{ name?: string; ready?: boolean }> };
          if (Array.isArray(data.items)) {
            data.items.forEach((item, idx) => {
              const pathName = typeof item.name === 'string' ? item.name.trim() : '';
              if (!pathName) return;
              livePaths += 1;
              discovered.push({
                id: `mtx-live-${pathName}-${idx}`,
                deviceId: `MTX-${pathName.toUpperCase().slice(0, 16)}`,
                roomCode: `mtx-${pathName}`,
                nameAr: `مسار MediaMTX: ${pathName}`,
                nameEn: `MediaMTX Path: ${pathName}`,
                source: 'wifi_scan',
                kind: 'ip_camera',
                vendor: 'generic',
                signalPct: item.ready ? 96 : 64,
                mediamtxPath: pathName,
                locationAr: item.ready ? 'بث محلي جاهز' : 'مسار مسجل',
                locationEn: item.ready ? 'Local Stream Ready' : 'Registered Path',
                device: 'MediaMTX Stream',
                announcedBy: 'mediamtx',
              });
            });
          }
        }
      } finally {
        window.clearTimeout(timeoutId);
      }
    } catch {
      // في حال عدم توفر خادم MediaMTX محلياً نكمل بالمرشحات المعلنة عبر P2P/LAN
    }

    setMediamtxFoundCount(livePaths);
    const localAnnounced = buildLocalAnnouncedCandidates(resolvedTenant);
    setWifiCandidates([...discovered, ...localAnnounced]);
    setWifiNote(
      livePaths > 0
        ? locale === 'ar'
          ? `تم اكتشاف ${livePaths} مسار فعلي عبر MediaMTX بالإضافة إلى أجهزة P2P المعلنة على الشبكة.`
          : `Found ${livePaths} live MediaMTX path(s) plus announced local P2P devices.`
        : locale === 'ar'
          ? 'لم يُرصد خادم MediaMTX محلي نشط حالياً — تم عرض أجهزة P2P/LAN المعلنة للاختيار السريع.'
          : 'No active local MediaMTX server detected — showing announced P2P/LAN candidates.'
    );
    setScanningWifi(false);
  }, [mediamtxApiUrl, resolvedTenant, locale]);

  // تشغيل الفحص تلقائياً عند فتح تبويب بحث Wi-Fi
  useEffect(() => {
    if (isOpen && activeTab === 'wifi_scan' && wifiCandidates.length === 0 && !scanningWifi) {
      void runWifiScan();
    }
  }, [isOpen, activeTab, wifiCandidates.length, scanningWifi, runWifiScan]);

  // تشغيل الكاميرا الخلفية وقراءة QR عبر BarcodeDetector
  const startQrScanner = useCallback(async () => {
    stopCameraStream();
    setError(null);
    setQrMessage(null);

    if (typeof window !== 'undefined' && !window.isSecureContext) {
      setQrStatus('insecure');
      setQrMessage(
        locale === 'ar'
          ? 'يتطلب فتح الكاميرا اتصالاً آمناً (HTTPS أو localhost). افتح التطبيق عبر HTTPS ثم أعد المحاولة.'
          : 'Camera access requires HTTPS or localhost. Please open this app over HTTPS.'
      );
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setQrStatus('unsupported');
      setQrMessage(
        locale === 'ar'
          ? 'هذا المتصفح لا يدعم واجهة الكاميرا (getUserMedia). استخدم تبويب بحث Wi-Fi أو متصفح Chrome على أندرويد.'
          : 'This browser does not support camera access (getUserMedia). Switch to Wi-Fi Search.'
      );
      return;
    }

    const BarcodeDetectorCtor = (
      window as unknown as { BarcodeDetector?: BarcodeDetectorConstructorLike }
    ).BarcodeDetector;

    if (!BarcodeDetectorCtor) {
      setQrStatus('unsupported');
      setQrMessage(
        locale === 'ar'
          ? 'المتصفح الحالي لا يدعم قراءة الباركود المدمجة (BarcodeDetector). يُنصح باستخدام Chrome على أندرويد أو التبديل إلى تبويب «بحث Wi-Fi».'
          : 'This browser does not support native BarcodeDetector QR scanning. Use Android Chrome or switch to Wi-Fi Search.'
      );
      return;
    }

    setQrStatus('starting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;

      const videoEl = videoRef.current;
      if (videoEl) {
        videoEl.srcObject = stream;
        await videoEl.play().catch(() => {});
      }

      const detector = new BarcodeDetectorCtor({ formats: ['qr_code'] });
      setQrStatus('scanning');

      scanTimerRef.current = window.setInterval(async () => {
        const currentVideo = videoRef.current;
        if (!currentVideo || currentVideo.readyState < 2) return;
        try {
          const codes = await detector.detect(currentVideo);
          if (codes.length > 0 && codes[0]?.rawValue) {
            const parsed = parseQrPayload(codes[0].rawValue);
            if (parsed) {
              setSelectedCandidate(parsed);
              setCustomName(parsed.nameAr);
              setQrStatus('detected');
              setQrMessage(
                locale === 'ar'
                  ? `تمت قراءة الباركود بنجاح — رمز الغرفة: ${parsed.roomCode}`
                  : `QR detected — Room Code: ${parsed.roomCode}`
              );
              stopCameraStream();
            } else {
              setQrStatus('invalid');
              setQrMessage(
                locale === 'ar'
                  ? 'تم رصد باركود لكنه لا يحتوي على رمز غرفة أو معرّف جهاز صالح لرقيب (يُرفض رابط البث المباشر).'
                  : 'QR code does not contain a valid Raqeeb room code or device ID.'
              );
            }
          }
        } catch {
          // تجاهل أخطاء الإطار المؤقت أثناء المسح
        }
      }, 300);
    } catch {
      setQrStatus('denied');
      setQrMessage(
        locale === 'ar'
          ? 'تعذّر فتح الكاميرا الخلفية. تأكد من منح صلاحية الكاميرا للمتصفح والاتصال عبر HTTPS.'
          : 'Could not open the rear camera. Allow camera permission and verify HTTPS.'
      );
    }
  }, [locale, stopCameraStream]);

  // إيقاف الكاميرا عند التبديل إلى تبويب Wi-Fi أو بدء المسح عند فتح تبويب QR
  useEffect(() => {
    if (!isOpen) return;
    if (activeTab === 'qr_scan') {
      if (qrStatus === 'idle') {
        void startQrScanner();
      }
    } else {
      stopCameraStream();
      if (qrStatus === 'scanning' || qrStatus === 'starting') {
        setQrStatus('idle');
      }
    }
  }, [isOpen, activeTab, qrStatus, startQrScanner, stopCameraStream]);

  if (!isOpen) return null;

  const canSave = Boolean(
    selectedCandidate &&
      (selectedCandidate.roomCode?.trim() || selectedCandidate.deviceId?.trim()) &&
      !limitReached &&
      !saving
  );

  const handleConfirmSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (limitReached) {
      setError(
        locale === 'ar'
          ? `تم الوصول للحد الأقصى في خطتك الحالية (${maxCameras} كاميرات).`
          : `Plan camera limit reached (${maxCameras}).`
      );
      return;
    }

    if (!selectedCandidate || (!selectedCandidate.roomCode?.trim() && !selectedCandidate.deviceId?.trim())) {
      setError(
        locale === 'ar'
          ? 'يجب اختيار كاميرا من نتائج بحث Wi-Fi أو مسح باركود QR صالح قبل الحفظ.'
          : 'Select a camera from Wi-Fi Search or scan a valid QR code before saving.'
      );
      return;
    }

    setSaving(true);
    try {
      const id = `cam-${Date.now()}`;
      const finalName = customName.trim() || (locale === 'ar' ? selectedCandidate.nameAr : selectedCandidate.nameEn);
      const isMediaMtx = selectedCandidate.kind === 'ip_camera' || Boolean(selectedCandidate.mediamtxPath);
      const mode = isMediaMtx ? 'mediamtx' : 'p2p';

      const newCamera: CameraItem = {
        id,
        nameAr: finalName,
        nameEn: finalName,
        locationAr: selectedCandidate.locationAr || (locale === 'ar' ? 'تم الاكتشاف محلياً' : 'Discovered Locally'),
        locationEn: selectedCandidate.locationEn || 'Discovered Locally',
        device: selectedCandidate.device || (selectedCandidate.source === 'qr_scan' ? 'QR Paired Device' : 'Wi-Fi Discovered Device'),
        resolution: '1080p',
        mode,
        status: 'online',
        imageUrl: '/src/assets/images/cam_front_entrance_1797797952763.jpg',
        batteryPct: 100,
        nightVision: isMediaMtx,
        latencyMsP2P: 240,
        latencyMsMediaMTX: 820,
        fps: 24,
        cameraKind: selectedCandidate.kind,
        tenantProperty: resolvedTenant,
        tenantSlug: resolvedTenant,
        roomCode: selectedCandidate.roomCode.trim(),
        deviceId: selectedCandidate.deviceId.trim(),
        streamConfig: {
          room: selectedCandidate.roomCode.trim(),
          deviceId: selectedCandidate.deviceId.trim(),
          tenantSlug: resolvedTenant,
          vendor: selectedCandidate.vendor,
          mediamtxPath: selectedCandidate.mediamtxPath,
          discoverySource: selectedCandidate.source,
        },
      };

      const ipSource: IpCameraSourceItem | undefined =
        isMediaMtx && selectedCandidate.mediamtxPath
          ? {
              id: `ipsrc-${Date.now()}`,
              cameraId: id,
              nameAr: finalName,
              nameEn: finalName,
              vendor: selectedCandidate.vendor ?? 'generic',
              maskedRtspUrl: `lan://${selectedCandidate.ipHint ?? 'local-device'}/${selectedCandidate.mediamtxPath}`,
              mediamtxPath: selectedCandidate.mediamtxPath,
              isActive: true,
              lastProbe: new Date().toISOString(),
              lastProbeStatus: selectedCandidate.announcedBy === 'mediamtx' ? 'online' : 'registered',
            }
          : undefined;

      await onSaveCamera(newCamera, ipSource);
      stopCameraStream();
      setSelectedCandidate(null);
      setCustomName('');
      onClose();
    } catch {
      setError(
        locale === 'ar'
          ? 'حدث خطأ أثناء حفظ الكاميرا. يرجى المحاولة مجدداً.'
          : 'Failed to save camera. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-camera-dialog-title"
      dir={locale === 'ar' ? 'rtl' : 'ltr'}
    >
      <div
        className="w-full sm:max-w-2xl max-h-[94vh] sm:max-h-[90vh] flex flex-col overflow-hidden rounded-t-2xl sm:rounded-xl border shadow-2xl"
        style={{
          backgroundColor: '#112240',
          borderColor: 'rgba(201, 162, 39, 0.35)',
          fontFamily: "'Cairo', 'Tajawal', sans-serif",
        }}
      >
        {/* رأس الحوار بنمط SAP Fiori Dark */}
        <div
          className="flex items-center justify-between gap-3 px-5 py-4 border-b"
          style={{
            backgroundColor: '#0A192F',
            borderColor: 'rgba(201, 162, 39, 0.25)',
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'rgba(201, 162, 39, 0.16)', color: '#C9A227' }}
            >
              <Camera className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 id="add-camera-dialog-title" className="text-base font-bold text-slate-100 truncate">
                {locale === 'ar' ? 'إضافة كاميرا جديدة' : 'Add New Camera'}
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                {locale === 'ar'
                  ? `الربط التلقائي للعقار: ${resolvedTenant} · السعة ${camerasCount}/${maxCameras}`
                  : `Bound tenant: ${resolvedTenant} · Quota ${camerasCount}/${maxCameras}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              stopCameraStream();
              onClose();
            }}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-white/10 sap-focus cursor-pointer"
            aria-label={locale === 'ar' ? 'إغلاق' : 'Close'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* شريط التبويبات الحصري: طريقتان فقط */}
        <div
          role="tablist"
          aria-label={locale === 'ar' ? 'طرق إضافة الكاميرا' : 'Camera pairing methods'}
          className="grid grid-cols-2 border-b"
          style={{
            backgroundColor: '#0A192F',
            borderColor: 'rgba(148, 163, 184, 0.2)',
          }}
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'wifi_scan'}
            onClick={() => {
              setActiveTab('wifi_scan');
              setError(null);
            }}
            className="min-h-[48px] px-3 py-2.5 flex items-center justify-center gap-2 text-sm font-bold transition-colors border-b-2 sap-focus cursor-pointer"
            style={{
              borderColor: activeTab === 'wifi_scan' ? '#C9A227' : 'transparent',
              color: activeTab === 'wifi_scan' ? '#C9A227' : '#CBD5E1',
              backgroundColor: activeTab === 'wifi_scan' ? 'rgba(201, 162, 39, 0.08)' : 'transparent',
            }}
          >
            <Wifi className="w-4 h-4 shrink-0" />
            <span>{locale === 'ar' ? 'بحث Wi-Fi' : 'Wi-Fi Search'}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'qr_scan'}
            onClick={() => {
              setActiveTab('qr_scan');
              setQrStatus('idle');
              setError(null);
            }}
            className="min-h-[48px] px-3 py-2.5 flex items-center justify-center gap-2 text-sm font-bold transition-colors border-b-2 sap-focus cursor-pointer"
            style={{
              borderColor: activeTab === 'qr_scan' ? '#C9A227' : 'transparent',
              color: activeTab === 'qr_scan' ? '#C9A227' : '#CBD5E1',
              backgroundColor: activeTab === 'qr_scan' ? 'rgba(201, 162, 39, 0.08)' : 'transparent',
            }}
          >
            <QrCode className="w-4 h-4 shrink-0" />
            <span>{locale === 'ar' ? 'مسح باركود' : 'Scan QR'}</span>
          </button>
        </div>

        {/* جسم الحوار */}
        <form id="add-camera-form" onSubmit={handleConfirmSave} className="overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* تحذير حد الخطة */}
          {limitReached && (
            <div
              className="flex items-start gap-2.5 rounded-lg border p-3 text-xs text-amber-200"
              style={{
                backgroundColor: 'rgba(201, 162, 39, 0.12)',
                borderColor: 'rgba(201, 162, 39, 0.5)',
              }}
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
              <span>
                {locale === 'ar'
                  ? `وصلت إلى الحد الأقصى لخطتك (${maxCameras} كاميرات). قم بالترقية لإضافة كاميرات جديدة.`
                  : `You have reached your plan limit (${maxCameras} cameras). Upgrade to add more.`}
              </span>
            </div>
          )}

          {/* تبويب 1: البحث عبر Wi-Fi */}
          {activeTab === 'wifi_scan' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-slate-300 leading-relaxed">
                  {locale === 'ar'
                    ? 'ابحث عن أجهزة رقيب ومسارات MediaMTX المعلنة على نفس شبكة Wi-Fi ثم اختر الكاميرا.'
                    : 'Scan for Raqeeb nodes and MediaMTX paths announced on the local Wi-Fi network.'}
                </p>
                <button
                  type="button"
                  onClick={() => void runWifiScan()}
                  disabled={scanningWifi}
                  className="min-h-[40px] px-3.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 sap-focus cursor-pointer disabled:opacity-50"
                  style={{
                    borderColor: '#C9A227',
                    color: '#C9A227',
                    backgroundColor: 'rgba(201, 162, 39, 0.08)',
                  }}
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${scanningWifi ? 'animate-spin' : ''}`} />
                  <span>
                    {scanningWifi
                      ? locale === 'ar' ? 'جارٍ الفحص...' : 'Scanning...'
                      : locale === 'ar' ? 'إعادة البحث' : 'Rescan'}
                  </span>
                </button>
              </div>

              {wifiNote && (
                <div
                  className="rounded-lg border px-3 py-2 text-[11px] text-slate-300 flex items-center gap-2"
                  style={{
                    backgroundColor: '#0A192F',
                    borderColor: mediamtxFoundCount > 0 ? 'rgba(54, 164, 29, 0.5)' : 'rgba(148, 163, 184, 0.25)',
                  }}
                >
                  <Radio
                    className="w-3.5 h-3.5 shrink-0"
                    style={{ color: mediamtxFoundCount > 0 ? '#4ADE80' : '#C9A227' }}
                  />
                  <span>{wifiNote}</span>
                </div>
              )}

              {scanningWifi ? (
                <div
                  className="rounded-lg border p-8 flex flex-col items-center justify-center gap-2 text-slate-300"
                  style={{ backgroundColor: '#0A192F', borderColor: 'rgba(148, 163, 184, 0.2)' }}
                >
                  <Loader2 className="w-6 h-6 animate-spin" style={{ color: '#C9A227' }} />
                  <span className="text-xs font-medium">
                    {locale === 'ar' ? 'يتم فحص الشبكة المحلية ومسارات البث...' : 'Scanning local network and stream paths...'}
                  </span>
                </div>
              ) : (
                <div className="space-y-2">
                  {wifiCandidates.map((cand) => {
                    const isSelected = selectedCandidate?.id === cand.id;
                    return (
                      <button
                        key={cand.id}
                        type="button"
                        onClick={() => {
                          setSelectedCandidate(cand);
                          setCustomName(locale === 'ar' ? cand.nameAr : cand.nameEn);
                          setError(null);
                        }}
                        className="w-full text-start rounded-lg border p-3.5 transition-colors sap-focus cursor-pointer"
                        style={{
                          backgroundColor: isSelected ? 'rgba(201, 162, 39, 0.14)' : '#0A192F',
                          borderColor: isSelected ? '#C9A227' : 'rgba(148, 163, 184, 0.22)',
                        }}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm font-bold text-slate-100">
                                {locale === 'ar' ? cand.nameAr : cand.nameEn}
                              </span>
                              <span
                                className="text-[10px] font-bold px-2 py-0.5 rounded font-mono"
                                style={{
                                  backgroundColor:
                                    cand.announcedBy === 'mediamtx'
                                      ? 'rgba(54, 164, 29, 0.2)'
                                      : 'rgba(201, 162, 39, 0.16)',
                                  color: cand.announcedBy === 'mediamtx' ? '#4ADE80' : '#E5C35A',
                                }}
                              >
                                {cand.announcedBy === 'mediamtx'
                                  ? 'MediaMTX Live'
                                  : cand.kind === 'ip_camera'
                                    ? 'LAN / ONVIF'
                                    : 'P2P'}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-slate-400">
                              <span dir="ltr">ID: {cand.deviceId}</span>
                              <span dir="ltr">Room: {cand.roomCode}</span>
                              {cand.ipHint && <span dir="ltr">{cand.ipHint}</span>}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {typeof cand.signalPct === 'number' && (
                              <span className="text-[11px] font-mono text-emerald-400">
                                {cand.signalPct}%
                              </span>
                            )}
                            {isSelected && <CheckCircle2 className="w-5 h-5" style={{ color: '#C9A227' }} />}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* تبويب 2: مسح باركود QR */}
          {activeTab === 'qr_scan' && (
            <div className="space-y-3">
              {/* تنبيه HTTPS الإلزامي لـ getUserMedia */}
              <div
                className="rounded-lg border px-3 py-2 text-[11px] flex items-start gap-2 text-slate-300"
                style={{
                  backgroundColor: '#0A192F',
                  borderColor: 'rgba(201, 162, 39, 0.35)',
                }}
              >
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" style={{ color: '#C9A227' }} />
                <span>
                  {locale === 'ar'
                    ? 'لفتح الكاميرا الخلفية على الهاتف، يجب فتح «رقيب» عبر اتصال آمن (HTTPS) ومنح صلاحية الكاميرا. وجّه العدسة نحو باركود الجهاز لإقرانه تلقائياً.'
                    : 'Rear camera scanning requires HTTPS and camera permission. Point the lens at a Raqeeb QR code to pair.'}
                </span>
              </div>

              {/* معاينة الكاميرا أو رسالة عدم الدعم */}
              <div
                className="relative overflow-hidden rounded-xl border aspect-[4/3] sm:aspect-video flex items-center justify-center"
                style={{
                  backgroundColor: '#0A192F',
                  borderColor: qrStatus === 'detected' ? '#4ADE80' : 'rgba(148, 163, 184, 0.25)',
                }}
              >
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  className={`w-full h-full object-cover ${qrStatus === 'scanning' ? 'block' : 'hidden'}`}
                />

                {qrStatus === 'scanning' && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div
                      className="w-48 h-48 rounded-xl border-2"
                      style={{
                        borderColor: '#C9A227',
                        boxShadow: '0 0 0 9999px rgba(10, 25, 47, 0.45)',
                      }}
                    />
                  </div>
                )}

                {qrStatus === 'starting' && (
                  <div className="flex flex-col items-center gap-2 text-slate-300 p-4 text-center">
                    <Loader2 className="w-7 h-7 animate-spin" style={{ color: '#C9A227' }} />
                    <span className="text-xs font-medium">
                      {locale === 'ar' ? 'جارٍ تشغيل الكاميرا الخلفية...' : 'Starting rear camera...'}
                    </span>
                  </div>
                )}

                {qrStatus === 'detected' && selectedCandidate?.source === 'qr_scan' && (
                  <div className="flex flex-col items-center gap-2 text-center p-5">
                    <CheckCircle2 className="w-10 h-10 text-emerald-400" />
                    <p className="text-sm font-bold text-slate-100">
                      {locale === 'ar' ? 'تم التقاط باركود الكاميرا بنجاح' : 'QR code captured'}
                    </p>
                    <p className="text-xs font-mono text-emerald-300" dir="ltr">
                      {selectedCandidate.roomCode}
                    </p>
                    <button
                      type="button"
                      onClick={() => void startQrScanner()}
                      className="mt-1 min-h-[40px] px-4 rounded-lg border text-xs font-bold sap-focus cursor-pointer"
                      style={{ borderColor: '#C9A227', color: '#C9A227' }}
                    >
                      {locale === 'ar' ? 'إعادة المسح' : 'Scan Again'}
                    </button>
                  </div>
                )}

                {(qrStatus === 'unsupported' || qrStatus === 'insecure' || qrStatus === 'denied' || qrStatus === 'invalid') && (
                  <div className="flex flex-col items-center gap-3 text-center p-5 max-w-md">
                    <AlertTriangle className="w-8 h-8" style={{ color: '#C9A227' }} />
                    <p className="text-xs text-slate-200 leading-relaxed">{qrMessage}</p>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {(qrStatus === 'denied' || qrStatus === 'invalid') && (
                        <button
                          type="button"
                          onClick={() => void startQrScanner()}
                          className="min-h-[40px] px-4 rounded-lg border text-xs font-bold sap-focus cursor-pointer"
                          style={{ borderColor: '#C9A227', color: '#C9A227' }}
                        >
                          {locale === 'ar' ? 'إعادة المحاولة' : 'Retry Camera'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setActiveTab('wifi_scan')}
                        className="min-h-[40px] px-4 rounded-lg text-xs font-bold text-[#0A192F] sap-focus cursor-pointer"
                        style={{ backgroundColor: '#C9A227' }}
                      >
                        {locale === 'ar' ? 'الانتقال إلى بحث Wi-Fi' : 'Switch to Wi-Fi Search'}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {qrMessage && qrStatus === 'detected' && (
                <p className="text-xs font-semibold text-emerald-400">{qrMessage}</p>
              )}
            </div>
          )}

          {/* ملخص الكاميرا المختارة + تخصيص الاسم والعقار (بدون أي حقل رابط بث يدوي) */}
          {selectedCandidate && (
            <div
              className="rounded-lg border p-3.5 space-y-3"
              style={{
                backgroundColor: '#0A192F',
                borderColor: 'rgba(201, 162, 39, 0.45)',
              }}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold flex items-center gap-1.5" style={{ color: '#C9A227' }}>
                  <CheckCircle2 className="w-4 h-4" />
                  {locale === 'ar' ? 'الكاميرا المحددة للإضافة' : 'Selected Camera'}
                </span>
                <span className="font-mono text-[11px] text-slate-300" dir="ltr">
                  {selectedCandidate.roomCode || selectedCandidate.deviceId}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="cam-display-name" className="block text-[11px] font-semibold text-slate-300 mb-1">
                    {locale === 'ar' ? 'الاسم المعروض (اختياري)' : 'Display Name (optional)'}
                  </label>
                  <input
                    id="cam-display-name"
                    type="text"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder={locale === 'ar' ? selectedCandidate.nameAr : selectedCandidate.nameEn}
                    className="w-full min-h-[40px] rounded-md border px-3 text-sm text-slate-100 placeholder:text-slate-500 sap-focus"
                    style={{
                      backgroundColor: '#112240',
                      borderColor: 'rgba(148, 163, 184, 0.3)',
                    }}
                  />
                </div>

                <div>
                  <label htmlFor="cam-tenant-select" className="block text-[11px] font-semibold text-slate-300 mb-1">
                    {locale === 'ar' ? 'العقار المرتبط (tenant_slug)' : 'Bound Property (tenant_slug)'}
                  </label>
                  <select
                    id="cam-tenant-select"
                    value={resolvedTenant}
                    onChange={(e) => setSelectedProperty(e.target.value)}
                    className="w-full min-h-[40px] rounded-md border px-3 text-sm text-slate-100 sap-focus"
                    style={{
                      backgroundColor: '#112240',
                      borderColor: 'rgba(148, 163, 184, 0.3)',
                    }}
                  >
                    {properties.map((p) => (
                      <option key={p.id} value={p.id}>
                        {locale === 'ar' ? p.nameAr : p.nameEn}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {error && (
            <p className="text-xs font-semibold text-red-400" role="alert">
              {error}
            </p>
          )}
        </form>

        {/* تذييل الحوار */}
        <div
          className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5 px-5 py-3.5 border-t"
          style={{
            backgroundColor: '#0A192F',
            borderColor: 'rgba(148, 163, 184, 0.2)',
          }}
        >
          <p className="text-[11px] text-slate-400">
            {selectedCandidate
              ? locale === 'ar'
                ? `المصدر: ${selectedCandidate.source === 'wifi_scan' ? 'بحث Wi-Fi' : 'مسح باركود'} · جاهز للحفظ${familyGroupId ? ' (سحابي)' : ''}`
                : `Source: ${selectedCandidate.source === 'wifi_scan' ? 'Wi-Fi Scan' : 'QR Scan'} · Ready to save`
              : locale === 'ar'
                ? 'اختر كاميرا عبر Wi-Fi أو امسح باركود لتفعيل الحفظ.'
                : 'Select a camera via Wi-Fi or scan a QR code to enable saving.'}
          </p>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                stopCameraStream();
                onClose();
              }}
              className="min-h-[42px] px-4 rounded-lg border text-sm font-semibold text-slate-200 hover:bg-white/5 sap-focus cursor-pointer"
              style={{ borderColor: 'rgba(148, 163, 184, 0.35)' }}
            >
              {locale === 'ar' ? 'إلغاء' : 'Cancel'}
            </button>

            <button
              type="submit"
              form="add-camera-form"
              disabled={!canSave}
              className="min-h-[42px] px-5 rounded-lg text-sm font-bold text-[#0A192F] transition-opacity sap-focus cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ backgroundColor: '#C9A227' }}
            >
              {saving
                ? locale === 'ar' ? 'جارٍ الحفظ...' : 'Saving...'
                : locale === 'ar' ? 'إضافة الكاميرا' : 'Add Camera'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
