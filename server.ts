import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import compression from 'compression';
import multer from 'multer';
import { createClient } from '@supabase/supabase-js';
import {
  INITIAL_TABLES,
  INITIAL_STAFF,
  INITIAL_SETTINGS,
  STARTER_MENU_ITEMS,
  STARTER_STOCK_ITEMS,
} from './src/data/initialData';

const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  '';

const supabase =
  supabaseUrl && supabaseKey
    ? createClient(supabaseUrl, supabaseKey, {
        auth: { persistSession: false },
      })
    : null;

if (supabase) {
  console.log('[Server] Initialized Supabase REST client using API keys');
} else {
  console.log('[Server] Supabase credentials not provided. Using persistent local JSON database.');
}

const SUPABASE_TABLES = [
  'orders',
  'bills',
  'tables',
  'payments',
  'stock',
  'menu',
  'staff',
  'settings',
  'expenses',
  'cancellations',
  'consumptions',
  'restock_records',
  'activities',
];

async function loadStateFromSupabase(): Promise<any | null> {
  if (!supabase) return null;
  try {
    const state: any = {
      version: 1,
      timestamp: new Date().toISOString(),
      orders: [],
      bills: [],
      tables: [],
      payments: [],
      stock: [],
      menu: [],
      staff: [],
      settings: null,
      expenses: [],
      cancellations: [],
      consumptions: [],
      restockRecords: [],
      activities: [],
    };

    for (const t of SUPABASE_TABLES) {
      const queryTable = t === 'restockRecords' ? 'restock_records' : t;
      const { data, error } = await supabase.from(queryTable).select('id, data');
      if (error) {
        console.warn(`[Server] Supabase load error for ${queryTable}:`, error.message);
        continue;
      }
      if (data) {
        if (t === 'settings') {
          state.settings = data[0]?.data || null;
        } else {
          state[t] = data.map((row: any) => row.data);
        }
      }
    }
    console.log('[Server] Successfully loaded state from Supabase');
    return state;
  } catch (err: any) {
    console.warn('[Server] Supabase load warning:', err.message);
    return null;
  }
}

async function persistStateToSupabase(state: any): Promise<void> {
  if (!supabase) return;
  try {
    for (const t of SUPABASE_TABLES) {
      const queryTable = t === 'restockRecords' ? 'restock_records' : t;
      if (t === 'settings') {
        if (state.settings) {
          await supabase.from(queryTable).upsert({
            id: 'main',
            data: state.settings,
            updated_at: new Date().toISOString(),
          });
        }
      } else {
        const items = Array.isArray(state[t]) ? state[t] : [];
        const currentIds = new Set(items.map((item: any) => String(item.id)).filter(Boolean));

        for (const item of items) {
          if (item && item.id) {
            await supabase.from(queryTable).upsert({
              id: String(item.id),
              data: item,
              updated_at: new Date().toISOString(),
            });
          }
        }

        const { data: existingRows } = await supabase.from(queryTable).select('id');
        if (existingRows) {
          const idsToDelete = existingRows
            .map((r: any) => r.id)
            .filter((id: string) => !currentIds.has(id));
          if (idsToDelete.length > 0) {
            await supabase.from(queryTable).delete().in('id', idsToDelete);
          }
        }
      }
    }
  } catch (err: any) {
    console.warn('[Server] Supabase persist warning:', err.message);
  }
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Parse port from args (e.g., npm run dev -- --port 3000) or env
let resolvedPort = process.env.PORT ? Number(process.env.PORT) : 3000;
const portIdx = process.argv.indexOf('--port');
if (portIdx !== -1 && process.argv[portIdx + 1]) {
  const p = Number(process.argv[portIdx + 1]);
  if (!isNaN(p) && p > 0) resolvedPort = p;
}
const PORT = resolvedPort || 3000;
const isProduction =
  process.env.NODE_ENV === 'production' ||
  process.env.RENDER === 'true';

// Support JSON bodies up to 15MB
app.use(express.json({ limit: '15mb' }));
app.use(compression());

// File upload handling for logos and images
const uploadDir = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}
const uploadStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, 'logo-' + uniqueSuffix + ext);
  },
});
const upload = multer({ storage: uploadStorage, limits: { fileSize: 5 * 1024 * 1024 } });

app.post('/api/uploads', upload.single('file'), (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    const fileUrl = `/uploads/${req.file.filename}`;
    return res.json({ url: fileUrl });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Upload failed' });
  }
});

