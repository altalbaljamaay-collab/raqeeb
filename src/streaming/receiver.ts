import Hls from 'hls.js';
import Peer, { type MediaConnection } from 'peerjs';
import type { CameraItem } from '../types';

export interface ReceiverHandle {
  protocol: 'simulated' | 'local_device' | 'peerjs' | 'whep' | 'hls';
  stop: () => void;
}

export interface ReceiverCallbacks {
  onStatus?: (status: 'connecting' | 'connected' | 'fallback' | 'error', detail?: string) => void;
}

/** تشغيل بث HLS عبر hls.js مع دعم Safari الأصلي */
function attachHlsStream(
  video: HTMLVideoElement,
  hlsUrl: string,
  callbacks?: ReceiverCallbacks
): () => void {
  if (video.canPlayType('application/vnd.apple.mpegurl')) {
    video.src = hlsUrl;
    video.play().catch(() => {});
    callbacks?.onStatus?.('connected', 'HLS native');
    return () => {
      video.pause();
      video.removeAttribute('src');
    };
  }
  if (!Hls.isSupported()) {
    callbacks?.onStatus?.('error', 'HLS is not supported in this browser');
    return () => {};
  }
  const hls = new Hls({ lowLatencyMode: true, maxBufferLength: 10 });
  hls.loadSource(hlsUrl);
  hls.attachMedia(video);
  hls.on(Hls.Events.MANIFEST_PARSED, () => {
    video.play().catch(() => {});
    callbacks?.onStatus?.('connected', 'HLS');
  });
  hls.on(Hls.Events.ERROR, (_ev, data) => {
    if (data.fatal) {
      callbacks?.onStatus?.('error', data.details || 'HLS stream error');
    }
  });
  return () => {
    hls.destroy();
  };
}

/**
 * محرك استقبال البث الموحّد لمنصة رقيب
 * يدعم: phone_p2p (PeerJS) | phone_whip / ip_camera (WHEP → HLS fallback) | hls
 */
export async function startReceiver(
  video: HTMLVideoElement,
  cam: CameraItem,
  callbacks?: ReceiverCallbacks
): Promise<ReceiverHandle> {
  const kind = cam.cameraKind ?? 'simulated';
  const cfg = cam.streamConfig ?? {};

  // 1) استقبال مباشر من هاتف آخر عبر PeerJS
  if (kind === 'phone_p2p' && cfg.room) {
    callbacks?.onStatus?.('connecting', 'PeerJS P2P');
    // TODO: استبدل خادم PeerJS الافتراضي (0.peerjs.com) بخادم مستضاف ذاتياً في الإنتاج
    const peer = new Peer(`viewer-${cfg.room}-${Math.random().toString(36).slice(2, 6)}`);
    let activeCall: MediaConnection | null = null;

    peer.on('call', (call) => {
      activeCall = call;
      call.answer();
      call.on('stream', (remoteStream) => {
        video.srcObject = remoteStream;
        video.play().catch(() => {});
        callbacks?.onStatus?.('connected', 'PeerJS P2P');
      });
    });

    peer.on('error', (err) => {
      callbacks?.onStatus?.('error', err.message);
    });

    return {
      protocol: 'peerjs',
      stop: () => {
        activeCall?.close();
        peer.destroy();
        video.srcObject = null;
      },
    };
  }

  // 2) بث WHEP أولاً مع Fallback تلقائي إلى HLS
  if ((kind === 'phone_whip' || kind === 'ip_camera') && cfg.whepUrl) {
    callbacks?.onStatus?.('connecting', 'WHEP');
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
    });
    pc.addTransceiver('video', { direction: 'recvonly' });
    pc.addTransceiver('audio', { direction: 'recvonly' });
    pc.ontrack = (ev) => {
      if (ev.streams[0]) {
        video.srcObject = ev.streams[0];
        video.play().catch(() => {});
        callbacks?.onStatus?.('connected', 'WHEP');
      }
    };

    try {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      const res = await fetch(cfg.whepUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/sdp' },
        body: offer.sdp,
      });
      if (!res.ok) throw new Error(`WHEP HTTP ${res.status}`);
      const answerSdp = await res.text();
      await pc.setRemoteDescription({ type: 'answer', sdp: answerSdp });
      return {
        protocol: 'whep',
        stop: () => {
          pc.close();
          video.srcObject = null;
        },
      };
    } catch {
      pc.close();
      if (cfg.hlsUrl) {
        callbacks?.onStatus?.('fallback', 'WHEP → HLS');
        const stopHls = attachHlsStream(video, cfg.hlsUrl, callbacks);
        return { protocol: 'hls', stop: stopHls };
      }
      callbacks?.onStatus?.('error', 'WHEP unreachable');
    }
  }

  // 3) بث HLS مباشر
  if ((kind === 'hls' || kind === 'ip_camera' || kind === 'phone_whip') && cfg.hlsUrl) {
    const stopHls = attachHlsStream(video, cfg.hlsUrl, callbacks);
    return { protocol: 'hls', stop: stopHls };
  }

  return {
    protocol: kind === 'local_device' ? 'local_device' : 'simulated',
    stop: () => {},
  };
}
