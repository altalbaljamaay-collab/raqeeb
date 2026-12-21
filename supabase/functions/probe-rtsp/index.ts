// Edge Function: فحص جاهزية اتصال كاميرا IP عبر TCP و RTSP OPTIONS
// لا تُسجَّل بيانات الاعتماد أو روابط RTSP الخام في السجلات
Deno.serve(async (req) => {
  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
    }

    const { host, port = 554, path = '/' } = await req.json();
    if (!host || typeof host !== 'string') {
      return new Response(JSON.stringify({ error: 'Missing host' }), { status: 400 });
    }

    const safePort = Number(port) > 0 && Number(port) < 65536 ? Number(port) : 554;
    const start = Date.now();
    const conn = await Deno.connect({ hostname: host.trim(), port: safePort });
    try {
      const reqStr = `OPTIONS rtsp://${host.trim()}:${safePort}${path} RTSP/1.0\r\nCSeq: 1\r\nUser-Agent: RaqeebProbe/1.0\r\n\r\n`;
      await conn.write(new TextEncoder().encode(reqStr));
      const buf = new Uint8Array(256);
      const n = await conn.read(buf);
      const firstLine = n ? new TextDecoder().decode(buf.subarray(0, n)).split('\r\n')[0] : 'NO_RESPONSE';
      return new Response(
        JSON.stringify({
          reachable: Boolean(n && firstLine.includes('RTSP/1.0')),
          statusLine: firstLine,
          latencyMs: Date.now() - start,
        }),
        { headers: { 'Content-Type': 'application/json' } }
      );
    } finally {
      conn.close();
    }
  } catch (err) {
    return new Response(
      JSON.stringify({ reachable: false, error: err instanceof Error ? err.message : String(err) }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }
});
