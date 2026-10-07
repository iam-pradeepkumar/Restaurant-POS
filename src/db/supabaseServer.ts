import dns from 'node:dns';
try {
  dns.setDefaultResultOrder('ipv4first');
} catch {}

import pkg from 'pg';
const { Pool } = pkg;

const connectionString = process.env.DATABASE_URL || '';

let activePool: any = connectionString ? new Pool({
  connectionString,
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 3000,
}) : null;

if (activePool) {
  activePool.on('error', (err: any) => {
    console.warn('[Server] Supabase pool disconnected. Switching to local persistence.');
    activePool = null;
  });
}

const TABLES = [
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

export async function loadStateFromSupabase(): Promise<any | null> {
  if (!activePool) {
    return null;
  }
  try {
    const client = await activePool.connect();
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

      for (const t of TABLES) {
        const queryTable = t === 'restockRecords' ? 'restock_records' : t;
        const res = await client.query(`SELECT id, data FROM ${queryTable}`);
        if (t === 'settings') {
          state.settings = res.rows[0]?.data || null;
        } else {
          state[t] = res.rows.map((row) => row.data);
        }
      }
      console.log('[Server] Successfully loaded state from Supabase PostgreSQL');
      return state;
    } finally {
      client.release();
    }
  } catch (err: any) {
    console.warn('[Server] Supabase unreachable. Using local storage persistence.');
    activePool = null;
    return null;
  }
}

export async function persistStateToSupabase(state: any): Promise<void> {
  if (!activePool) return;
  try {
    const client = await activePool.connect();
    try {
      await client.query('BEGIN');
      for (const t of TABLES) {
        const queryTable = t === 'restockRecords' ? 'restock_records' : t;
        if (t === 'settings') {
          if (state.settings) {
            await client.query(
              `INSERT INTO settings (id, data) VALUES ('main', $1) ON CONFLICT (id) DO UPDATE SET data = $1, updated_at = NOW()`,
              [JSON.stringify(state.settings)]
            );
          }
        } else {
          const items = Array.isArray(state[t]) ? state[t] : [];
          const currentIds = items.map((item: any) => String(item.id)).filter(Boolean);

          for (const item of items) {
            if (item && item.id) {
              await client.query(
                `INSERT INTO ${queryTable} (id, data) VALUES ($1, $2) ON CONFLICT (id) DO UPDATE SET data = $2, updated_at = NOW()`,
                [String(item.id), JSON.stringify(item)]
              );
            }
          }

          if (currentIds.length > 0) {
            await client.query(
              `DELETE FROM ${queryTable} WHERE id NOT IN (${currentIds.map((_, i) => `$${i + 1}`).join(', ')})`,
              currentIds
            );
          } else {
            await client.query(`DELETE FROM ${queryTable}`);
          }
        }
      }
      await client.query('COMMIT');
    } catch (err: any) {
      await client.query('ROLLBACK');
      console.warn('[Server] Supabase persist disabled due to network error:', err.message);
      activePool = null;
    } finally {
      client.release();
    }
  } catch (err: any) {
    console.warn('[Server] Supabase connection error during persist (switching to local storage):', err.message);
    activePool = null;
  }
}
