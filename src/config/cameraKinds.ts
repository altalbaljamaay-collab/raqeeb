import type { CameraKind } from '../types';

export interface CameraKindMeta {
  id: CameraKind;
  shortCode: string;
  labelAr: string;
  labelEn: string;
  descriptionAr: string;
  descriptionEn: string;
  /** ألوان الشارة وفق دلالات SAP Horizon + هوية رقيب */
  badgeBg: string;
  badgeText: string;
  dotColor: string;
}

export const CAMERA_KINDS: Record<CameraKind, CameraKindMeta> = {
  simulated: {
    id: 'simulated',
    shortCode: 'SIM',
    labelAr: 'كاميرا محاكاة',
    labelEn: 'Simulated Feed',
    descriptionAr: 'بث تجريبي فوري لاختبار التنبيهات واللقطات بدون أجهزة.',
    descriptionEn: 'Instant preview feed for testing alerts and snapshots.',
    badgeBg: 'rgba(106, 109, 112, 0.22)',
    badgeText: '#E5E7EB',
    dotColor: '#9CA3AF',
  },
  local_device: {
    id: 'local_device',
    shortCode: 'LOCAL',
    labelAr: 'كاميرا هذا الجهاز',
    labelEn: 'Local Device Cam',
    descriptionAr: 'تشغيل الكاميرا المدمجة في المتصفح مباشرة عبر getUserMedia.',
    descriptionEn: 'Use this browser camera directly via getUserMedia.',
    badgeBg: 'rgba(106, 109, 112, 0.25)',
    badgeText: '#F3F4F6',
    dotColor: '#CBD5E1',
  },
  phone_p2p: {
    id: 'phone_p2p',
    shortCode: 'P2P',
    labelAr: 'هاتف العائلة (PeerJS P2P)',
    labelEn: 'Family Phone (PeerJS P2P)',
    descriptionAr: 'اتصال مباشر بين الهواتف بدون خادم وسائط وسيط.',
    descriptionEn: 'Direct phone-to-phone WebRTC stream without a media server.',
    badgeBg: 'rgba(16, 126, 62, 0.25)',
    badgeText: '#D1FAE5',
    dotColor: '#36A41D',
  },
  phone_whip: {
    id: 'phone_whip',
    shortCode: 'WHIP',
    labelAr: 'هاتف العائلة (WHIP / MediaMTX)',
    labelEn: 'Family Phone (WHIP / MediaMTX)',
    descriptionAr: 'بث مستقر 24/7 عبر خادم MediaMTX مع دعم WHEP وHLS.',
    descriptionEn: 'Stable 24/7 broadcast via MediaMTX with WHEP + HLS fallback.',
    badgeBg: 'rgba(10, 110, 209, 0.28)',
    badgeText: '#DBEAFE',
    dotColor: '#4DB1FF',
  },
  ip_camera: {
    id: 'ip_camera',
    shortCode: 'IP Cam',
    labelAr: 'كاميرا IP (Dahua / Hikvision)',
    labelEn: 'IP Camera (Dahua / Hikvision)',
    descriptionAr: 'ربط كاميرات RTSP / ONVIF عبر MediaMTX مع تشفير الرابط.',
    descriptionEn: 'Connect RTSP / ONVIF cameras through MediaMTX securely.',
    badgeBg: 'rgba(212, 160, 23, 0.28)',
    badgeText: '#FEF3C7',
    dotColor: '#D4A017',
  },
  hls: {
    id: 'hls',
    shortCode: 'HLS',
    labelAr: 'رابط بث HLS',
    labelEn: 'HLS Stream URL',
    descriptionAr: 'تشغيل أي رابط بث m3u8 مباشرةً باستخدام hls.js.',
    descriptionEn: 'Play any m3u8 live stream directly with hls.js.',
    badgeBg: 'rgba(124, 58, 237, 0.28)',
    badgeText: '#EDE9FE',
    dotColor: '#A78BFA',
  },
};

export const CAMERA_KIND_LIST: CameraKindMeta[] = Object.values(CAMERA_KINDS);

/**
 * تقنيع بيانات الدخول داخل روابط RTSP قبل عرضها في الواجهة
 * مثال: rtsp://admin:secret@192.168.1.50:554/... → rtsp://***:***@192.168.1.50:554/...
 */
export function maskRtspUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  return trimmed.replace(/^(rtsp[s]?:\/\/)([^:@/\s]+):([^@/\s]+)@/i, '$1***:***@');
}
