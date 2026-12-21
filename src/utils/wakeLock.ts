/** إدارة قفل إبقاء الشاشة نشطة للهواتف العاملة ككاميرات مراقبة */
interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
}

let activeSentinel: WakeLockSentinelLike | null = null;

export function isWakeLockSupported(): boolean {
  return typeof navigator !== 'undefined' && 'wakeLock' in navigator;
}

export async function requestWakeLock(): Promise<boolean> {
  if (!isWakeLockSupported()) return false;
  try {
    const nav = navigator as unknown as {
      wakeLock: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
    };
    activeSentinel = await nav.wakeLock.request('screen');
    return true;
  } catch {
    return false;
  }
}

export async function releaseWakeLock(): Promise<void> {
  if (!activeSentinel) return;
  try {
    if (!activeSentinel.released) {
      await activeSentinel.release();
    }
  } finally {
    activeSentinel = null;
  }
}