app.use('/uploads', express.static(uploadDir));

// CORS & cache control for reliable real-time cross-device sync
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

// Persistent server store for seamless real-time cross-device sync
const DB_FILE = path.join(__dirname, 'server-pos-data.json');

export interface ServerState {
  version: number;
  timestamp: string;
  orders: any[];
  bills: any[];
  tables: any[];
  payments: any[];
  stock: any[];
  menu: any[];
  staff: any[];
  settings: any;
  expenses: any[];
  cancellations: any[];
  consumptions: any[];
  restockRecords: any[];
  activities: any[];
  deletedIds?: string[];
}

function getFreshInitialState(): ServerState {
  return {
    version: 1,
    timestamp: new Date().toISOString(),
    orders: [],
    bills: [],
    tables: INITIAL_TABLES.map((t) => ({
      ...t,
      status: 'Empty',
      currentGuests: 0,
      currentBillId: undefined,
      parties: [],
    })),
    payments: [],
    stock: STARTER_STOCK_ITEMS,
    menu: STARTER_MENU_ITEMS,
    staff: INITIAL_STAFF,
    settings: INITIAL_SETTINGS,
    expenses: [],
    cancellations: [],
    consumptions: [],
    restockRecords: [],
    activities: [],
    deletedIds: [],
  };
}

function loadServerState(): ServerState {
  try {
    if (fs.existsSync(DB_FILE)) {
      const content = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(content);
      if (parsed && typeof parsed === 'object') {
        const deletedSet = new Set<string>(Array.isArray(parsed.deletedIds) ? parsed.deletedIds : []);
        const rawTables = Array.isArray(parsed.tables) ? parsed.tables : INITIAL_TABLES;
        const rawMenu = Array.isArray(parsed.menu) ? parsed.menu : STARTER_MENU_ITEMS;
        const rawStock = Array.isArray(parsed.stock) ? parsed.stock : STARTER_STOCK_ITEMS;
        const rawStaff = Array.isArray(parsed.staff) ? parsed.staff : INITIAL_STAFF;

        return {
          version: parsed.version || 1,
          timestamp: parsed.timestamp || new Date().toISOString(),
          orders: Array.isArray(parsed.orders) ? parsed.orders : [],
          bills: Array.isArray(parsed.bills) ? parsed.bills : [],
          tables: rawTables.filter((t: any) => !deletedSet.has(t.id)),
          payments: Array.isArray(parsed.payments) ? parsed.payments : [],
          stock: rawStock.filter((s: any) => !deletedSet.has(s.id)),
          menu: rawMenu.filter((m: any) => !deletedSet.has(m.id)),
          staff: rawStaff.filter((s: any) => !deletedSet.has(s.id)),
          settings: parsed.settings || INITIAL_SETTINGS,
          expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
          cancellations: Array.isArray(parsed.cancellations) ? parsed.cancellations : [],
          consumptions: Array.isArray(parsed.consumptions) ? parsed.consumptions : [],
          restockRecords: Array.isArray(parsed.restockRecords) ? parsed.restockRecords : [],
          activities: Array.isArray(parsed.activities) ? parsed.activities : [],
          deletedIds: Array.from(deletedSet),
        };
      }
    }
  } catch (err) {
    console.warn('[Server] Error reading server-pos-data.json:', err);
  }
  const fresh = getFreshInitialState();
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(fresh, null, 2), 'utf-8');
  } catch {}
  return fresh;
}

let serverState = loadServerState();

// Async load from Supabase on startup
loadStateFromSupabase().then((supabaseState) => {
  if (supabaseState) {
    if (supabaseState.orders?.length > 0 || supabaseState.bills?.length > 0 || supabaseState.staff?.length > 0) {
      serverState = {
        ...serverState,
        ...supabaseState,
      };
      console.log('[Server] Successfully loaded state from Supabase PostgreSQL');
    }
  }
}).catch((err) => {
  console.warn('[Server] Supabase load warning:', err);
});

function persistServerState() {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(serverState, null, 2), 'utf-8');
  } catch (err) {
    console.warn('[Server] Error writing server-pos-data.json:', err);
  }
  // Persist to Supabase asynchronously
  persistStateToSupabase(serverState).catch((err) => {
    console.warn('[Server] Supabase persist warning:', err);
  });
}

