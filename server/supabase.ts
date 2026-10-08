import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

export const TABLE_MAP: Record<string, string> = {
  orders: 'orders',
  bills: 'bills',
  tables: 'tables',
  payments: 'payments',
  stock: 'stock',
  menu: 'menu',
  staff: 'staff',
  settings: 'settings',
  expenses: 'expenses',
  cancellations: 'cancellations',
  consumptions: 'consumptions',
  restockRecords: 'restock_records',
  restock_records: 'restock_records',
  activities: 'activities',
};

export const ALL_RESOURCES = [
  'tables',
  'menu',
  'orders',
  'bills',
  'stock',
  'staff',
  'payments',
  'expenses',
  'restockRecords',
  'consumptions',
  'cancellations',
  'activities',
  'settings',
] as const;

let supabaseInstance: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('SUPABASE_NOT_CONFIGURED');
  }
  if (!supabaseInstance) {
    supabaseInstance = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }
  return supabaseInstance;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(supabaseUrl && supabaseServiceKey);
}

export async function checkSupabaseHealth(): Promise<{ ok: boolean; error?: string }> {
  try {
    if (!isSupabaseConfigured()) {
      return { ok: false, error: 'SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing' };
    }
    const client = getSupabase();
    // Test a lightweight query
    const { error } = await client.from('settings').select('id').limit(1);
    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Connection failed' };
  }
}

export function formatRow(row: any) {
  if (!row) return null;
  const data = row.data && typeof row.data === 'object' ? row.data : {};
  return {
    ...data,
    id: row.id,
    version: row.version ?? 1,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at ?? null,
  };
}

export async function getSnapshot(): Promise<{ snapshot: Record<string, any[]>; serverTime: string }> {
  const client = getSupabase();
  const snapshot: Record<string, any[]> = {};

  for (const resource of ALL_RESOURCES) {
    const tableName = TABLE_MAP[resource];
    const { data, error } = await client
      .from(tableName)
      .select('id, version, updated_at, deleted_at, data')
      .is('deleted_at', null);

    if (error) {
      throw new Error(`Failed to query ${tableName}: ${error.message}`);
    }

    if (resource === 'settings') {
      const mainRow = data?.find((r) => r.id === 'main') || data?.[0];
      snapshot.settings = mainRow ? [formatRow(mainRow)] : [];
    } else {
      snapshot[resource] = (data || []).map(formatRow);
    }
  }

  return {
    snapshot,
    serverTime: new Date().toISOString(),
  };
}

export async function getDelta(since: string): Promise<{ delta: Record<string, any[]>; serverTime: string }> {
  const client = getSupabase();
  const delta: Record<string, any[]> = {};

  for (const resource of ALL_RESOURCES) {
    const tableName = TABLE_MAP[resource];
    const { data, error } = await client
      .from(tableName)
      .select('id, version, updated_at, deleted_at, data')
      .gt('updated_at', since);

    if (error) {
      throw new Error(`Failed to query delta for ${tableName}: ${error.message}`);
    }

    delta[resource] = (data || []).map(formatRow);
  }

  return {
    delta,
    serverTime: new Date().toISOString(),
  };
}

export async function getResourceItem(resource: string, id: string): Promise<any | null> {
  const tableName = TABLE_MAP[resource];
  if (!tableName) throw new Error(`Unknown resource ${resource}`);
  const client = getSupabase();

  const { data, error } = await client
    .from(tableName)
    .select('id, version, updated_at, deleted_at, data')
    .eq('id', id)
    .is('deleted_at', null)
    .maybeSingle();

  if (error) throw new Error(`Failed to fetch ${resource}/${id}: ${error.message}`);
  return data ? formatRow(data) : null;
}

export async function listResourceItems(resource: string): Promise<any[]> {
  const tableName = TABLE_MAP[resource];
  if (!tableName) throw new Error(`Unknown resource ${resource}`);
  const client = getSupabase();

  const { data, error } = await client
    .from(tableName)
    .select('id, version, updated_at, deleted_at, data')
    .is('deleted_at', null);

  if (error) throw new Error(`Failed to list ${resource}: ${error.message}`);
  return (data || []).map(formatRow);
}

export async function insertResourceItem(
  resource: string,
  id: string,
  data: any,
  extraColumns: Record<string, any> = {}
): Promise<any> {
  const tableName = TABLE_MAP[resource];
  if (!tableName) throw new Error(`Unknown resource ${resource}`);
  const client = getSupabase();

  if (resource === 'bills') {
    if (!data.createdAt) {
      const match = typeof id === 'string' ? id.match(/^bill-(\d{10,13})/) : null;
      data.createdAt = match ? new Date(parseInt(match[1], 10)).toISOString() : new Date().toISOString();
    }
    if (data.status === 'Paid' && !data.paidAt) {
      data.paidAt = new Date().toISOString();
    }
    if (!extraColumns.created_at) {
      extraColumns.created_at = data.createdAt;
    }
  }

  const now = new Date().toISOString();
  const insertPayload = {
    id,
    data,
    version: 1,
    updated_at: now,
    deleted_at: null,
    ...extraColumns,
  };

  const { data: inserted, error } = await client
    .from(tableName)
    .insert(insertPayload)
    .select('id, version, updated_at, deleted_at, data')
    .single();

  if (error) {
    throw new Error(`Failed to insert into ${tableName}: ${error.message}`);
  }

  return formatRow(inserted);
}

