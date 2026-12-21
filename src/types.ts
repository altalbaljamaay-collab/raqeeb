export type Locale = 'ar' | 'en';
export type ThemeMode = 'dark' | 'light';
export type StreamMode = 'p2p' | 'mediamtx';
export type PlanId = 'free' | 'family' | 'pro' | 'business';
export type CurrencyCode = 'USD' | 'SAR' | 'EGP' | 'YER';
export type BillingCycle = 'monthly' | 'yearly';
export type PaymentProvider = 'paddle' | 'stripe';

/** أنواع الكاميرات الموحّدة المدعومة في رقيب */
export type CameraKind =
  | 'simulated'
  | 'local_device'
  | 'phone_p2p'
  | 'phone_whip'
  | 'ip_camera'
  | 'hls';

/** الأدوار الخمسة للتحكم بالصلاحيات (RBAC) */
export type UserRole = 'owner' | 'admin' | 'supervisor' | 'viewer' | 'sender';

export type IpCameraVendor = 'dahua' | 'hikvision' | 'generic' | 'onvif';

export interface StreamConfig {
  room?: string;
  deviceId?: string;
  tenantSlug?: string;
  whepUrl?: string;
  whipUrl?: string;
  hlsUrl?: string;
  vendor?: IpCameraVendor;
  mediamtxPath?: string;
  maskedRtspUrl?: string;
  discoverySource?: 'wifi_scan' | 'qr_scan';
}

/** مرشح كاميرا مكتشف عبر البحث المحلي Wi-Fi أو مسح باركود QR */
export interface DiscoveredCameraCandidate {
  id: string;
  deviceId: string;
  roomCode: string;
  nameAr: string;
  nameEn: string;
  source: 'wifi_scan' | 'qr_scan';
  kind: CameraKind;
  signalPct?: number;
  ipHint?: string;
  vendor?: IpCameraVendor;
  mediamtxPath?: string;
  whepUrl?: string;
  hlsUrl?: string;
  locationAr?: string;
  locationEn?: string;
  device?: string;
  announcedBy?: 'mediamtx' | 'local_p2p' | 'qr_payload';
}

export interface IpCameraSourceItem {
  id: string;
  cameraId: string;
  nameAr: string;
  nameEn: string;
  vendor: IpCameraVendor;
  maskedRtspUrl: string;
  mediamtxPath: string;
  hlsUrl?: string;
  isActive: boolean;
  lastProbe: string | null;
  lastProbeStatus: 'online' | 'offline' | 'registered' | 'testing';
}

export interface TenantProperty {
  id: string;
  nameAr: string;
  nameEn: string;
}

export type NavSection =
  | 'dashboard'
  | 'events'
  | 'p2p'
  | 'ip-cameras'
  | 'starter'
  | 'upgrade'
  | 'admin';

export interface CameraItem {
  id: string;
  nameAr: string;
  nameEn: string;
  locationAr: string;
  locationEn: string;
  device: string;
  resolution: '1080p' | '720p';
  mode: StreamMode;
  status: 'online' | 'offline';
  imageUrl: string;
  batteryPct: number;
  nightVision: boolean;
  latencyMsP2P: number;
  latencyMsMediaMTX: number;
  fps: number;
  /** خصائص الكاميرا الموحّدة (اختيارية للتوافق الكامل مع البيانات السابقة) */
  cameraKind?: CameraKind;
  streamConfig?: StreamConfig;
  tenantProperty?: string;
  /** معرّفات الاكتشاف والإقران الإلزامية للكاميرات المضافة عبر Wi-Fi / QR */
  roomCode?: string;
  deviceId?: string;
  tenantSlug?: string;
}

export interface SecurityEvent {
  id: string;
  cameraId: string;
  cameraNameAr: string;
  cameraNameEn: string;
  type: 'person' | 'motion' | 'sound' | 'battery' | 'connection' | 'snapshot';
  severity: 'high' | 'medium' | 'low';
  titleAr: string;
  titleEn: string;
  timestamp: string;
  synced: boolean;
}

export interface PlanDefinition {
  id: PlanId;
  nameAr: string;
  nameEn: string;
  taglineAr: string;
  taglineEn: string;
  monthlyUsd: number;
  yearlyUsd: number;
  maxCameras: number;
  maxMembers: number;
  maxStorageGb: number;
  retentionDays: number;
  p2pMode: boolean;
  mediamtxMode: boolean;
  pushNotifications: boolean;
  aiDetection: boolean;
  apiAccess: boolean;
  whiteLabel: boolean;
  popular?: boolean;
}

export interface FamilyAccount {
  id: string;
  nameAr: string;
  nameEn: string;
  email: string;
  planId: PlanId;
  status: 'active' | 'past_due' | 'canceled' | 'trialing';
  camerasCount: number;
  storageUsedGb: number;
  country: string;
  monthlyRevenueUsd: number;
  joinedDate: string;
}

export interface StarterFileMeta {
  path: string;
  phase: 'A' | 'B' | 'C' | 'docs';
  language: string;
  description: string;
  sizeBytes: number;
}
