import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Camera,
  Copy,
  Check,
  Monitor,
  Radio,
  ShieldCheck,
  Smartphone,
  Square,
  Zap,
} from 'lucide-react';
import { P2P_COMPARISON_ROWS } from '../data/seed';
import type { Locale, StreamMode } from '../types';

interface Props {
  locale: Locale;
  globalMode: StreamMode;
  onModeChange: (mode: StreamMode) => void;
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export function P2PStudioView({ locale, globalMode, onModeChange }: Props) {
  const [role, setRole] = useState<'sender' | 'viewer'>('sender');
  const [roomId, setRoomId] = useState('raqeeb-home-01');
  const [status, setStatus] = useState<'idle' | 'connecting' | 'connected' | 'error'>('idle');
  const [statusText, setStatusText] = useState('');
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const sseRef = useRef<EventSource | null>(null);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);
  const clientIdRef = useRef<string>('');

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?section=p2p&room=${encodeURIComponent(roomId)}`
      : '';

  useEffect(() => {
    if (!shareUrl) return;
    QRCode.toDataURL(shareUrl, {
      width: 180,
      margin: 1,
      color: { dark: '#0B0F17', light: '#FFFFFF' },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [shareUrl]);

  const cleanup = () => {
    sseRef.current?.close();
    sseRef.current = null;
    pcRef.current?.close();
    pcRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    wakeLockRef.current?.release().catch(() => {});
    wakeLockRef.current = null;
    setWakeLockActive(false);
    setLatencyMs(null);
    setStatus('idle');
    setStatusText('');
  };

  useEffect(() => cleanup, []);

  const sendSignal = async (type: string, payload: unknown) => {
    await fetch(`/api/signaling/${encodeURIComponent(roomId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ senderId: clientIdRef.current, type, payload }),
    });
  };

  const startSession = async () => {
    cleanup();
    setStatus('connecting');
    setStatusText(
      locale === 'ar'
        ? 'جاري الاتصال بقناة الإشارة المباشرة (SSE Signaling)...'
        : 'Connecting to signaling relay...'
    );

    try {
      const pc = new RTCPeerConnection(RTC_CONFIG);
      pcRef.current = pc;

      pc.onicecandidate = (ev) => {
        if (ev.candidate) {
          sendSignal('ice', ev.candidate).catch(() => {});
        }
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') {
          setStatus('connected');
          setStatusText(
            locale === 'ar'
              ? 'اتصال WebRTC P2P مباشر نشط بدون خادم MediaMTX.'
              : 'Direct WebRTC P2P link active (no MediaMTX).'
          );
          pc.getStats()
            .then((stats) => {
              stats.forEach((report) => {
                if (report.type === 'candidate-pair' && report.currentRoundTripTime) {
                  setLatencyMs(Math.round(report.currentRoundTripTime * 1000));
                }
              });
            })
            .catch(() => {});
        }
      };

      const sse = new EventSource(`/api/signaling/${encodeURIComponent(roomId)}`);
      sseRef.current = sse;

      if (role === 'sender') {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        });
        streamRef.current = stream;
        if (localVideoRef.current) localVideoRef.current.srcObject = stream;
        stream.getTracks().forEach((track) => pc.addTrack(track, stream));

        // Request Wake Lock to prevent old phone screen from sleeping
        const nav = navigator as unknown as {
          wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
        };
        if (nav.wakeLock) {
          try {
            wakeLockRef.current = await nav.wakeLock.request('screen');
            setWakeLockActive(true);
          } catch {
            // Wake lock may be denied in some frames
          }
        }
      } else {
        pc.ontrack = (ev) => {
          if (remoteVideoRef.current && ev.streams[0]) {
            remoteVideoRef.current.srcObject = ev.streams[0];
          }
        };
      }

      sse.onmessage = async (event) => {
        const msg = JSON.parse(event.data);
        if (msg.type === 'joined') {
          clientIdRef.current = msg.clientId;
          setStatusText(
            role === 'sender'
              ? locale === 'ar'
                ? 'الكاميرا جاهزة للبث — افتح وضع "عارض" في تبويب أو هاتف آخر بنفس رمز الغرفة.'
                : 'Camera ready — open Viewer in another tab or phone with the same room code.'
              : locale === 'ar'
                ? 'في انتظار اتصال هاتف الكاميرا...'
                : 'Waiting for camera phone offer...'
          );
          if (role === 'sender') {
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            await sendSignal('offer', offer);
          } else {
            await sendSignal('viewer-ready', {});
          }
        } else if (msg.type === 'viewer-ready' && role === 'sender') {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          await sendSignal('offer', offer);
        } else if (msg.type === 'offer' && role === 'viewer') {
          await pc.setRemoteDescription(new RTCSessionDescription(msg.payload));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          await sendSignal('answer', answer);
        } else if (msg.type === 'answer' && role === 'sender') {
          await pc.setRemoteDescription(new RTCSessionDescription(msg.payload));
        } else if (msg.type === 'ice' && msg.payload) {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(msg.payload));
          } catch {
            // Ignore late ICE candidates
          }
        }
      };
    } catch (err) {
      setStatus('error');
      setStatusText(
        locale === 'ar'
          ? `تعذّر بدء جلسة P2P: ${err instanceof Error ? err.message : 'تحقق من إذن الكاميرا'}`
          : `Failed to start P2P session: ${err instanceof Error ? err.message : 'Check camera permissions'}`
      );
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="space-y-8">
      {/* Header + Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs font-medium text-sky-600 dark:text-sky-400">
            {locale === 'ar' ? 'المرحلة B · اتصال مباشر بدون MediaMTX' : 'Phase B · Direct Zero-Server Streaming'}
          </p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">
            {locale === 'ar' ? 'استوديو البث المباشر (P2P WebRTC)' : 'WebRTC P2P Live Studio'}
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {locale === 'ar'
              ? 'اربط هاتف الكاميرا بهاتف المراقبة مباشرةً عبر WebRTC — بدون خادم وسائط إضافي.'
              : 'Pair a spare camera phone directly with your viewer via WebRTC — zero media server needed.'}
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 self-start">
          <button
            type="button"
            onClick={() => onModeChange('p2p')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              globalMode === 'p2p'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>P2P</span>
          </button>
          <button
            type="button"
            onClick={() => onModeChange('mediamtx')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              globalMode === 'mediamtx'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>MediaMTX</span>
          </button>
        </div>
      </div>

      {/* Workbench Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => {
                  cleanup();
                  setRole('sender');
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                  role === 'sender'
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>{locale === 'ar' ? 'هاتف الكاميرا (مرسل)' : 'Camera Phone (Sender)'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  cleanup();
                  setRole('viewer');
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                  role === 'viewer'
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>{locale === 'ar' ? 'هاتف المراقبة (عارض)' : 'Monitor Phone (Viewer)'}</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="p2p-room-input" className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                {locale === 'ar' ? 'رمز الغرفة:' : 'Room ID:'}
              </label>
              <input
                id="p2p-room-input"
                type="text"
                value={roomId}
                onChange={(e) => setRoomId(e.target.value.replace(/[^a-zA-Z0-9_-]/g, ''))}
                dir="ltr"
                className="w-40 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
              />
            </div>
          </div>

          <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-slate-950 border border-slate-800">
            {role === 'sender' ? (
              <video ref={localVideoRef} autoPlay playsInline muted className="h-full w-full object-cover" />
            ) : (
              <video ref={remoteVideoRef} autoPlay playsInline className="h-full w-full object-cover" />
            )}

            {status === 'idle' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400 p-6 text-center">
                <Camera className="w-10 h-10 mb-3 opacity-50" />
                <p className="text-sm font-medium text-slate-200">
                  {role === 'sender'
                    ? locale === 'ar'
                      ? 'جاهز لتحويل هذا الجهاز إلى كاميرا P2P'
                      : 'Ready to stream from this device camera'
                    : locale === 'ar'
                      ? 'جاهز لاستقبال البث المباشر عبر WebRTC'
                      : 'Ready to receive direct WebRTC video'}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  {locale === 'ar'
                    ? 'يستخدم خادم STUN المجاني من Google لإيجاد المسار المباشر.'
                    : 'Uses Google public STUN server for direct peer discovery.'}
                </p>
              </div>
            )}

            {latencyMs !== null && (
              <div className="absolute top-3 left-3 rounded bg-black/70 px-2 py-1 font-mono text-[11px] text-emerald-400 tabular-nums">
                RTT {latencyMs}ms
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {status === 'idle' || status === 'error' ? (
                <button
                  type="button"
                  onClick={startSession}
                  className="inline-flex items-center gap-2 rounded-lg bg-sky-600 hover:bg-sky-500 px-4 py-2 text-sm font-medium text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Zap className="w-4 h-4" />
                  <span>
                    {role === 'sender'
                      ? locale === 'ar' ? 'بدء البث المباشر' : 'Start Camera Stream'
                      : locale === 'ar' ? 'بدء الاستقبال' : 'Connect as Viewer'}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={cleanup}
                  className="inline-flex items-center gap-2 rounded-lg bg-red-600 hover:bg-red-500 px-4 py-2 text-sm font-medium text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>{locale === 'ar' ? 'إيقاف الجلسة' : 'Stop Session'}</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
              {wakeLockActive && (
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {locale === 'ar' ? 'قفل إبقاء الشاشة مفعّل' : 'Wake Lock active'}
                </span>
              )}
              {statusText && <span>{statusText}</span>}
            </div>
          </div>
        </div>

        {/* QR Pairing Panel */}
        <aside className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 flex flex-col justify-between gap-5">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {locale === 'ar' ? 'إقران سريع عبر QR' : 'Quick QR Phone Pairing'}
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {locale === 'ar'
                ? 'امسح الرمز بهاتف العائلة القديم لفتح نفس الغرفة مباشرةً.'
                : 'Scan with a spare phone to join the same signaling room instantly.'}
            </p>

            <div className="mt-4 flex justify-center rounded-lg bg-white p-4 border border-slate-200">
              {qrDataUrl ? (
                <img src={qrDataUrl} alt="QR Pairing Code" className="h-40 w-40" />
              ) : (
                <div className="h-40 w-40 flex items-center justify-center text-xs text-slate-400">
                  QR...
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={copyLink}
              className="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? (locale === 'ar' ? 'تم نسخ الرابط' : 'Copied') : (locale === 'ar' ? 'نسخ رابط الغرفة' : 'Copy Room Link')}</span>
            </button>
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-4 text-xs text-slate-500 dark:text-slate-400 space-y-1.5 leading-relaxed">
            <p className="font-medium text-slate-700 dark:text-slate-200">
              {locale === 'ar' ? 'ملاحظات تقنية هامة:' : 'Key Technical Constraints:'}
            </p>
            <p>
              {locale === 'ar'
                ? '• يتطلب getUserMedia اتصال HTTPS (استخدم Cloudflare Tunnel المجاني).'
                : '• getUserMedia requires HTTPS (use free Cloudflare Tunnel).'}
            </p>
            <p>
              {locale === 'ar'
                ? '• في الشبكات المنزلية الصعبة (NAT) أضف خادم TURN في p2p-mode/config.js.'
                : '• Add a TURN server in p2p-mode/config.js for strict NAT networks.'}
            </p>
          </div>
        </aside>
      </div>

      {/* Exact P2P vs MediaMTX Comparison Matrix */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {locale === 'ar' ? 'مقارنة الوضعين: P2P المباشر مقابل MediaMTX' : 'Comparison: P2P Direct vs MediaMTX'}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="py-3 px-5 text-start font-medium">{locale === 'ar' ? 'المعيار' : 'Criteria'}</th>
                <th className="py-3 px-5 text-start font-medium">{locale === 'ar' ? 'P2P (بدون خادم)' : 'P2P (No Server)'}</th>
                <th className="py-3 px-5 text-start font-medium">MediaMTX</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {P2P_COMPARISON_ROWS.map((row) => (
                <tr key={row.metricEn} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-5 font-medium text-slate-800 dark:text-slate-200">
                    {locale === 'ar' ? row.metricAr : row.metricEn}
                  </td>
                  <td className="py-3 px-5 font-mono text-xs text-sky-600 dark:text-sky-400 tabular-nums">
                    {row.p2p}
                  </td>
                  <td className="py-3 px-5 font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums">
                    {locale === 'ar' ? row.mediamtxAr : row.mediamtxEn}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