// Connected SSE clients for instantaneous multi-device push updates
const sseClients: Response[] = [];

function broadcastToClients(data: any) {
  const payload = `data: ${JSON.stringify(data)}\n\n`;
  for (let i = sseClients.length - 1; i >= 0; i--) {
    const client = sseClients[i];
    try {
      client.write(payload);
    } catch {
      sseClients.splice(i, 1);
    }
  }
}

// 1. Server-Sent Events (SSE) endpoint for sub-millisecond cross-device push
app.get('/api/events', (_req: Request, res: Response) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform, no-store',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
    'Access-Control-Allow-Origin': '*',
  });

  // Push immediate connection acknowledgment & full initial state
  res.write(': connected\n\n');
  res.write(`data: ${JSON.stringify({ type: 'INIT_SYNC', ...serverState })}\n\n`);

  sseClients.push(res);

  _req.on('close', () => {
    const idx = sseClients.indexOf(res);
    if (idx !== -1) {
      sseClients.splice(idx, 1);
    }
  });
});

// Periodic keepalive comment ping every 5s to keep connections healthy through reverse proxies
setInterval(() => {
  for (let i = sseClients.length - 1; i >= 0; i--) {
    try {
      sseClients[i].write(': keepalive\n\n');
    } catch {
      sseClients.splice(i, 1);
    }
  }
}, 5000);

// Health check endpoints for deployment probes
app.get(['/api/health', '/healthz'], (_req: Request, res: Response) => {
  res.status(200).json({ status: 'ok', uptime: process.uptime() });
});

app.post('/api/reset-all', (_req: Request, res: Response) => {
  const adminStaff = INITIAL_STAFF.filter(s => s.role === 'admin');
  const fresh = getFreshInitialState();
  fresh.staff = adminStaff;
  fresh.tables = INITIAL_TABLES;
  serverState = fresh;
  persistServerState();
  broadcastToClients({ type: 'RESET_ALL', ...serverState });
  res.status(200).json({ success: true });
});

// 2. Full state retrieval endpoint
app.get('/api/sync', (_req: Request, res: Response) => {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.json({
    success: true,
    ...serverState,
  });
});

// 3. Multi-device broadcast mutation endpoint
app.post('/api/sync', (req: Request, res: Response) => {
  const updates = req.body;
  if (!updates || typeof updates !== 'object') {
    return res.status(400).json({ error: 'Invalid sync payload' });
  }

  const collections = [
    'orders',
    'bills',
    'tables',
    'payments',
    'stock',
    'menu',
    'staff',
    'settings',
    'expenses',
    'cancellations',
    'consumptions',
    'restockRecords',
    'activities',
    'deletedIds',
  ];

  let hasChanges = false;
  const isExplicitWipe = updates.isExplicitReset === true || updates.wipeAll === true;

  if (Array.isArray(updates.deletedIds)) {
    if (!serverState.deletedIds) serverState.deletedIds = [];
    const set = new Set([...serverState.deletedIds, ...updates.deletedIds]);
    serverState.deletedIds = Array.from(set);
    hasChanges = true;
  }

  for (const col of collections) {
    if (updates[col] !== undefined && col !== 'deletedIds') {
      (serverState as any)[col] = updates[col];
      hasChanges = true;
    }
  }

  // Ensure any items in tables or menu that were marked deleted are filtered out
  if (serverState.deletedIds && serverState.deletedIds.length > 0) {
    const deletedSet = new Set(serverState.deletedIds);
    if (updates.tables) {
      serverState.tables = (serverState.tables || []).filter((t: any) => !deletedSet.has(t.id));
    }
    if (updates.menu) {
      serverState.menu = (serverState.menu || []).filter((m: any) => !deletedSet.has(m.id));
    }
  }

  if (hasChanges) {
    serverState.version = (serverState.version || 1) + 1;
    serverState.timestamp = new Date().toISOString();
    persistServerState();

    // Instant real-time push to all connected phones, laptops, and tablets
    broadcastToClients({
      type: 'SYNC_UPDATE',
      ...serverState,
      extraEvent: updates.extraEvent,
    });
  }

  res.setHeader('Content-Type', 'application/json');
  res.json({
    success: true,
    version: serverState.version,
    timestamp: serverState.timestamp,
  });
});

