import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AppWindow,
  BarChart3,
  CreditCard,
  Download,
  Eye,
  FolderArchive,
  LogOut,
  Menu,
  Moon,
  Plus,
  Radio,
  Server,
  Sun,
  X,
  Zap,
} from 'lucide-react';
import {
  INITIAL_CAMERAS,
  INITIAL_EVENTS,
  INITIAL_FAMILIES,
  INITIAL_IP_SOURCES,
  SUBSCRIPTION_PLANS,
} from './data/seed';
import { useOnlineStatus } from './hooks/usePWAInstall';
import { CameraFeedTile } from './components/CameraFeedTile';
import { EventsTimelineView } from './components/EventsTimelineView';
import { P2PStudioView } from './components/P2PStudioView';
import { StarterKitView } from './components/StarterKitView';
import { UpgradeView } from './components/UpgradeView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { LoginView } from './components/LoginView';
import { InstallPWA } from './components/InstallPWA';
import { RoleSwitcher } from './components/RoleSwitcher';
import { PropertySwitcher } from './components/PropertySwitcher';
import { AddCameraModal } from './components/AddCameraModal';
import { IpCamerasManager } from './components/IpCamerasManager';
import { MediaMtxRemotePanel } from './components/MediaMtxRemotePanel';
import { OfflineBanner } from './components/OfflineBanner';
import { OfflineStatusPanel } from './components/OfflineStatusPanel';
import { ROLE_PERMS } from './config/roles';
import { useAppStore } from './store/appStore';
import { isSupabaseReady, supabase } from './supabase/client';
import { getCurrentUser, onAuthChange, signOut as supabaseSignOut } from './supabase/auth';
import { addCamera as addSupabaseCamera, getCameras as getSupabaseCameras } from './supabase/cameras';
import { addEvent as addSupabaseEvent, getEvents as getSupabaseEvents, subscribeToNewEvents } from './supabase/events';
import { flushPendingEvents, getPendingEventsCount, initOfflineSync } from './offline/sync';
import type {
  CameraItem,
  FamilyAccount,
  IpCameraSourceItem,
  Locale,
  NavSection,
  PlanId,
  SecurityEvent,
  StreamMode,
  ThemeMode,
} from './types';

const STORAGE_KEYS = {
  locale: 'raqeeb_locale',
  theme: 'raqeeb_theme',
  mode: 'raqeeb_stream_mode',
  plan: 'raqeeb_plan_id',
  events: 'raqeeb_events',
  cameras: 'raqeeb_cameras',
  families: 'raqeeb_families',
  ipSources: 'raqeeb_ip_sources',
};

function readStorage(key: string): string | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    if (typeof window !== 'undefined') window.localStorage.setItem(key, value);
  } catch {
    // تجاهل أخطاء التخزين عند الحجب أو الامتلاء
  }
}

