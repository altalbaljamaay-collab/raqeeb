import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import type { TenantProperty, UserRole } from '../types';

export const DEFAULT_PROPERTIES: TenantProperty[] = [
  { id: 'all', nameAr: 'جميع العقارات', nameEn: 'All Properties' },
  { id: 'main-home', nameAr: 'المنزل الرئيسي', nameEn: 'Main Home' },
  { id: 'parents-villa', nameAr: 'منزل العائلة', nameEn: 'Family Villa' },
  { id: 'office-store', nameAr: 'المكتب / المتجر', nameEn: 'Office / Shop' },
];

const VALID_ROLES: UserRole[] = ['owner', 'admin', 'supervisor', 'viewer', 'sender'];

/** مخزن آمن يتعامل مع قيود localStorage داخل إطارات iframe والبيانات التالفة */
const safeLocalStorage: StateStorage = {
  getItem: (name) => {
    try {
      return typeof window !== 'undefined' ? window.localStorage.getItem(name) : null;
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    try {
      if (typeof window !== 'undefined') window.localStorage.setItem(name, value);
    } catch {
      // تجاهل أخطاء التخزين عند الامتلاء أو الحجب
    }
  },
  removeItem: (name) => {
    try {
      if (typeof window !== 'undefined') window.localStorage.removeItem(name);
    } catch {
      // تجاهل
    }
  },
};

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
      setRole: (currentRole) =>
        set({ currentRole: VALID_ROLES.includes(currentRole) ? currentRole : 'owner' }),
      setProperty: (currentProperty) => set({ currentProperty: currentProperty || 'all' }),
      setMediamtxApiUrl: (mediamtxApiUrl) => set({ mediamtxApiUrl }),
      setBatteryEcoMode: (batteryEcoMode) => set({ batteryEcoMode }),
      setWakeLockEnabled: (wakeLockEnabled) => set({ wakeLockEnabled }),
    }),
    {
      name: 'raqeeb_unified_store',
      storage: createJSONStorage(() => safeLocalStorage),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<AppStoreState>;
        return {
          ...current,
          ...p,
          currentRole: p.currentRole && VALID_ROLES.includes(p.currentRole) ? p.currentRole : 'owner',
          currentProperty: typeof p.currentProperty === 'string' && p.currentProperty ? p.currentProperty : 'all',
          properties:
            Array.isArray(p.properties) && p.properties.length > 0
              ? p.properties
              : DEFAULT_PROPERTIES,
        };
      },
    }
  )
);
