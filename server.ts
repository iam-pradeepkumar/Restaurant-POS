import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import {
  INITIAL_TABLES,
  INITIAL_STAFF,
  INITIAL_SETTINGS,
  STARTER_MENU_ITEMS,
  STARTER_STOCK_ITEMS,
} from './src/data/initialData';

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
const isProduction = process.env.NODE_ENV === 'production';

// Support JSON bodies up to 10MB
app.use(express.json({ limit: '10mb' }));

// CORS & cache control for reliable real-time cross-device sync
app.use((_req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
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
  };
}

function loadServerState(): ServerState {
  try {
    if (fs.existsSync(DB_FILE)) {
      const content = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(content);
      if (parsed && typeof parsed === 'object') {
        // Ensure core arrays are always present
        return {
          version: parsed.version || 1,
          timestamp: parsed.timestamp || new Date().toISOString(),
          orders: Array.isArray(parsed.orders) ? parsed.orders : [],
          bills: Array.isArray(parsed.bills) ? parsed.bills : [],
          tables: Array.isArray(parsed.tables) && parsed.tables.length > 0 ? parsed.tables : INITIAL_TABLES,
          payments: Array.isArray(parsed.payments) ? parsed.payments : [],
          stock: Array.isArray(parsed.stock) && parsed.stock.length > 0 ? parsed.stock : STARTER_STOCK_ITEMS,
          menu: Array.isArray(parsed.menu) && parsed.menu.length > 0 ? parsed.menu : STARTER_MENU_ITEMS,
          staff: Array.isArray(parsed.staff) && parsed.staff.length > 0 ? parsed.staff : INITIAL_STAFF,
          settings: parsed.settings || INITIAL_SETTINGS,
          expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
          cancellations: Array.isArray(parsed.cancellations) ? parsed.cancellations : [],
          consumptions: Array.isArray(parsed.consumptions) ? parsed.consumptions : [],
          restockRecords: Array.isArray(parsed.restockRecords) ? parsed.restockRecords : [],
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

function persistServerState() {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(serverState, null, 2), 'utf-8');
  } catch (err) {
    console.warn('[Server] Error writing server-pos-data.json:', err);
  }
}

// Multi-device sync API endpoints
app.get('/api/sync', (_req: Request, res: Response) => {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.json({
    success: true,
    ...serverState,
  });
});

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
  ];

  let hasChanges = false;
  for (const col of collections) {
    if (updates[col] !== undefined) {
      (serverState as any)[col] = updates[col];
      hasChanges = true;
    }
  }

  if (hasChanges) {
    serverState.version = (serverState.version || 1) + 1;
    serverState.timestamp = new Date().toISOString();
    persistServerState();
  }

  res.setHeader('Content-Type', 'application/json');
  res.json({
    success: true,
    version: serverState.version,
    timestamp: serverState.timestamp,
  });
});

// Reset endpoint to clear all order data and prepare fresh for testing
app.post('/api/reset-orders', (_req: Request, res: Response) => {
  serverState.orders = [];
  serverState.bills = [];
  serverState.payments = [];
  serverState.cancellations = [];
  serverState.consumptions = [];
  serverState.expenses = [];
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

  res.setHeader('Content-Type', 'application/json');
  res.json({
    success: true,
    message: 'All orders, bills, and test data reset successfully.',
    version: serverState.version,
    timestamp: serverState.timestamp,
    tables: serverState.tables,
  });
});

async function startServer() {
  if (!isProduction) {
    // In dev: mount Vite middlewares inside Express
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // In production (Render, etc.): serve built assets
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`[Vaa Nanba POS Server] Running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