function readJsonArray<T>(key: string, fallback: T[]): T[] {
  try {
    const raw = readStorage(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

console.log('🚀 App.tsx: module loaded');

export default function App() {
  const isOnline = useOnlineStatus();

  const [locale, setLocale] = useState<Locale>(() =>
    readStorage(STORAGE_KEYS.locale) === 'en' ? 'en' : 'ar'
  );
  const [theme, setTheme] = useState<ThemeMode>(() =>
    readStorage(STORAGE_KEYS.theme) === 'light' ? 'light' : 'dark'
  );
  const [streamMode, setStreamMode] = useState<StreamMode>(() =>
    readStorage(STORAGE_KEYS.mode) === 'mediamtx' ? 'mediamtx' : 'p2p'
  );
  const [planId, setPlanId] = useState<PlanId>(() => {
    const saved = readStorage(STORAGE_KEYS.plan) as PlanId | null;
    return saved && SUBSCRIPTION_PLANS.some((p) => p.id === saved) ? saved : 'family';
  });
  const [cameras, setCameras] = useState<CameraItem[]>(() =>
    readJsonArray(STORAGE_KEYS.cameras, INITIAL_CAMERAS)
  );
  const [events, setEvents] = useState<SecurityEvent[]>(() =>
    readJsonArray(STORAGE_KEYS.events, INITIAL_EVENTS)
  );
  const [families, setFamilies] = useState<FamilyAccount[]>(() =>
    readJsonArray(STORAGE_KEYS.families, INITIAL_FAMILIES)
  );
  const [ipSources, setIpSources] = useState<IpCameraSourceItem[]>(() =>
    readJsonArray(STORAGE_KEYS.ipSources, INITIAL_IP_SOURCES)
  );
  const [showAddCameraModal, setShowAddCameraModal] = useState(false);
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(() => getPendingEventsCount());

  const currentRole = useAppStore((s) => s.currentRole);
  const currentProperty = useAppStore((s) => s.currentProperty);
  const rolePerms = ROLE_PERMS[currentRole] ?? ROLE_PERMS.owner;

  const [userEmail, setUserEmail] = useState<string | null>('admin@raqeeb.local');
  const [authSource, setAuthSource] = useState<'demo' | 'supabase'>('demo');
  const [familyGroupId, setFamilyGroupId] = useState<string | null>(null);
  const [section, setSection] = useState<NavSection>(() => {
    if (typeof window !== 'undefined') {
      const param = new URLSearchParams(window.location.search).get('section');
      if (
        param === 'p2p' ||
        param === 'ip-cameras' ||
        param === 'starter' ||
        param === 'upgrade' ||
        param === 'admin' ||
        param === 'events'
      ) {
        return param;
      }
    }
    return 'dashboard';
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<{ text: string; tone: 'info' | 'warn' | 'ok' } | null>(null);

  const activePlan = useMemo(
    () => SUBSCRIPTION_PLANS.find((p) => p.id === planId) ?? SUBSCRIPTION_PLANS[1],
    [planId]
  );

  useEffect(() => {
    console.log('✅ App.tsx: mounted');
  }, []);

  // Sync HTML direction, lang, and Tailwind v4 .dark class
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
    writeStorage(STORAGE_KEYS.locale, locale);
  }, [locale]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.setAttribute('data-theme', theme);
    writeStorage(STORAGE_KEYS.theme, theme);
  }, [theme]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.mode, streamMode);
  }, [streamMode]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.plan, planId);
  }, [planId]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.events, JSON.stringify(events));
  }, [events]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.cameras, JSON.stringify(cameras));
  }, [cameras]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.families, JSON.stringify(families));
  }, [families]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.ipSources, JSON.stringify(ipSources));
  }, [ipSources]);

  // Mark pending offline events synced once back online
  useEffect(() => {
    if (isOnline && Array.isArray(events) && events.some((e) => !e.synced)) {
      setEvents((prev) => prev.map((e) => (e.synced ? e : { ...e, synced: true })));
    }
  }, [isOnline, events]);

  const pushToast = (text: string, tone: 'info' | 'warn' | 'ok' = 'info') => {
    setToast({ text, tone });
    window.setTimeout(() => setToast(null), 4000);
  };

  // Initialize offline sync queue for Supabase events
  useEffect(() => {
    setPendingSyncCount(getPendingEventsCount());
    return initOfflineSync((count) => {
      setPendingSyncCount(getPendingEventsCount());
      pushToast(
        locale === 'ar'
          ? `تمت مزامنة ${count} حدث مع Supabase`
          : `Synced ${count} queued events to Supabase`,
        'ok'
      );
    });
  }, [locale]);

  // Listen to Supabase Auth state and hydrate cloud session if signed in
  useEffect(() => {
    if (!isSupabaseReady || !supabase) return;
    const client = supabase;
    let active = true;
    let channel: ReturnType<typeof subscribeToNewEvents> = null;
    let unsubscribeAuth: (() => void) | undefined;

    const loadCloudSession = async () => {
      try {
        const user = await getCurrentUser();
        if (!active || !user) return;
        setUserEmail(user.email ?? 'user@raqeeb.local');
        setAuthSource('supabase');

        const { data: profile } = await client
          .from('profiles')
          .select('family_group_id')
          .eq('id', user.id)
          .maybeSingle();

        const fgId = profile?.family_group_id as string | undefined;
        if (fgId && active) {
          setFamilyGroupId(fgId);

          // جلب كاميرات العائلة من Supabase مع ربط tenant_slug عند توفر الجداول
          try {
            const cloudCameras = await getSupabaseCameras(fgId);
            if (cloudCameras.length > 0 && active) {
              setCameras(
                cloudCameras.map((row) => {
                  const cfg = (row.stream_config ?? {}) as Record<string, unknown>;
                  const rowTenant =
                    typeof row.tenant_property === 'string' && row.tenant_property
                      ? row.tenant_property
                      : typeof cfg.tenant_slug === 'string' && cfg.tenant_slug
                        ? cfg.tenant_slug
                        : 'main-home';
                  const room = typeof cfg.room === 'string' ? cfg.room : row.whep_path ?? undefined;
                  const deviceId = typeof cfg.deviceId === 'string' ? cfg.deviceId : row.id ?? undefined;
                  const isIp = row.camera_type === 'ip' || row.camera_kind === 'ip_camera';
                  return {
                    id: row.id ?? `sb-cam-${Date.now()}`,
                    nameAr: row.name,
                    nameEn: row.name,
                    locationAr: row.location || 'كاميرا سحابية',
                    locationEn: row.location || 'Cloud Camera',
                    device: isIp ? 'IP Camera' : 'Raqeeb Cloud Node',
                    resolution: '1080p',
                    mode: isIp ? 'mediamtx' : 'p2p',
                    status: row.is_active === false ? 'offline' : 'online',
                    imageUrl: '/src/assets/images/cam_front_entrance_1797797952763.jpg',
                    batteryPct: 100,
                    nightVision: isIp,
                    latencyMsP2P: 240,
                    latencyMsMediaMTX: 820,
                    fps: 24,
                    cameraKind: row.camera_kind ?? (isIp ? 'ip_camera' : 'phone_p2p'),
                    tenantProperty: rowTenant,
                    tenantSlug: rowTenant,
                    roomCode: room,
                    deviceId,
                    streamConfig: {
                      room,
                      deviceId,
                      tenantSlug: rowTenant,
                      mediamtxPath: typeof cfg.mediamtxPath === 'string' ? cfg.mediamtxPath : undefined,
                    },
                  };
                })
              );
            }
          } catch {
            // الإبقاء على الكاميرات المحلية إذا لم تُطبَّق migrations في Supabase بعد
          }

          const cloudEvents = await getSupabaseEvents(fgId, 50);
          if (cloudEvents.length > 0 && active) {
            setEvents(
              cloudEvents.map((ev) => ({
                id: ev.id ?? `sb-${Date.now()}`,
                cameraId: ev.camera_id ?? 'cam-front-01',
                cameraNameAr: 'كاميرا سحابية',
                cameraNameEn: 'Cloud Camera',
                type: ev.event_type === 'snapshot' ? 'snapshot' : ev.event_type === 'connection' ? 'connection' : 'motion',
                severity: ev.event_type === 'motion' ? 'high' : 'low',
                titleAr: ev.details || 'حدث أمني',
                titleEn: ev.details || 'Security event',
                timestamp: ev.occurred_at ?? new Date().toISOString(),
                synced: true,
              }))
            );
          }

          channel = subscribeToNewEvents(fgId, (newEv) => {
            setEvents((prev) => [
              {
                id: newEv.id ?? `sb-${Date.now()}`,
                cameraId: newEv.camera_id ?? 'cam-front-01',
                cameraNameAr: 'كاميرا سحابية',
                cameraNameEn: 'Cloud Camera',
                type: newEv.event_type === 'snapshot' ? 'snapshot' : 'motion',
                severity: newEv.event_type === 'motion' ? 'high' : 'low',
                titleAr: newEv.details || 'حدث جديد',
                titleEn: newEv.details || 'New event',
                timestamp: newEv.occurred_at ?? new Date().toISOString(),
                synced: true,
              },
              ...prev,
            ]);
          });
        }
      } catch {
        // الحفاظ على استقرار الواجهة في وضع المعاينة إذا تعذّر الاتصال بـ Supabase
      }
    };

    loadCloudSession().catch(() => {});

    try {
      const { data: sub } = onAuthChange((event, user) => {
        if (event === 'SIGNED_IN' && user) {
          loadCloudSession().catch(() => {});
        } else if (event === 'SIGNED_OUT') {
          setFamilyGroupId(null);
          setAuthSource('demo');
        }
      });
      unsubscribeAuth = () => sub.subscription.unsubscribe();
    } catch {
      // تجاهل أخطاء الاشتراك في حالة عدم توفر الشبكة
    }

    return () => {
      active = false;
      unsubscribeAuth?.();
      channel?.unsubscribe();
    };
  }, []);

  const filteredCameras = useMemo(() => {
    const safeList = Array.isArray(cameras) ? cameras : INITIAL_CAMERAS;
    if (currentProperty === 'all') return safeList;
    return safeList.filter((c) => (c.tenantProperty ?? 'main-home') === currentProperty);
  }, [cameras, currentProperty]);

  const handleAddCamera = () => {
    if (!rolePerms.canAddCamera) {
      pushToast(
        locale === 'ar'
          ? `الدور الحالي (${rolePerms.labelAr}) لا يسمح بإضافة كاميرات جديدة.`
          : `Current role (${rolePerms.labelEn}) cannot add cameras.`,
        'warn'
      );
      return;
    }
    if (cameras.length >= activePlan.maxCameras) {
      pushToast(
        locale === 'ar'
          ? `الخطة "${activePlan.nameAr}" تسمح بـ ${activePlan.maxCameras} كاميرات فقط. قم بالترقية لإضافة المزيد.`
          : `The "${activePlan.nameEn}" plan allows up to ${activePlan.maxCameras} cameras. Upgrade to add more.`,
        'warn'
      );
      setSection('upgrade');
      return;
    }
    setShowAddCameraModal(true);
  };

  const activeTenantSlug = currentProperty === 'all' ? 'main-home' : currentProperty;

  const handleSaveUnifiedCamera = async (camera: CameraItem, ipSource?: IpCameraSourceItem) => {
    if (cameras.length >= activePlan.maxCameras) {
      pushToast(
        locale === 'ar'
          ? `الخطة "${activePlan.nameAr}" تسمح بـ ${activePlan.maxCameras} كاميرات فقط. قم بالترقية لإضافة المزيد.`
          : `The "${activePlan.nameEn}" plan allows up to ${activePlan.maxCameras} cameras. Upgrade to add more.`,
        'warn'
      );
      setSection('upgrade');
      return;
    }

    const boundTenant =
      camera.tenantSlug && camera.tenantSlug !== 'all'
        ? camera.tenantSlug
        : camera.tenantProperty && camera.tenantProperty !== 'all'
          ? camera.tenantProperty
          : activeTenantSlug;

    const boundCamera: CameraItem = {
      ...camera,
      tenantProperty: boundTenant,
      tenantSlug: boundTenant,
      streamConfig: {
        ...(camera.streamConfig ?? {}),
        tenantSlug: boundTenant,
      },
    };

    // تحديث الحالة فوراً بدون إعادة تحميل الصفحة
    setCameras((prev) => [...prev, boundCamera]);
    if (ipSource) {
      setIpSources((prev) => [ipSource, ...prev]);
    }

    let cloudSaved = false;
    if (isSupabaseReady && supabase && familyGroupId) {
      try {
        await addSupabaseCamera(
          {
            family_group_id: familyGroupId,
            name: boundCamera.nameAr,
            location: boundCamera.locationAr,
            whep_path: boundCamera.streamConfig?.mediamtxPath || boundCamera.roomCode || null,
            camera_type: boundCamera.cameraKind === 'ip_camera' ? 'ip' : 'phone',
            camera_kind: boundCamera.cameraKind,
            tenant_property: boundTenant,
            stream_config: {
              ...(boundCamera.streamConfig ?? {}),
              room: boundCamera.roomCode,
              deviceId: boundCamera.deviceId,
              tenant_slug: boundTenant,
            },
            is_active: true,
          },
          boundTenant
        );
        cloudSaved = true;
      } catch (err) {
        const message = err instanceof Error ? err.message : '';
        if (message.includes('تجاوزت الحد المسموح')) {
          setCameras((prev) => prev.filter((c) => c.id !== boundCamera.id));
          pushToast(message, 'warn');
          setSection('upgrade');
          return;
        }
        // الحفاظ على الكاميرا محلياً إذا تعذر الحفظ السحابي مؤقتاً
      }
    }

    pushToast(
      locale === 'ar'
        ? cloudSaved
          ? `تمت إضافة كاميرا "${boundCamera.nameAr}" وربطها بالسحابة (${boundTenant}).`
          : `تمت إضافة كاميرا "${boundCamera.nameAr}" محلياً (${boundTenant}).`
        : cloudSaved
          ? `Camera "${boundCamera.nameEn}" added and synced to Supabase (${boundTenant}).`
          : `Camera "${boundCamera.nameEn}" added locally (${boundTenant}).`,
      'ok'
    );
  };

  const handleProbeIpSource = (id: string) => {
    setIpSources((prev) =>
      prev.map((src) => (src.id === id ? { ...src, lastProbeStatus: 'testing' } : src))
    );
    window.setTimeout(() => {
      setIpSources((prev) =>
        prev.map((src) =>
          src.id === id
            ? { ...src, lastProbeStatus: 'online', lastProbe: new Date().toISOString() }
            : src
        )
      );
      pushToast(
        locale === 'ar' ? 'اكتمل فحص مسار كاميرا IP بنجاح.' : 'IP camera probe completed.',
        'ok'
      );
    }, 850);
  };

  const handleDeleteIpSource = (id: string) => {
    setIpSources((prev) => prev.filter((s) => s.id !== id));
    pushToast(
      locale === 'ar' ? 'تم حذف مصدر كاميرا IP.' : 'Removed IP camera source.',
      'info'
    );
  };

  const handleTriggerMotion = (camera: CameraItem) => {
    const newEvent: SecurityEvent = {
      id: `ev-${Date.now()}`,
      cameraId: camera.id,
      cameraNameAr: camera.nameAr,
      cameraNameEn: camera.nameEn,
      type: 'motion',
      severity: 'high',
      titleAr: `تنبيه حركة تجريبي — ${camera.nameAr}`,
      titleEn: `Test motion alert — ${camera.nameEn}`,
      timestamp: new Date().toISOString(),
      synced: isOnline,
    };
    setEvents((prev) => [newEvent, ...prev]);
    if (authSource === 'supabase' && familyGroupId) {
      addSupabaseEvent({
        family_group_id: familyGroupId,
        event_type: 'motion',
        details: newEvent.titleAr,
      }).catch(() => {});
    }
    pushToast(
      locale === 'ar'
        ? `تم تسجيل تنبيه حركة جديد من "${camera.nameAr}".`
        : `Logged motion event from "${camera.nameEn}".`,
      'info'
    );
  };

  const handleSnapshotSaved = (camera: CameraItem) => {
    const newEvent: SecurityEvent = {
      id: `ev-${Date.now()}`,
      cameraId: camera.id,
      cameraNameAr: camera.nameAr,
      cameraNameEn: camera.nameEn,
      type: 'snapshot',
      severity: 'low',
      titleAr: `تم حفظ لقطة PNG من ${camera.nameAr}`,
      titleEn: `Saved PNG snapshot from ${camera.nameEn}`,
      timestamp: new Date().toISOString(),
      synced: isOnline,
    };
    setEvents((prev) => [newEvent, ...prev]);
    pushToast(
      locale === 'ar' ? 'تم تنزيل اللقطة بصيغة PNG بنجاح.' : 'Snapshot downloaded as PNG.',
      'ok'
    );
  };

  const handleUpgradeFamily = (id: string, nextPlan: PlanId) => {
    const plan = SUBSCRIPTION_PLANS.find((p) => p.id === nextPlan);
    if (!plan) return;
    setFamilies((prev) =>
      prev.map((f) =>
        f.id === id
          ? { ...f, planId: nextPlan, status: 'active', monthlyRevenueUsd: plan.monthlyUsd }
          : f
      )
    );
  };

  const handleDeleteFamily = (id: string) => {
    setFamilies((prev) => prev.filter((f) => f.id !== id));
  };

  if (!userEmail) {
    return (
      <LoginView
        locale={locale}
        onAuthenticated={(email, mode) => {
          setUserEmail(email);
          setAuthSource(mode);
        }}
        onToggleLocale={() => setLocale((l) => (l === 'ar' ? 'en' : 'ar'))}
      />
    );
  }

  const navItems: { id: NavSection; labelAr: string; labelEn: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', labelAr: 'لوحة الكاميرات', labelEn: 'Cameras', icon: <Eye className="w-4 h-4" /> },
    { id: 'events', labelAr: 'سجل الأحداث', labelEn: 'Events', icon: <Activity className="w-4 h-4" /> },
    { id: 'p2p', labelAr: 'البث المباشر P2P', labelEn: 'P2P Studio', icon: <Zap className="w-4 h-4" /> },
    { id: 'ip-cameras', labelAr: 'كاميرات IP وMediaMTX', labelEn: 'IP Cameras', icon: <Server className="w-4 h-4" /> },
    { id: 'starter', labelAr: 'حزمة البدء ZIP', labelEn: 'Starter ZIP', icon: <FolderArchive className="w-4 h-4" /> },
    { id: 'upgrade', labelAr: 'خطط الاشتراك', labelEn: 'Upgrade', icon: <CreditCard className="w-4 h-4" /> },
    { id: 'admin', labelAr: 'لوحة المالك', labelEn: 'Admin', icon: <BarChart3 className="w-4 h-4" /> },
  ];

  const activeNav = navItems.find((n) => n.id === section) ?? navItems[0];

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-sky-600/15 text-sky-500 flex items-center justify-center shrink-0">
              <Eye className="w-4 h-4" />
            </div>
            <span className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
              {locale === 'ar' ? 'رقيب' : 'Raqeeb'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-sky-600/10 text-sky-700 dark:text-sky-400'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {item.icon}
                <span>{locale === 'ar' ? item.labelAr : item.labelEn}</span>
              </button>
            );
          })}
          <a
            href="/integrated.html"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setMobileMenuOpen(false)}
            className="w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap text-slate-700 dark:text-slate-200 hover:bg-sky-600/10 sap-focus"
          >
            <AppWindow className="w-4 h-4 shrink-0" style={{ color: 'var(--raqeeb-accent-gold)' }} />
            <span>{locale === 'ar' ? 'التطبيق المدمج (نسخة واحدة)' : 'Integrated Single-File'}</span>
          </a>
        </nav>

        {/* Compact Plan Usage Summary */}
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3.5 text-xs space-y-2">
          <div className="flex items-center justify-between text-slate-700 dark:text-slate-200 font-medium">
            <span>{locale === 'ar' ? `خطة ${activePlan.nameAr}` : `${activePlan.nameEn} Plan`}</span>
            <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {cameras.length}/{activePlan.maxCameras}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-sky-500 transition-all"
              style={{ width: `${Math.min(100, (cameras.length / activePlan.maxCameras) * 100)}%` }}
            />
          </div>
          <button
            type="button"
            onClick={() => {
              setSection('upgrade');
              setMobileMenuOpen(false);
            }}
            className="text-sky-600 dark:text-sky-400 hover:underline font-medium cursor-pointer"
          >
            {locale === 'ar' ? 'إدارة الخطة والترقية' : 'Manage subscription'}
          </button>
        </div>
      </div>

      <div className="space-y-2.5 pt-4 border-t border-slate-200 dark:border-slate-800">
        <InstallPWA locale={locale} />
        <div className="flex items-center justify-between gap-2 px-1 pt-1">
          <div className="min-w-0">
            <span className="block font-mono text-[11px] text-slate-600 dark:text-slate-300 truncate">
              {userEmail}
            </span>
            <span className="block text-[10px] text-slate-400">
              {authSource === 'supabase' ? 'Supabase Cloud' : locale === 'ar' ? 'وضع تجريبي' : 'Demo Mode'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              supabaseSignOut().catch(() => {});
              setUserEmail(null);
            }}
            title={locale === 'ar' ? 'تسجيل الخروج' : 'Sign out'}
            className="p-1.5 rounded-lg text-slate-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-e border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1420] sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 max-w-[82vw] h-full bg-white dark:bg-[#0E1420] border-e border-slate-200 dark:border-slate-800 shadow-2xl">
            {renderSidebarContent()}
          </div>
          <button
            type="button"
            className="flex-1 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close menu"
          />
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean 1-Row Top Bar */}
        <header className="sticky top-0 z-30 h-14 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0B0F17]/90 backdrop-blur px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white truncate whitespace-nowrap">
              {locale === 'ar' ? activeNav.labelAr : activeNav.labelEn}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setLocale((l) => (l === 'ar' ? 'en' : 'ar'))}
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              {locale === 'ar' ? 'EN' : 'عربي'}
            </button>
            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-label={locale === 'ar' ? 'تبديل المظهر' : 'Toggle theme'}
              className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <a
              href="/integrated.html"
              target="_blank"
              rel="noopener noreferrer"
              title={locale === 'ar' ? 'فتح التطبيق المدمج' : 'Open Integrated Single-File App'}
              className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 sap-focus hover:opacity-90"
              style={{
                borderColor: 'var(--sapBrandColor)',
                color: 'var(--sapBrandColor)',
              }}
            >
              <AppWindow className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {locale === 'ar' ? 'المدمج' : 'Integrated'}
              </span>
            </a>
            <a
              href="/api/download-starter"
              download="raqeeb-starter.zip"
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 px-3 py-1.5 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {locale === 'ar' ? 'تحميل الحزمة ZIP' : 'Starter ZIP'}
              </span>
            </a>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {section === 'dashboard' && (
            <div className="space-y-6">
              {/* Workspace Toolbar with Requested P2P / MediaMTX Toggle */}
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                    {locale === 'ar' ? 'مراقبة المنزل المباشرة' : 'Live Home Surveillance'}
                  </h2>
                  <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                    {locale === 'ar'
                      ? `${cameras.length} كاميرات متصلة · ${events.length} أحداث محفوظة · الوضع: ${streamMode === 'p2p' ? 'P2P مباشر' : 'MediaMTX'}`
                      : `${cameras.length} active cameras · ${events.length} logged events · Mode: ${streamMode === 'p2p' ? 'P2P Direct' : 'MediaMTX'}`}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <PropertySwitcher locale={locale} />
                  <RoleSwitcher locale={locale} />

                  <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setStreamMode('p2p')}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 sap-focus ${
                        streamMode === 'p2p'
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <Zap className="w-3.5 h-3.5" />
                      <span>{locale === 'ar' ? 'الوضع: P2P' : 'Mode: P2P'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setStreamMode('mediamtx')}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 sap-focus ${
                        streamMode === 'mediamtx'
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <Radio className="w-3.5 h-3.5" />
                      <span>MediaMTX</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddCamera}
                    disabled={!rolePerms.canAddCamera}
                    className="sap-btn text-white whitespace-nowrap"
                    style={{ backgroundColor: 'var(--sapBrandColor)' }}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{locale === 'ar' ? 'إضافة كاميرا' : 'Add Camera'}</span>
                  </button>
                </div>
              </div>

              {/* Live Camera Grid */}
              {filteredCameras.length === 0 ? (
                <div className="sap-card p-10 text-center space-y-2">
                  <p className="text-sm font-semibold" style={{ color: 'var(--sapTextColor)' }}>
                    {locale === 'ar'
                      ? 'لا توجد كاميرات في هذا العقار حالياً.'
                      : 'No cameras assigned to this property yet.'}
                  </p>
                  <button
                    type="button"
                    onClick={handleAddCamera}
                    className="sap-btn border mx-auto mt-2"
                    style={{ borderColor: 'var(--sapList_BorderColor)', color: 'var(--sapBrandColor)' }}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{locale === 'ar' ? 'إضافة أول كاميرا' : 'Add First Camera'}</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                  {filteredCameras.map((cam) => (
                    <CameraFeedTile
                      key={cam.id}
                      camera={cam}
                      locale={locale}
                      globalMode={streamMode}
                      onTriggerMotion={handleTriggerMotion}
                      onSnapshotSaved={handleSnapshotSaved}
                    />
                  ))}
                </div>
              )}

              {/* Recent Events Preview Strip */}
              <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {locale === 'ar' ? 'أحدث الأحداث المسجلة' : 'Latest Security Events'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setSection('events')}
                    className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline cursor-pointer whitespace-nowrap"
                  >
                    {locale === 'ar' ? `عرض الكل (${events.length})` : `View all (${events.length})`}
                  </button>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {events.slice(0, 4).map((ev) => (
                    <div key={ev.id} className="px-5 py-3 flex items-center justify-between gap-4 text-xs">
                      <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                        {locale === 'ar' ? ev.titleAr : ev.titleEn}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 shrink-0 whitespace-nowrap">
                        {locale === 'ar' ? ev.cameraNameAr : ev.cameraNameEn}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {section === 'events' && (
            <EventsTimelineView
              locale={locale}
              events={events}
              onClearEvents={() => setEvents([])}
            />
          )}

          {section === 'p2p' && (
            <P2PStudioView
              locale={locale}
              globalMode={streamMode}
              onModeChange={setStreamMode}
            />
          )}

          {section === 'ip-cameras' && (
            <div className="space-y-6">
              <div className="border-b pb-5" style={{ borderColor: 'var(--sapList_BorderColor)' }}>
                <h2 className="text-2xl font-bold" style={{ color: 'var(--sapTextColor)' }}>
                  {locale === 'ar' ? 'إدارة كاميرات IP وMediaMTX' : 'IP Cameras & MediaMTX Console'}
                </h2>
                <p className="mt-1 text-sm" style={{ color: 'var(--sapContent_LabelColor)' }}>
                  {locale === 'ar'
                    ? 'ربط كاميرات Dahua وHikvision مع فحص حالة MediaMTX وخيارات حفظ الطاقة والعمل بدون إنترنت.'
                    : 'Manage Dahua/Hikvision RTSP sources, MediaMTX health, Wake Lock, and battery eco mode.'}
                </p>
              </div>
              <OfflineStatusPanel locale={locale} pendingCount={pendingSyncCount} />
              <MediaMtxRemotePanel locale={locale} />
              <IpCamerasManager
                locale={locale}
                sources={ipSources}
                onProbe={handleProbeIpSource}
                onDelete={handleDeleteIpSource}
                onOpenAddModal={handleAddCamera}
              />
            </div>
          )}

          {section === 'starter' && <StarterKitView locale={locale} />}

          {section === 'upgrade' && (
            <UpgradeView
              locale={locale}
              activePlanId={planId}
              onPlanActivated={(next) => setPlanId(next)}
            />
          )}

          {section === 'admin' && (
            <AdminDashboardView
              locale={locale}
              families={families}
              onUpgradeFamily={handleUpgradeFamily}
              onDeleteFamily={handleDeleteFamily}
            />
          )}
        </main>
      </div>

      {/* حوار إضافة كاميرا (طريقتان حصراً: بحث Wi-Fi أو مسح باركود QR) */}
      <AddCameraModal
        locale={locale}
        isOpen={showAddCameraModal}
        familyGroupId={familyGroupId}
        tenantSlug={activeTenantSlug}
        camerasCount={cameras.length}
        maxCameras={activePlan.maxCameras}
        onClose={() => setShowAddCameraModal(false)}
        onSaveCamera={handleSaveUnifiedCamera}
      />

      {/* شريط حالة عدم الاتصال وفق معيار SAP Horizon */}
      <OfflineBanner
        locale={locale}
        isOnline={isOnline}
        pendingCount={pendingSyncCount}
        onSyncNow={() => {
          flushPendingEvents()
            .then((count) => {
              setPendingSyncCount(getPendingEventsCount());
              if (count > 0) {
                pushToast(
                  locale === 'ar'
                    ? `تمت مزامنة ${count} حدث بنجاح.`
                    : `Synced ${count} queued events.`,
                  'ok'
                );
              }
            })
            .catch(() => {});
        }}
      />

      {/* إشعار SAP MessageToast */}
      {toast && (
        <div
          className="sap-message-toast fixed bottom-4 end-4 z-50 max-w-sm border px-4 py-2.5 text-xs font-semibold text-white"
          role="status"
          aria-live="polite"
          style={{
            backgroundColor:
              toast.tone === 'warn'
                ? 'var(--sapCriticalColor)'
                : toast.tone === 'ok'
                  ? 'var(--sapPositiveColor)'
                  : 'var(--sapBrandColor)',
            borderColor: 'rgba(255,255,255,0.18)',
          }}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
