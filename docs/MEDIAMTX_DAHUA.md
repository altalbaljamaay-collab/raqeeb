# دليل تشغيل MediaMTX مع كاميرات Dahua و Hikvision

يتيح هذا الدليل ربط كاميرات المراقبة السلكية/IP (**Dahua / Hikvision / ONVIF**) بمنصة **رقيب** عبر **MediaMTX** وتحويل بث RTSP إلى **WHEP (WebRTC)** مع Fallback إلى **HLS**.

## 1. تشغيل MediaMTX محلياً عبر Docker

أنشئ ملف `docker-compose.yml` وشغّل `docker compose up -d`:

```yaml
services:
  mediamtx:
    image: bluenviron/mediamtx:latest
    container_name: raqeeb-mediamtx
    restart: unless-stopped
    ports:
      - "8554:8554"       # RTSP
      - "8888:8888"       # HLS Fallback
      - "8889:8889"       # WebRTC WHEP / WHIP
      - "8189:8189/udp"   # WebRTC ICE UDP
      - "127.0.0.1:9997:9997" # Control API (محلي فقط للأمان)
    volumes:
      - ./mediamtx.yml:/mediamtx.yml:ro
```

## 2. إعداد `mediamtx.yml`

```yaml
api: yes
apiAddress: :9997

rtsp: yes
hls: yes
hlsAddress: :8888

webrtc: yes
webrtcAddress: :8889
webrtcICEUDPMuxAddress: :8189

paths:
  # مثال Dahua (استبدل بيانات الدخول والعنوان محلياً فقط)
  dahua_front:
    source: rtsp://USER:PASS@192.168.1.50:554/cam/realmonitor?channel=1&subtype=1
    sourceOnDemand: yes

  # مثال Hikvision
  hik_gate:
    source: rtsp://USER:PASS@192.168.1.51:554/Streaming/Channels/102
    sourceOnDemand: yes
```

## 3. صيغ روابط RTSP الشائعة

| الشركة | البث الرئيسي (Main) | البث الفرعي (Sub — موصى به للمتصفح) |
|---|---|---|
| **Dahua** | `rtsp://user:pass@IP:554/cam/realmonitor?channel=1&subtype=0` | `rtsp://user:pass@IP:554/cam/realmonitor?channel=1&subtype=1` |
| **Hikvision** | `rtsp://user:pass@IP:554/Streaming/Channels/101` | `rtsp://user:pass@IP:554/Streaming/Channels/102` |

## 4. نشر Edge Functions وضبط Secrets في Supabase

```bash
supabase secrets set --project-ref erbshpfehdtilkqwrmvr \
  RTSP_ENC_KEY="$(openssl rand -hex 32)" \
  MEDIAMTX_API_URL="http://host.docker.internal:9997"

supabase functions deploy register-ip-camera --project-ref erbshpfehdtilkqwrmvr
supabase functions deploy probe-rtsp --project-ref erbshpfehdtilkqwrmvr
```

> **تنبيه أمني:** أبقِ منفذ MediaMTX API (`9997`) محلياً (`127.0.0.1:9997`) أو خلف Cloudflare Access. لا تسجّل روابط RTSP الخام أو كلمات المرور في المتصفح أو ملفات Logs.
