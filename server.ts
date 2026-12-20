import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { ZipArchive } from 'archiver';
import { createServer as createViteServer } from 'vite';
import { STARTER_FILES } from './server/starterKitContent.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

app.use(express.json({ limit: '1mb' }));

// ─── Real P2P WebRTC Signaling Relay (SSE + POST) ───
// يتيح لمتصفحين أو هاتفين الاتصال عبر WebRTC مباشرةً بدون MediaMTX
type SignalingClient = {
  id: string;
  res: express.Response;
};

const signalingRooms = new Map<string, SignalingClient[]>();

app.get('/api/signaling/:roomId', (req, res) => {
  const roomId = String(req.params.roomId).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  if (!roomId) {
    res.status(400).json({ error: 'Invalid room ID' });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const clientId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const client: SignalingClient = { id: clientId, res };
  const room = signalingRooms.get(roomId) ?? [];
  room.push(client);
  signalingRooms.set(roomId, room);

  res.write(`data: ${JSON.stringify({ type: 'joined', clientId, peers: room.length })}\n\n`);

  const keepAlive = setInterval(() => {
    res.write(': keepalive\n\n');
  }, 25000);

  req.on('close', () => {
    clearInterval(keepAlive);
    const current = signalingRooms.get(roomId) ?? [];
    const next = current.filter((c) => c.id !== clientId);
    if (next.length === 0) {
      signalingRooms.delete(roomId);
    } else {
      signalingRooms.set(roomId, next);
    }
  });
});

app.post('/api/signaling/:roomId', (req, res) => {
  const roomId = String(req.params.roomId).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  const { senderId, type, payload } = req.body ?? {};
  if (!roomId || !type) {
    res.status(400).json({ error: 'Missing roomId or type' });
    return;
  }
  const room = signalingRooms.get(roomId) ?? [];
  const data = JSON.stringify({ senderId, type, payload, ts: Date.now() });
  for (const client of room) {
    if (client.id !== senderId) {
      client.res.write(`data: ${data}\n\n`);
    }
  }
  res.json({ delivered: Math.max(0, room.length - 1) });
});

// ─── Starter Kit Inspection API ───
app.get('/api/starter-files', (_req, res) => {
  res.json({
    total: STARTER_FILES.length,
    files: STARTER_FILES.map((f) => ({
      path: f.path,
      phase: f.phase,
      language: f.language,
      description: f.description,
      sizeBytes: Buffer.byteLength(f.content, 'utf8'),
    })),
  });
});

app.get('/api/starter-file', (req, res) => {
  const target = String(req.query.path || '');
  const found = STARTER_FILES.find((f) => f.path === target);
  if (!found) {
    res.status(404).json({ error: 'File not found' });
    return;
  }
  res.json(found);
});

// ─── Real Downloadable ZIP: raqeeb-starter.zip ───
app.get('/api/download-starter', (_req, res) => {
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', 'attachment; filename="raqeeb-starter.zip"');

  const archive = new ZipArchive({ zlib: { level: 6 } });
  archive.on('error', (err: Error) => {
    console.error('ZIP archive error:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to generate starter archive' });
    }
  });

  archive.pipe(res);
  for (const file of STARTER_FILES) {
    const mode = file.path.endsWith('.sh') ? 0o755 : 0o644;
    archive.append(file.content, { name: `raqeeb/${file.path}`, mode });
  }
  archive.finalize();
});

// ─── SaaS Plan Upgrade Sandbox Endpoint ───
const PLAN_PRICES: Record<string, { monthly: number; yearly: number; nameAr: string }> = {
  free: { monthly: 0, yearly: 0, nameAr: 'مجاني' },
  family: { monthly: 4.99, yearly: 49.99, nameAr: 'عائلة' },
  pro: { monthly: 12.99, yearly: 129.99, nameAr: 'احترافي' },
  business: { monthly: 39.99, yearly: 399.99, nameAr: 'أعمال' },
};

app.post('/api/checkout-session', (req, res) => {
  const { planId, billingCycle, provider } = req.body ?? {};
  const plan = PLAN_PRICES[String(planId)];
  if (!plan) {
    res.status(400).json({ error: 'خطة الاشتراك غير معروفة' });
    return;
  }
  const amount = billingCycle === 'yearly' ? plan.yearly : plan.monthly;
  res.json({
    sessionId: `cs_demo_${Date.now()}`,
    provider: provider === 'paddle' ? 'paddle' : 'stripe',
    planId,
    planNameAr: plan.nameAr,
    billingCycle: billingCycle === 'yearly' ? 'yearly' : 'monthly',
    amountUsd: amount,
    mode: 'sandbox',
    message:
      provider === 'paddle'
        ? 'وضع المحاكاة التجريبي لبوابة Paddle (موصى بها لليمن ودول MENA).'
        : 'وضع المحاكاة التجريبي لبوابة Stripe (استخدم بطاقة الاختبار 4242 4242 4242 4242).',
  });
});

async function startServer() {
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Raqeeb server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