// 3b. Dedicated Table Deletion endpoint
app.delete('/api/tables/:id', (req: Request, res: Response) => {
  const tableId = req.params.id;
  if (!serverState.deletedIds) serverState.deletedIds = [];
  if (!serverState.deletedIds.includes(tableId)) {
    serverState.deletedIds.push(tableId);
  }
  serverState.tables = (serverState.tables || []).filter((t: any) => t.id !== tableId);
  serverState.version = (serverState.version || 1) + 1;
  serverState.timestamp = new Date().toISOString();
  persistServerState();

  broadcastToClients({
    type: 'SYNC_UPDATE',
    ...serverState,
    extraEvent: { type: 'TABLE_DELETED', payload: { tableId } },
  });

  res.setHeader('Content-Type', 'application/json');
  res.json({ success: true, tableId, version: serverState.version });
});

// 3c. Dedicated Menu Item Deletion endpoint
app.delete('/api/menu/:id', (req: Request, res: Response) => {
  const menuId = req.params.id;
  if (!serverState.deletedIds) serverState.deletedIds = [];
  if (!serverState.deletedIds.includes(menuId)) {
    serverState.deletedIds.push(menuId);
  }
  serverState.menu = (serverState.menu || []).filter((m: any) => m.id !== menuId);
  serverState.version = (serverState.version || 1) + 1;
  serverState.timestamp = new Date().toISOString();
  persistServerState();

  broadcastToClients({
    type: 'SYNC_UPDATE',
    ...serverState,
    extraEvent: { type: 'MENU_DELETED', payload: { menuItemId: menuId } },
  });

  res.setHeader('Content-Type', 'application/json');
  res.json({ success: true, menuId, version: serverState.version });
});

// 4. Reset orders endpoint for a pristine clean test slate
app.post('/api/reset-orders', (req: Request, res: Response) => {
  const wipeAll = req.query.all === 'true' || req.body?.wipeAll === true;
  serverState.orders = [];
  serverState.bills = [];
  serverState.payments = [];
  serverState.cancellations = [];
  serverState.consumptions = [];
  serverState.expenses = [];
  serverState.activities = [];
  if (wipeAll) {
    serverState.menu = [];
    serverState.stock = [];
  }
  serverState.tables = INITIAL_TABLES.map((t) => ({
    ...t,
    status: 'Empty',
    currentGuests: 0,
    currentBillId: undefined,
    parties: [],
  }));
  serverState.version = (serverState.version || 1) + 1;
  serverState.timestamp = new Date().toISOString();
  persistServerState();

  broadcastToClients({
    type: 'SYNC_UPDATE',
    ...serverState,
  });

  res.setHeader('Content-Type', 'application/json');
  res.json({
    success: true,
    message: 'All orders, bills, and data reset successfully.',
    version: serverState.version,
    timestamp: serverState.timestamp,
    tables: serverState.tables,
    menu: serverState.menu,
    stock: serverState.stock,
  });
});

app.post('/api/reset-all', (req: Request, res: Response) => {
  serverState.orders = [];
  serverState.bills = [];
  serverState.payments = [];
  serverState.cancellations = [];
  serverState.consumptions = [];
  serverState.expenses = [];
  serverState.activities = [];
  serverState.menu = [];
  serverState.stock = [];
  serverState.staff = INITIAL_STAFF;
  serverState.tables = INITIAL_TABLES.map((t) => ({
    ...t,
    status: 'Empty',
    currentGuests: 0,
    currentBillId: undefined,
    parties: [],
  }));
  serverState.version = (serverState.version || 1) + 1;
  serverState.timestamp = new Date().toISOString();
  persistServerState();

  broadcastToClients({
    type: 'SYNC_UPDATE',
    ...serverState,
  });

  res.setHeader('Content-Type', 'application/json');
  res.json({
    success: true,
    message: 'All orders, bills, menu, and stock reset successfully.',
    version: serverState.version,
    timestamp: serverState.timestamp,
    tables: serverState.tables,
    menu: serverState.menu,
    stock: serverState.stock,
    staff: serverState.staff,
  });
});

async function startServer() {
  const distPath = path.resolve(__dirname, 'dist');
  const hasDist = fs.existsSync(path.join(distPath, 'index.html'));

  if (isProduction || hasDist) {
    // In production (Render Web Service): serve prebuilt Vite frontend assets
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  } else {
    // In dev: mount Vite middlewares inside Express with HMR and WS explicitly disabled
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

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`[Vaa Nanba POS Server] Running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
