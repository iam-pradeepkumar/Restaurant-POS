import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import {
  checkSupabaseHealth,
  isSupabaseConfigured,
  bootstrapAdminIfNeeded,
} from './server/supabase.ts';
import { runFullSeed } from './server/seed.ts';
import { apiRouter } from './server/api.ts';
import { requireAuth } from './server/auth.ts';
import { addSSEClient, removeSSEClient } from './server/events.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// 1. CRITICAL: Trust reverse proxy (1 hop for Render, Cloud Run, NGINX)
// Using 1 instead of boolean true prevents ERR_ERL_PERMISSIVE_TRUST_PROXY
app.set('trust proxy', 1);

// 2. Parse port
let resolvedPort = process.env.PORT ? Number(process.env.PORT) : 3000;
const portIdx = process.argv.indexOf('--port');
if (portIdx !== -1 && process.argv[portIdx + 1]) {
  const p = Number(process.argv[portIdx + 1]);
  if (!isNaN(p) && p > 0) resolvedPort = p;
}
const PORT = resolvedPort || 3000;
const isProduction = process.env.NODE_ENV === 'production' || process.env.RENDER === 'true';

// 3. Security headers via Helmet
app.use(
  helmet({
    contentSecurityPolicy: false, // Vite SPA handles asset policies
    crossOriginEmbedderPolicy: false,
  })
);

// 4. Strict CORS & Preflight handling with ALLOWED_ORIGINS support
const rawAllowedOrigins = process.env.ALLOWED_ORIGINS || '';
const parsedOrigins = rawAllowedOrigins
  ? rawAllowedOrigins.split(',').map((o) => o.trim()).filter(Boolean)
  : ['https://vaa-nanba-pos.axolv.in'];

app.use((req: Request, res: Response, next: NextFunction) => {
  const origin = req.headers.origin;
  if (!origin || parsedOrigins.includes('*') || parsedOrigins.includes(origin) || !isProduction) {
    res.setHeader('Access-Control-Allow-Origin', origin || '*');
  } else {
    res.setHeader('Access-Control-Allow-Origin', parsedOrigins[0] || '*');
  }

  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Credentials', 'true');

  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

// 5. Exclude SSE from Compression middleware (compression buffers SSE and breaks real-time)
app.use(
  compression({
    filter: (req, res) => {
      if (req.path === '/api/events' || req.headers.accept === 'text/event-stream') {
        return false;
      }
      return compression.filter(req, res);
    },
  })
);

// 6. JSON body parser with 1 MB limit (rejects oversized bodies)
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// 7. Base64 payload guard: reject any base64 data: URL inside JSON
app.use('/api', (req: Request, res: Response, next: NextFunction) => {
  if (req.is('application/json') && req.body) {
    const hasBase64 = JSON.stringify(req.body).includes('data:image/');
    if (hasBase64) {
      return res.status(400).json({
        error: 'Base64 image data is not permitted in JSON. Please upload via /api/uploads and submit the public URL.',
        code: 'BASE64_NOT_ALLOWED',
      });
    }
  }
  next();
});

// 8. Cache-Control: no-store for all /api endpoints to prevent stale data
app.use('/api', (_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});

// 9. Login rate limiter (30 requests per minute keyed on real client IP behind proxy)
const loginLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  message: { error: 'Too many login attempts. Please try again in 1 minute.', code: 'RATE_LIMITED' },
  standardHeaders: true,
  legacyHeaders: false,
  validate: {
    trustProxy: false,
    xForwardedForHeader: false,
  },
});
app.use('/api/auth/login', loginLimiter);

// 10. Health Check endpoint (checks Supabase connectivity)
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

// 11. Single Authenticated SSE EventStream Endpoint
app.get('/api/events', requireAuth, (req: Request, res: Response) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
    'Access-Control-Allow-Origin': '*',
  });

  if (typeof (res as any).flushHeaders === 'function') {
    (res as any).flushHeaders();
  }

  const clientId = `client-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
  res.write(`: connected clientId=${clientId}\n\n`);

  addSSEClient(clientId, res, req.user?.id);

  req.on('close', () => {
    removeSSEClient(clientId);
  });
});

// 12. Mount Granular API Router
app.use('/api', apiRouter);

// 13. Central Error Handler (friendly 413, 4xx, 5xx payloads)
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  if (err.type === 'entity.too.large' || err.status === 413) {
    return res.status(413).json({
      error: 'Payload too large. Maximum JSON body size is 1 MB. Upload images via the image uploader.',
      code: 'PAYLOAD_TOO_LARGE',
    });
  }
  console.error('[Server Error]', err);
  const status = err.status || 500;
  res.status(status).json({
    error: err.message || 'Internal server error',
    code: err.code || 'INTERNAL_ERROR',
  });
});

// 14. Startup & Frontend Serving
async function startServer() {
  console.log('[Server] Initializing Vaa Nanba POS Server...');

  if (!isSupabaseConfigured()) {
    console.warn('[Server] WARNING: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not set.');
    console.warn('[Server] All database requests will return HTTP 503 until environment variables are configured.');
  } else {
    const health = await checkSupabaseHealth();
    if (health.ok) {
      console.log('[Server] Successfully connected to Supabase PostgreSQL (REST service role)');
      // Race-safe bootstrap admin if table is empty
      await bootstrapAdminIfNeeded();
      // Idempotent initial seed for starter tables, menu, stock
      await runFullSeed();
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
