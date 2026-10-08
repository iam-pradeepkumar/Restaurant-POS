import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '';

export const supabase = (supabaseUrl && supabaseKey) ? createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: false }
}) : null;

if (supabase) {
  console.log('[Server] Initialized Supabase REST client using API keys');
} else {
  console.warn('[Server] Supabase API keys not configured. Using local JSON storage persistence.');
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
  if (!supabase) {
    return null;
  }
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
    console.log('[Server] Successfully loaded state from Supabase via API keys');
    return state;
  } catch (err: any) {
    console.warn('[Server] Supabase API load warning:', err.message);
    return null;
  }
}

export async function persistStateToSupabase(state: any): Promise<void> {
  if (!supabase) return;
  try {
    for (const t of TABLES) {
      const queryTable = t === 'restockRecords' ? 'restock_records' : t;
      if (t === 'settings') {
        if (state.settings) {
          await supabase.from(queryTable).upsert({ id: 'main', data: state.settings, updated_at: new Date().toISOString() });
        }
      } else {
        const items = Array.isArray(state[t]) ? state[t] : [];
        const currentIds = new Set(items.map((item: any) => String(item.id)).filter(Boolean));

        for (const item of items) {
          if (item && item.id) {
            await supabase.from(queryTable).upsert({ id: String(item.id), data: item, updated_at: new Date().toISOString() });
          }
        }

        const { data: existingRows } = await supabase.from(queryTable).select('id');
        if (existingRows) {
          const idsToDelete = existingRows.map((r: any) => r.id).filter((id: string) => !currentIds.has(id));
          if (idsToDelete.length > 0) {
            await supabase.from(queryTable).delete().in('id', idsToDelete);
          }
        }
      }
    }
  } catch (err: any) {
    console.warn('[Server] Supabase API persist warning:', err.message);
  }
}