export interface PatchResult {
  success?: boolean;
  conflict?: boolean;
  notFound?: boolean;
  currentRow?: any;
  updatedRow?: any;
}

export async function patchResourceItem(
  resource: string,
  id: string,
  clientVersion: number,
  patchData: Record<string, any>,
  extraColumns: Record<string, any> = {}
): Promise<PatchResult> {
  const tableName = TABLE_MAP[resource];
  if (!tableName) throw new Error(`Unknown resource ${resource}`);
  const client = getSupabase();

  // 1. Fetch current row
  const { data: current, error: fetchErr } = await client
    .from(tableName)
    .select('id, version, updated_at, deleted_at, data')
    .eq('id', id)
    .maybeSingle();

  if (fetchErr) throw new Error(`Failed to fetch ${tableName}/${id}: ${fetchErr.message}`);
  if (!current || current.deleted_at !== null) {
    return { notFound: true };
  }

  // 2. Version conflict check
  if (typeof clientVersion === 'number' && current.version !== clientVersion) {
    return {
      conflict: true,
      currentRow: formatRow(current),
    };
  }

  // 3. Merge patch into data JSONB
  const mergedData = {
    ...(current.data || {}),
    ...patchData,
    id,
  };

  if (resource === 'bills') {
    if (!mergedData.createdAt) {
      const match = typeof id === 'string' ? id.match(/^bill-(\d{10,13})/) : null;
      mergedData.createdAt = match ? new Date(parseInt(match[1], 10)).toISOString() : new Date().toISOString();
    }
    if ((patchData.status === 'Paid' || mergedData.status === 'Paid') && !mergedData.paidAt) {
      mergedData.paidAt = new Date().toISOString();
    }
    if (!extraColumns.created_at && mergedData.createdAt) {
      extraColumns.created_at = mergedData.createdAt;
    }
  }

  const nextVersion = (current.version || 1) + 1;
  const now = new Date().toISOString();

  const updatePayload = {
    data: mergedData,
    version: nextVersion,
    updated_at: now,
    deleted_at: null,
    ...extraColumns,
  };

  const { data: updated, error: updateErr } = await client
    .from(tableName)
    .update(updatePayload)
    .eq('id', id)
    .eq('version', current.version) // optimistic concurrency guard
    .select('id, version, updated_at, deleted_at, data')
    .maybeSingle();

  if (updateErr) throw new Error(`Failed to update ${tableName}/${id}: ${updateErr.message}`);
  if (!updated) {
    // Row was updated concurrently between fetch and update
    const { data: recheck } = await client
      .from(tableName)
      .select('id, version, updated_at, deleted_at, data')
      .eq('id', id)
      .single();
    return {
      conflict: true,
      currentRow: formatRow(recheck),
    };
  }

  return {
    success: true,
    updatedRow: formatRow(updated),
  };
}

export async function softDeleteResourceItem(
  resource: string,
  id: string,
  clientVersion?: number
): Promise<PatchResult> {
  const tableName = TABLE_MAP[resource];
  if (!tableName) throw new Error(`Unknown resource ${resource}`);
  const client = getSupabase();

  const { data: current, error: fetchErr } = await client
    .from(tableName)
    .select('id, version, updated_at, deleted_at, data')
    .eq('id', id)
    .maybeSingle();

  if (fetchErr) throw new Error(`Failed to fetch ${tableName}/${id}: ${fetchErr.message}`);
  if (!current) {
    return { notFound: true };
  }
  if (current.deleted_at !== null) {
    return { success: true, updatedRow: formatRow(current) };
  }

  if (typeof clientVersion === 'number' && current.version !== clientVersion) {
    return {
      conflict: true,
      currentRow: formatRow(current),
    };
  }

  const nextVersion = (current.version || 1) + 1;
  const now = new Date().toISOString();

  const { data: updated, error: updateErr } = await client
    .from(tableName)
    .update({
      deleted_at: now,
      version: nextVersion,
      updated_at: now,
    })
    .eq('id', id)
    .select('id, version, updated_at, deleted_at, data')
    .single();

  if (updateErr) throw new Error(`Failed to soft-delete ${tableName}/${id}: ${updateErr.message}`);

  return {
    success: true,
    updatedRow: formatRow(updated),
  };
}
