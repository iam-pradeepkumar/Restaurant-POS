import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import { checkSupabaseHealth, isSupabaseConfigured, getSupabase } from './server/supabase.ts';
import { apiRouter } from './server/api.ts';
import { requireAuth, requireRole } from './server/auth.ts';
import { addSSEClient, removeSSEClient } from './server/events.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Parse port
let resolvedPort = process.env.PORT ? Number(process.env.PORT) : 3000;
const portIdx = process.argv.indexOf('--port');
if (portIdx !== -1 && process.argv[portIdx + 1]) {
  const p = Number(process.argv[portIdx + 1]);
  if (!isNaN(p) && p > 0) resolvedPort = p;
}
const PORT = resolvedPort || 3000;
const isProduction = process.env.NODE_ENV === 'production' || process.env.RENDER === 'true';

// 1. Security & Performance Middlewares
app.use(
  helmet({
    contentSecurityPolicy: false, // Vite SPA handles asset policies
    crossOriginEmbedderPolicy: false,
  })
);
app.use(compression());
app.use(express.json({ limit: '2mb' }));

// 2. Strict CORS & Preflight handling (Must answer OPTIONS with 204 immediately)
app.use((req: Request, res: Response, next: NextFunction) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

// 3. Login rate limiter (15 requests per minute)
const loginLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { error: 'Too many login attempts. Please try again in 1 minute.', code: 'RATE_LIMITED' },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/auth/login', loginLimiter);

// 4. Health Check endpoint (checks Supabase connectivity)
app.get(['/healthz', '/api/health'], async (_req: Request, res: Response) => {
  const health = await checkSupabaseHealth();
  if (!health.ok) {
    return res.status(503).json({
      status: 'error',
      supabase: 'disconnected',
      error: health.error,
      uptime: process.uptime(),
    });
  }
  return res.status(200).json({
    status: 'ok',
    supabase: 'connected',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

// 5. Single Authenticated SSE EventStream Endpoint
app.get('/api/events', requireAuth, (req: Request, res: Response) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform, no-store',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
    'Access-Control-Allow-Origin': '*',
  });

  const clientId = `client-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
  res.write(`: connected clientId=${clientId}\n\n`);

  addSSEClient(clientId, res, req.user?.id);

  req.on('close', () => {
    removeSSEClient(clientId);
  });
});

// 6. Mount Granular API Router
app.use('/api', apiRouter);

// 7. Secure Admin Reset Endpoint (Locked behind admin role + typed confirmation + env flag)
app.post(
  '/api/admin/reset-demo',
  requireAuth,
  requireRole(['admin']),
  async (req: Request, res: Response) => {
    const allowReset = process.env.ALLOW_DEMO_RESET === 'true';
    if (!allowReset) {
      return res.status(403).json({
        error: 'Demo reset is disabled in production (ALLOW_DEMO_RESET is false)',
        code: 'RESET_DISABLED',
      });
    }

    const { confirmation } = req.body;
    if (confirmation !== 'CONFIRM_RESET') {
      return res.status(400).json({
        error: 'Explicit confirmation required. Send { "confirmation": "CONFIRM_RESET" }',
        code: 'CONFIRMATION_REQUIRED',
      });
    }

    try {
      const client = getSupabase();
      // Reset only orders, bills, payments (soft-delete)
      const now = new Date().toISOString();
      await client.from('orders').update({ deleted_at: now, updated_at: now }).is('deleted_at', null);
      await client.from('bills').update({ deleted_at: now, updated_at: now }).is('deleted_at', null);
      await client.from('payments').update({ deleted_at: now, updated_at: now }).is('deleted_at', null);
      await client.from('tables').update({ data: { status: 'Empty', currentGuests: 0, parties: [] }, updated_at: now });

      return res.json({ success: true, message: 'Orders, bills, and payments cleared safely.' });
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  }
);

// 8. Central Error Handler
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[Server Error]', err);
  const status = err.status || 500;
  res.status(status).json({
    error: err.message || 'Internal server error',
    code: err.code || 'INTERNAL_ERROR',
  });
});

// 9. Startup & Frontend Serving
async function startServer() {
  console.log('[Server] Initializing Vaa Nanba POS Server...');

  if (!isSupabaseConfigured()) {
    console.warn('[Server] WARNING: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not set.');
    console.warn('[Server] All database requests will return HTTP 503 until environment variables are configured.');
  } else {
    const health = await checkSupabaseHealth();
    if (health.ok) {
      console.log('[Server] Successfully connected to Supabase PostgreSQL (REST service role)');
    } else {
      console.warn('[Server] WARNING: Supabase health check failed:', health.error);
    }
  }

  const distPath = path.resolve(__dirname, 'dist');
  const hasDist = fs.existsSync(path.join(distPath, 'index.html'));

  if (isProduction || hasDist) {
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const server = app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`[Vaa Nanba POS Server] Running on http://0.0.0.0:${PORT}`);
  });

  // Graceful shutdown
  const shutdown = (signal: string) => {
    console.log(`[Server] Received ${signal}. Shutting down gracefully...`);
    server.close(() => {
      console.log('[Server] HTTP server closed.');
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer();
