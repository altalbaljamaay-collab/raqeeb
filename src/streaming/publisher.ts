import Peer from 'peerjs';

export interface PublisherHandle {
  peerId?: string;
  stop: () => void;
}

/**
 * محرك إرسال البث الموحّد:
 * - p2p: PeerJS بمعرّف cam-{room}-{rand} مع إعادة محاولة كل 5 ثوانٍ
 * - whip: RTCPeerConnection + POST SDP Offer إلى {whipUrl}/whip
 */
export async function startPeerPublisher(
  stream: MediaStream,
  room: string,
  targetViewerId?: string,
  onStatus?: (msg: string) => void
): Promise<PublisherHandle> {
  const safeRoom = room.replace(/[^a-zA-Z0-9_-]/g, '') || 'home';
  const peerId = `cam-${safeRoom}-${Math.random().toString(36).slice(2, 6)}`;
  // TODO: استضافة peerjs-server خاص للإنتاج بدلاً من الخادم الافتراضي 0.peerjs.com
  const peer = new Peer(peerId);
  let stopped = false;
  let retryTimer: number | null = null;

  const tryCall = () => {
    if (stopped || !targetViewerId) return;
    try {
      peer.call(targetViewerId, stream);
      onStatus?.(`جاري الاتصال عبر PeerJS (${peerId})`);
    } catch {
      // إعادة المحاولة بعد 5 ثوانٍ
    }
  };

  peer.on('open', () => {
    onStatus?.(`جاهز للبث — معرّف: ${peerId}`);
    if (targetViewerId) {
      tryCall();
      retryTimer = window.setInterval(tryCall, 5000);
    }
  });

  peer.on('error', (err) => {
    onStatus?.(`خطأ PeerJS: ${err.message}`);
  });

  return {
    peerId,
    stop: () => {
      stopped = true;
      if (retryTimer !== null) window.clearInterval(retryTimer);
      peer.destroy();
    },
  };
}

export async function startWhipPublisher(
  stream: MediaStream,
  whipBaseUrl: string,
  onStatus?: (msg: string) => void
): Promise<PublisherHandle> {
  const endpoint = whipBaseUrl.endsWith('/whip')
    ? whipBaseUrl
    : `${whipBaseUrl.replace(/\/$/, '')}/whip`;

  const pc = new RTCPeerConnection({
    iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
  });
  stream.getTracks().forEach((track) => pc.addTrack(track, stream));

  const offer = await pc.createOffer();
  await pc.setLocalDescription(offer);

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/sdp' },
    body: offer.sdp,
  });

  if (!res.ok) {
    pc.close();
    throw new Error(`فشل نشر WHIP (HTTP ${res.status})`);
  }

  const answerSdp = await res.text();
  await pc.setRemoteDescription({ type: 'answer', sdp: answerSdp });
  onStatus?.('بث WHIP نشط على MediaMTX');

  return {
    stop: () => {
      pc.close();
    },
  };
}
