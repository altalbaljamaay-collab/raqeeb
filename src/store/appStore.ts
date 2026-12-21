import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { TenantProperty, UserRole } from '../types';

export const DEFAULT_PROPERTIES: TenantProperty[] = [
  { id: 'all', nameAr: 'جميع العقارات', nameEn: 'All Properties' },
  { id: 'main-home', nameAr: 'المنزل الرئيسي', nameEn: 'Main Home' },
  { id: 'parents-villa', nameAr: 'منزل العائلة', nameEn: 'Family Villa' },
  { id: 'office-store', nameAr: 'المكتب / المتجر', nameEn: 'Office / Shop' },
];

interface AppStoreState {
  currentRole: UserRole;
  currentProperty: string;
  properties: TenantProperty[];
  mediamtxApiUrl: string;
  batteryEcoMode: boolean;
  wakeLockEnabled: boolean;
  setRole: (role: UserRole) => void;
  setProperty: (propertyId: string) => void;
  setMediamtxApiUrl: (url: string) => void;
  setBatteryEcoMode: (enabled: boolean) => void;
  setWakeLockEnabled: (enabled: boolean) => void;
}

export const useAppStore = create<AppStoreState>()(
  persist(
    (set) => ({
      currentRole: 'owner',
      currentProperty: 'all',
      properties: DEFAULT_PROPERTIES,
      mediamtxApiUrl: 'http://127.0.0.1:9997',
      batteryEcoMode: false,
      wakeLockEnabled: false,
      setRole: (currentRole) => set({ currentRole }),
      setProperty: (currentProperty) => set({ currentProperty }),
      setMediamtxApiUrl: (mediamtxApiUrl) => set({ mediamtxApiUrl }),
      setBatteryEcoMode: (batteryEcoMode) => set({ batteryEcoMode }),
      setWakeLockEnabled: (wakeLockEnabled) => set({ wakeLockEnabled }),
    }),
    {
      name: 'raqeeb_unified_store',
    }
  )
);
