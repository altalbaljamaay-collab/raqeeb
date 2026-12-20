export type Locale = 'ar' | 'en';
export type ThemeMode = 'dark' | 'light';
export type StreamMode = 'p2p' | 'mediamtx';
export type PlanId = 'free' | 'family' | 'pro' | 'business';
export type CurrencyCode = 'USD' | 'SAR' | 'EGP' | 'YER';
export type BillingCycle = 'monthly' | 'yearly';
export type PaymentProvider = 'paddle' | 'stripe';

export type NavSection =
  | 'dashboard'
  | 'events'
  | 'p2p'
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
