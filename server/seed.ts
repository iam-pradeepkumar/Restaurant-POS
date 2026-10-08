import { getSupabase } from './supabase.ts';
import { hashPassword } from './auth.ts';
import { STARTER_MENU_ITEMS, STARTER_STOCK_ITEMS, INITIAL_SETTINGS } from './seedData.ts';

const DEFAULT_EMPLOYEES = [
  {
    id: 'user-admin-1',
    name: 'Admin Manager',
    role: 'admin',
    employeeId: 'EMP-401',
    password: 'password123',
    phone: '9844455667',
    active: true,
    authorized: true,
  },
  {
    id: 'user-cashier-1',
    name: 'Riya Cashier',
    role: 'cashier',
    employeeId: 'EMP-301',
    password: 'password123',
    phone: '9811122334',
    active: true,
    authorized: true,
  },
  {
    id: 'user-chef-1',
    name: 'Chef Anand',
    role: 'kitchen',
    employeeId: 'EMP-201',
    password: 'password123',
    phone: '9822233445',
    active: true,
    authorized: true,
  },
  {
    id: 'user-waiter-1',
    name: 'Vikram Waiter',
    role: 'waiter',
    employeeId: 'EMP-101',
    password: 'password123',
    phone: '9833344556',
    active: true,
    authorized: true,
  },
];

const DEFAULT_TABLES = [
  { id: 'table-1', number: 1, name: 'Table 1', capacity: 4, maxCapacity: 4, shape: 'square', section: 'Main Hall', currentGuests: 0, status: 'Empty', parties: [] },
  { id: 'table-2', number: 2, name: 'Table 2', capacity: 2, maxCapacity: 2, shape: 'round', section: 'Main Hall', currentGuests: 0, status: 'Empty', parties: [] },
  { id: 'table-3', number: 3, name: 'Table 3', capacity: 4, maxCapacity: 4, shape: 'square', section: 'Main Hall', currentGuests: 0, status: 'Empty', parties: [] },
  { id: 'table-4', number: 4, name: 'Table 4', capacity: 6, maxCapacity: 6, shape: 'rectangle', section: 'AC Section', currentGuests: 0, status: 'Empty', parties: [] },
  { id: 'table-5', number: 5, name: 'Table 5', capacity: 2, maxCapacity: 2, shape: 'round', section: 'AC Section', currentGuests: 0, status: 'Empty', parties: [] },
  { id: 'table-6', number: 6, name: 'Table 6', capacity: 8, maxCapacity: 8, shape: 'long', section: 'Family Lounge', currentGuests: 0, status: 'Empty', parties: [] },
  { id: 'table-7', number: 7, name: 'Table 7', capacity: 4, maxCapacity: 4, shape: 'booth', section: 'Family Lounge', currentGuests: 0, status: 'Empty', parties: [] },
  { id: 'table-8', number: 8, name: 'Table 8', capacity: 2, maxCapacity: 2, shape: 'round', section: 'Balcony', currentGuests: 0, status: 'Empty', parties: [] },
  { id: 'table-9', number: 9, name: 'Table 9', capacity: 10, maxCapacity: 10, shape: 'long', section: 'Banquet Hall', currentGuests: 0, status: 'Empty', parties: [] },
  { id: 'table-10', number: 10, name: 'Table 10', capacity: 4, maxCapacity: 4, shape: 'booth', section: 'Main Hall', currentGuests: 0, status: 'Empty', parties: [] },
  { id: 'table-11', number: 11, name: 'Table 11', capacity: 6, maxCapacity: 6, shape: 'rectangle', section: 'AC Section', currentGuests: 0, status: 'Empty', parties: [] },
  { id: 'table-12', number: 12, name: 'Table 12', capacity: 12, maxCapacity: 12, shape: 'long', section: 'Banquet Hall', currentGuests: 0, status: 'Empty', parties: [] },
];

async function seed() {
  console.log('[Seed] Starting idempotent database seed...');
  let client;
  try {
    client = getSupabase();
  } catch (err: any) {
    console.error('[Seed] Cannot connect to Supabase:', err.message);
    process.exit(1);
  }

  // 1. Settings (strictly zero tax)
  const { data: existingSettings } = await client.from('settings').select('id').is('deleted_at', null);
  if (!existingSettings || existingSettings.length === 0) {
    const cleanSettings = {
      ...INITIAL_SETTINGS,
      taxEnabled: false,
      taxPercent: 0,
      gstPercent: 0,
      gstin: '',
    };
    await client.from('settings').insert({
      id: 'main',
      data: cleanSettings,
      version: 1,
      updated_at: new Date().toISOString(),
    });
    console.log('[Seed] Inserted default restaurant settings');
  } else {
    console.log(`[Seed] Skipped settings: already exists (${existingSettings.length} rows)`);
  }

  // 2. Staff
  const { data: existingStaff } = await client.from('staff').select('id').is('deleted_at', null);
  if (!existingStaff || existingStaff.length === 0) {
    for (const emp of DEFAULT_EMPLOYEES) {
      const hashedPassword = await hashPassword(emp.password);
      const staffRecord = {
        ...emp,
        password: hashedPassword,
      };
      await client.from('staff').insert({
        id: emp.id,
        data: staffRecord,
        version: 1,
        updated_at: new Date().toISOString(),
      });
    }
    console.log(`[Seed] Inserted ${DEFAULT_EMPLOYEES.length} default staff members`);
  } else {
    console.log(`[Seed] Skipped staff: already exists (${existingStaff.length} rows)`);
  }

  // 3. Tables
  const { data: existingTables } = await client.from('tables').select('id').is('deleted_at', null);
  if (!existingTables || existingTables.length === 0) {
    for (const t of DEFAULT_TABLES) {
      await client.from('tables').insert({
        id: t.id,
        data: t,
        version: 1,
        updated_at: new Date().toISOString(),
      });
    }
    console.log(`[Seed] Inserted ${DEFAULT_TABLES.length} default restaurant tables`);
  } else {
    console.log(`[Seed] Skipped tables: already exists (${existingTables.length} rows)`);
  }

  // 4. Menu
  const { data: existingMenu } = await client.from('menu').select('id').is('deleted_at', null);
  if (!existingMenu || existingMenu.length === 0) {
    for (const m of STARTER_MENU_ITEMS) {
      await client.from('menu').insert({
        id: m.id,
        data: m,
        version: 1,
        updated_at: new Date().toISOString(),
      });
    }
    console.log(`[Seed] Inserted ${STARTER_MENU_ITEMS.length} starter menu items`);
  } else {
    console.log(`[Seed] Skipped menu: already exists (${existingMenu.length} rows)`);
  }

  // 5. Stock
  const { data: existingStock } = await client.from('stock').select('id').is('deleted_at', null);
  if (!existingStock || existingStock.length === 0) {
    for (const s of STARTER_STOCK_ITEMS) {
      await client.from('stock').insert({
        id: s.id,
        data: s,
        version: 1,
        updated_at: new Date().toISOString(),
      });
    }
    console.log(`[Seed] Inserted ${STARTER_STOCK_ITEMS.length} starter stock items`);
  } else {
    console.log(`[Seed] Skipped stock: already exists (${existingStock.length} rows)`);
  }

  console.log('[Seed] Seeding completed safely.');
}

seed().catch((err) => {
  console.error('[Seed] Unhandled error during seed:', err);
  process.exit(1);
});
