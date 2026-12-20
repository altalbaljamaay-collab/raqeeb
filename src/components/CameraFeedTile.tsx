import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Maximize2,
  Moon,
  Radio,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  Activity,
  X,
} from 'lucide-react';
import type { CameraItem, Locale, StreamMode } from '../types';

interface Props {
  camera: CameraItem;
  locale: Locale;
  globalMode: StreamMode;
  onTriggerMotion: (camera: CameraItem) => void;
  onSnapshotSaved: (camera: CameraItem) => void;
}

function formatLiveClock(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function CameraFeedTile({
  camera,
  locale,
  globalMode,
  onTriggerMotion,
  onSnapshotSaved,
}: Props) {
  const [now, setNow] = useState(() => new Date());
  const [nightFilter, setNightFilter] = useState(camera.nightVision);
  const [muted, setMuted] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [usingWebcam, setUsingWebcam] = useState(false);
  const [webcamError, setWebcamError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const toggleWebcam = async () => {
    setWebcamError(null);
    if (usingWebcam) {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setUsingWebcam(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      setUsingWebcam(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      });
    } catch {
      setWebcamError(
        locale === 'ar'
          ? 'تعذّر الوصول لكاميرا الجهاز. تأكد من منح الإذن.'
          : 'Could not access device camera. Check permissions.'
      );
    }
  };

  const captureSnapshot = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const finalize = () => {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(0, 668, 1280, 52);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '600 22px monospace';
      ctx.fillText(
        `${camera.id.toUpperCase()}  |  ${formatLiveClock(new Date())}  |  ${globalMode.toUpperCase()}`,
        24,
        702
      );
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = `raqeeb-${camera.id}-${Date.now()}.png`;
      a.click();
      onSnapshotSaved(camera);
    };

    if (usingWebcam && videoRef.current) {
      ctx.drawImage(videoRef.current, 0, 0, 1280, 720);
      finalize();
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      ctx.drawImage(img, 0, 0, 1280, 720);
      finalize();
    };
    img.onerror = () => {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 1280, 720);
      finalize();
    };
    img.src = camera.imageUrl;
  };

  const activeLatency = globalMode === 'p2p' ? camera.latencyMsP2P : camera.latencyMsMediaMTX;
  const displayName = locale === 'ar' ? camera.nameAr : camera.nameEn;
  const displayLocation = locale === 'ar' ? camera.locationAr : camera.locationEn;

  const renderFeedViewport = (isModal: boolean) => (
    <div
      className={`relative overflow-hidden bg-slate-950 ${
        isModal ? 'aspect-video w-full rounded-lg' : 'aspect-video w-full'
      }`}
    >
      {usingWebcam ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={muted}
          className={`h-full w-full object-cover ${
            nightFilter ? 'grayscale contrast-125 brightness-95' : ''
          }`}
        />
      ) : imgFailed ? (
        <div className="h-full w-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 to-slate-950 text-slate-400">
          <Camera className="w-8 h-8 mb-2 opacity-60" />
          <span className="text-sm font-medium">{displayName}</span>
        </div>
      ) : (
        <img
          src={camera.imageUrl}
          alt={displayName}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`h-full w-full object-cover raqeeb-live-pan transition-[filter] duration-300 ${
            nightFilter ? 'grayscale contrast-125 brightness-95' : ''
          }`}
        />
      )}

      {/* Subtle corner reticle frame */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-black/45" />

      {/* Top Overlay: Live indicator + Real Clock */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-2 px-3 py-2.5 text-[11px] font-mono text-slate-100"
        dir="ltr"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex h-2 w-2 shrink-0 rounded-full bg-red-500 raqeeb-rec-blink" />
          <span className="font-medium tracking-wide whitespace-nowrap">
            {usingWebcam ? 'CAM LIVE' : 'LIVE'}
          </span>
          <span className="text-slate-300/80">·</span>
          <span className="text-slate-200 truncate">{globalMode === 'p2p' ? 'WebRTC P2P' : 'MediaMTX'}</span>
        </div>
        <span className="tabular-nums text-slate-100/95 whitespace-nowrap">
          {formatLiveClock(now)}
        </span>
      </div>

      {/* Bottom Scrim Overlay: Title + Unboxed Metadata */}
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 px-3 py-2.5 text-white">
        <div className="min-w-0">
          <p className="text-sm font-semibold leading-tight truncate">{displayName}</p>
          <p className="mt-0.5 text-[11px] text-slate-200/85 truncate">
            {displayLocation} · {camera.resolution} ·{' '}
            <span className="font-mono tabular-nums">{activeLatency}ms</span>
          </p>
        </div>
        <span className="font-mono text-[11px] text-slate-200/90 tabular-nums shrink-0" dir="ltr">
          {camera.batteryPct}% BAT
        </span>
      </div>
    </div>
  );

  return (
    <>
      <article className="flex flex-col overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] transition-colors">
        {renderFeedViewport(false)}

        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 border-t border-slate-200/80 dark:border-slate-800/80">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 min-w-0">
            <Radio className="w-3.5 h-3.5 text-sky-500 shrink-0" />
            <span className="truncate">{camera.device}</span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={toggleWebcam}
              title={locale === 'ar' ? 'تشغيل كاميرا هذا الجهاز' : 'Use device webcam'}
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                usingWebcam
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {usingWebcam ? <VideoOff className="w-3.5 h-3.5" /> : <Video className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              title={locale === 'ar' ? 'الصوت' : 'Audio'}
              className="p-1.5 rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => setNightFilter((n) => !n)}
              title={locale === 'ar' ? 'فلتر الرؤية الليلية' : 'Night vision filter'}
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                nightFilter
                  ? 'bg-slate-800 text-sky-400'
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={captureSnapshot}
              title={locale === 'ar' ? 'التقاط صورة PNG' : 'Capture PNG snapshot'}
              className="p-1.5 rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onTriggerMotion(camera)}
              title={locale === 'ar' ? 'اختبار تنبيه حركة' : 'Simulate motion event'}
              className="p-1.5 rounded-md text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/50 transition-colors cursor-pointer"
            >
              <Activity className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setExpanded(true)}
              title={locale === 'ar' ? 'تكبير الكاميرا' : 'Expand view'}
              className="p-1.5 rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {webcamError && (
          <p className="px-3 pb-2.5 text-[11px] text-amber-600 dark:text-amber-400">
            {webcamError}
          </p>
        )}
      </article>

      {expanded && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-4xl rounded-xl border border-slate-700 bg-[#0B0F17] p-4 shadow-2xl">
            <div className="flex items-center justify-between gap-4 pb-3">
              <div>
                <h3 className="text-base font-semibold text-white">{displayName}</h3>
                <p className="text-xs text-slate-400">
                  {displayLocation} · {camera.device} · {camera.fps} FPS
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                className="p-2 rounded-lg text-slate-300 hover:bg-slate-800 cursor-pointer"
                aria-label={locale === 'ar' ? 'إغلاق' : 'Close'}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderFeedViewport(true)}
          </div>
        </div>
      )}
    </>
  );
}
