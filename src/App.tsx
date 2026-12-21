import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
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
  Sun,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import {
  EXTRA_CAMERA_POOL,
  INITIAL_CAMERAS,
  INITIAL_EVENTS,
  INITIAL_FAMILIES,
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
import { PWAInstallButton } from './components/PWAInstallButton';
import { isSupabaseReady, supabase } from './supabase/client';
import { getCurrentUser, onAuthChange, signOut as supabaseSignOut } from './supabase/auth';
import { addEvent as addSupabaseEvent, getEvents as getSupabaseEvents, subscribeToNewEvents } from './supabase/events';
import {
  flushPendingEvents,
  getPendingEventsCount,
  initOfflineSync,
} from './offline/sync';
import type {
  CameraItem,
  FamilyAccount,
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
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const isOnline = useOnlineStatus();

  const [locale, setLocale] = useState<Locale>(() =>
    localStorage.getItem(STORAGE_KEYS.locale) === 'en' ? 'en' : 'ar'
  );
  const [theme, setTheme] = useState<ThemeMode>(() =>
    localStorage.getItem(STORAGE_KEYS.theme) === 'light' ? 'light' : 'dark'
  );
  const [streamMode, setStreamMode] = useState<StreamMode>(() =>
    localStorage.getItem(STORAGE_KEYS.mode) === 'mediamtx' ? 'mediamtx' : 'p2p'
  );
  const [planId, setPlanId] = useState<PlanId>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.plan) as PlanId | null;
    return saved && SUBSCRIPTION_PLANS.some((p) => p.id === saved) ? saved : 'family';
  });
  const [cameras, setCameras] = useState<CameraItem[]>(() =>
    readJson(STORAGE_KEYS.cameras, INITIAL_CAMERAS)
  );
  const [events, setEvents] = useState<SecurityEvent[]>(() =>
    readJson(STORAGE_KEYS.events, INITIAL_EVENTS)
  );
  const [families, setFamilies] = useState<FamilyAccount[]>(() =>
    readJson(STORAGE_KEYS.families, INITIAL_FAMILIES)
  );

  const [userEmail, setUserEmail] = useState<string | null>('admin@raqeeb.local');
  const [authSource, setAuthSource] = useState<'demo' | 'supabase'>('demo');
  const [familyGroupId, setFamilyGroupId] = useState<string | null>(null);
  const familyGroupIdRef = useRef<string | null>(null);
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(() => getPendingEventsCount());
  const [section, setSection] = useState<NavSection>(() => {
    if (typeof window !== 'undefined') {
      const param = new URLSearchParams(window.location.search).get('section');
      if (param === 'p2p' || param === 'starter' || param === 'upgrade' || param === 'admin' || param === 'events') {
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

  // Sync HTML direction, lang, and Tailwind v4 .dark class
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
    localStorage.setItem(STORAGE_KEYS.locale, locale);
  }, [locale]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem(STORAGE_KEYS.theme, theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.mode, streamMode);
  }, [streamMode]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.plan, planId);
  }, [planId]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.events, JSON.stringify(events));
  }, [events]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.cameras, JSON.stringify(cameras));
  }, [cameras]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.families, JSON.stringify(families));
  }, [families]);

  // Mark pending offline events synced once back online
  useEffect(() => {
    if (isOnline && events.some((e) => !e.synced)) {
      setEvents((prev) => prev.map((e) => (e.synced ? e : { ...e, synced: true })));
    }
  }, [isOnline, events]);

  const pushToast = (text: string, tone: 'info' | 'warn' | 'ok' = 'info') => {
    setToast({ text, tone });
    window.setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    familyGroupIdRef.current = familyGroupId;
  }, [familyGroupId]);

  // Initialize offline sync queue for Supabase events
  useEffect(() => {
    return initOfflineSync(
      () => familyGroupIdRef.current,
      (count) => {
        pushToast(
          locale === 'ar'
            ? `تمت مزامنة ${count} حدث مع Supabase`
            : `Synced ${count} queued events to Supabase`,
          'ok'
        );
      },
      (pending) => setPendingSyncCount(pending)
    );
  }, [locale]);

  // Listen to Supabase Auth state and hydrate cloud session if signed in
  useEffect(() => {
    if (!isSupabaseReady || !supabase) return;
    const client = supabase;
    let active = true;
    let channel: ReturnType<typeof subscribeToNewEvents> = null;

    const loadCloudSession = async () => {
      const user = await getCurrentUser();
      if (!active || !user) return;
      setUserEmail(user.email ?? 'user@raqeeb.local');
      setAuthSource('supabase');

      try {
        const { data: profile } = await client
          .from('profiles')
          .select('family_group_id')
          .eq('id', user.id)
          .maybeSingle();

        const fgId = profile?.family_group_id as string | undefined;
        if (fgId && active) {
          setFamilyGroupId(fgId);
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
        // Keep local UI responsive if migrations haven't been run yet
      }
    };

    loadCloudSession();

    const { data: sub } = onAuthChange((event, user) => {
      if (event === 'SIGNED_IN' && user) {
        loadCloudSession();
      } else if (event === 'SIGNED_OUT') {
        setFamilyGroupId(null);
        setAuthSource('demo');
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
      channel?.unsubscribe();
    };
  }, []);

  const handleAddCamera = () => {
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
    if (cameras.some((c) => c.id === EXTRA_CAMERA_POOL.id)) {
      pushToast(
        locale === 'ar'
          ? 'تمت إضافة جميع الكاميرات التجريبية المتاحة. استخدم قسم P2P لربط هاتف جديد فعلياً.'
          : 'All demo cameras are active. Open P2P Studio to pair a real phone camera.',
        'info'
      );
      setSection('p2p');
      return;
    }
    setCameras((prev) => [...prev, EXTRA_CAMERA_POOL]);
    pushToast(
      locale === 'ar'
        ? 'تمت إضافة كاميرا "المرآب والممر الخارجي" (رؤية ليلية).'
        : 'Added "Garage & Driveway" night-vision camera.',
      'ok'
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
    if (authSource === 'supabase' && familyGroupId) {
      addSupabaseEvent({
        family_group_id: familyGroupId,
        event_type: 'snapshot',
        details: newEvent.titleAr,
      }).catch(() => {});
    }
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
        <PWAInstallButton locale={locale} />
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

                <div className="flex flex-wrap items-center gap-3">
                  <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setStreamMode('p2p')}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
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
                      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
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
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{locale === 'ar' ? 'إضافة كاميرا' : 'Add Camera'}</span>
                  </button>
                </div>
              </div>

              {/* Live Camera Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {cameras.map((cam) => (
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

      {/* Offline & Pending Sync Indicator */}
      {(!isOnline || pendingSyncCount > 0) && (
        <div className="fixed bottom-4 start-4 z-50 flex items-center gap-2.5 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-medium text-white shadow-lg border border-amber-500">
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>
            {!isOnline
              ? locale === 'ar'
                ? 'وضع غير متصل — تُحفظ الأحداث محلياً'
                : 'Offline mode — caching locally'
              : locale === 'ar'
                ? 'أحداث بانتظار المزامنة'
                : 'Pending cloud sync'}
          </span>
          {pendingSyncCount > 0 && (
            <span className="rounded bg-black/25 px-1.5 py-0.5 font-mono text-[11px] tabular-nums">
              {pendingSyncCount}
            </span>
          )}
          {isOnline && pendingSyncCount > 0 && (
            <button
              type="button"
              onClick={() => {
                flushPendingEvents(() => familyGroupIdRef.current).catch(() => {});
              }}
              className="underline underline-offset-2 hover:opacity-90 cursor-pointer whitespace-nowrap"
            >
              {locale === 'ar' ? 'مزامنة الآن' : 'Sync now'}
            </button>
          )}
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-4 end-4 z-50 max-w-sm rounded-lg px-4 py-2.5 text-xs font-medium text-white shadow-lg border ${
            toast.tone === 'warn'
              ? 'bg-amber-600 border-amber-500'
              : toast.tone === 'ok'
                ? 'bg-emerald-600 border-emerald-500'
                : 'bg-slate-800 border-slate-700'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
