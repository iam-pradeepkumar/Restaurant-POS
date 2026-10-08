import 'dotenv/config';
import { getSupabase, IN_CODE_DEFAULT_SETTINGS } from './supabase.ts';
import { hashPassword } from './auth.ts';

export const STARTER_TABLES = [
  { id: 'table-1', name: 'Table 1', number: 1, capacity: 4, section: 'Main Dining', status: 'Empty', currentGuests: 0, parties: [] },
  { id: 'table-2', name: 'Table 2', number: 2, capacity: 4, section: 'Main Dining', status: 'Empty', currentGuests: 0, parties: [] },
  { id: 'table-3', name: 'Table 3', number: 3, capacity: 2, section: 'Main Dining', status: 'Empty', currentGuests: 0, parties: [] },
  { id: 'table-4', name: 'Table 4', number: 4, capacity: 6, section: 'Main Dining', status: 'Empty', currentGuests: 0, parties: [] },
  { id: 'table-5', name: 'Table 5', number: 5, capacity: 4, section: 'AC Family Hall', status: 'Empty', currentGuests: 0, parties: [] },
  { id: 'table-6', name: 'Table 6', number: 6, capacity: 8, section: 'AC Family Hall', status: 'Empty', currentGuests: 0, parties: [] },
  { id: 'table-7', name: 'Table 7', number: 7, capacity: 4, section: 'AC Family Hall', status: 'Empty', currentGuests: 0, parties: [] },
  { id: 'table-8', name: 'Table 8', number: 8, capacity: 2, section: 'Outdoor Terrace', status: 'Empty', currentGuests: 0, parties: [] },
  { id: 'table-9', name: 'Table 9', number: 9, capacity: 4, section: 'Outdoor Terrace', status: 'Empty', currentGuests: 0, parties: [] },
  { id: 'table-10', name: 'Table 10', number: 10, capacity: 6, section: 'Outdoor Terrace', status: 'Empty', currentGuests: 0, parties: [] },
];

export const STARTER_MENU = [
  // Tiffin & Dosa
  { id: 'menu-1', name: 'Ghee Roast Masala Dosa', category: 'Main Course', price: 140, isVeg: true, available: true, description: 'Golden crispy crepe roasted in pure ghee stuffed with spiced potato masala' },
  { id: 'menu-2', name: 'Podi Dosa', category: 'Main Course', price: 120, isVeg: true, available: true, description: 'Traditional crispy dosa dusted with fiery homemade idli podi & sesame oil' },
  { id: 'menu-3', name: 'Idli Sambar (2 Pcs)', category: 'Main Course', price: 70, isVeg: true, available: true, description: 'Steamed fluffy rice cakes served with piping hot drumstick sambar & 3 chutneys' },
  { id: 'menu-4', name: 'Crispy Medu Vada (2 Pcs)', category: 'Starters', price: 80, isVeg: true, available: true, description: 'Golden brown crunchy lentil fritters with crushed pepper & curry leaves' },
  { id: 'menu-5', name: 'Poori Masala (2 Pcs)', category: 'Main Course', price: 100, isVeg: true, available: true, description: 'Puffed whole wheat pooris served with tempered potato onion masala' },
  
  // Biryani
  { id: 'menu-6', name: 'Ambur Chicken Dum Biryani', category: 'Biryani', price: 280, isVeg: false, available: true, description: 'Seeraga samba rice cooked with tender farm chicken, curd & freshly ground spices' },
  { id: 'menu-7', name: 'Thalassery Mutton Biryani', category: 'Biryani', price: 360, isVeg: false, available: true, description: 'Fragrant Malabar biryani with slow-cooked succulent goat meat & fried shallots' },
  { id: 'menu-8', name: 'Hyderabadi Veg Dum Biryani', category: 'Biryani', price: 210, isVeg: true, available: true, description: 'Long grain basmati layered with garden veggies, saffron, mint and brown onions' },
  
  // Starters
  { id: 'menu-9', name: 'Chicken 65', category: 'Starters', price: 220, isVeg: false, available: true, description: 'Crispy fried boneless chicken tossed with Kashmiri chili, curry leaves & lemon' },
  { id: 'menu-10', name: 'Paneer 65', category: 'Starters', price: 190, isVeg: true, available: true, description: 'Soft paneer cubes tossed in crunchy spiced batter and tempered garlic' },
  { id: 'menu-11', name: 'Gobi Manchurian Dry', category: 'Starters', price: 160, isVeg: true, available: true, description: 'Batter fried cauliflower florets stir-fried with scallions, soy & green chilies' },
  
  // Main Course & Curries
  { id: 'menu-12', name: 'Chettinad Chicken Curry', category: 'Main Course', price: 290, isVeg: false, available: true, description: 'Robust aromatic chicken gravy with freshly roasted kalpasi and black pepper' },
  { id: 'menu-13', name: 'Paneer Butter Masala', category: 'Main Course', price: 230, isVeg: true, available: true, description: 'Cottage cheese cubes simmered in a velvety buttery tomato-cashew gravy' },
  { id: 'menu-14', name: 'Dal Tadka', category: 'Main Course', price: 160, isVeg: true, available: true, description: 'Yellow lentils tempered with cumin seeds, garlic, dried red chilies and ghee' },
  { id: 'menu-15', name: 'South Indian Meals (Thali)', category: 'Main Course', price: 180, isVeg: true, available: true, description: 'Unlimited steamed rice with Sambar, Rasam, Kootu, Poriyal, Curd, Appalam & Pickle' },
  
  // Breads
  { id: 'menu-16', name: 'Malabar Parotta (2 Pcs)', category: 'Breads', price: 70, isVeg: true, available: true, description: 'Multi-layered flaky soft South Indian flatbread grilled on iron tawa' },
  { id: 'menu-17', name: 'Butter Naan', category: 'Breads', price: 55, isVeg: true, available: true, description: 'Soft leavened tandoor bread brushed with generous butter' },
  { id: 'menu-18', name: 'Garlic Naan', category: 'Breads', price: 65, isVeg: true, available: true, description: 'Tandoor baked flatbread infused with roasted garlic flakes & cilantro' },
  
  // Beverages
  { id: 'menu-19', name: 'South Indian Filter Coffee', category: 'Beverages', price: 45, isVeg: true, available: true, description: 'Authentic chicory blend brewed decoction poured frothy in traditional dabarah' },
  { id: 'menu-20', name: 'Cardamom Masala Chai', category: 'Beverages', price: 35, isVeg: true, available: true, description: 'Freshly brewed milk tea infused with crushed green cardamom & ginger' },
  { id: 'menu-21', name: 'Sweet Lassi', category: 'Beverages', price: 75, isVeg: true, available: true, description: 'Chilled thick creamy yogurt beverage topped with saffron and crushed pistachios' },
  { id: 'menu-22', name: 'Fresh Lime Soda', category: 'Beverages', price: 60, isVeg: true, available: true, description: 'Fizzy thirst quencher with fresh squeezed key lime, choice of sweet or salted' },
  
  // Desserts
  { id: 'menu-23', name: 'Elaneer Payasam', category: 'Desserts', price: 110, isVeg: true, available: true, description: 'Exquisite dessert prepared with tender coconut pulp, coconut milk and cardamom' },
  { id: 'menu-24', name: 'Gulab Jamun (2 Pcs)', category: 'Desserts', price: 70, isVeg: true, available: true, description: 'Warm milk solid dumplings dipped in rose-cardamom infused sugar syrup' },
];

export const STARTER_STOCK = [
  { id: 'stk-1', name: 'Basmati Rice', category: 'Grains', quantity: 85, unit: 'kg', minThreshold: 20, unitPrice: 95 },
  { id: 'stk-2', name: 'Toor Dal', category: 'Pulses', quantity: 45, unit: 'kg', minThreshold: 15, unitPrice: 150 },
  { id: 'stk-3', name: 'Pure Desi Ghee', category: 'Dairy', quantity: 24, unit: 'kg', minThreshold: 8, unitPrice: 620 },
  { id: 'stk-4', name: 'Sunflower Oil', category: 'Oils', quantity: 60, unit: 'ltr', minThreshold: 20, unitPrice: 135 },
  { id: 'stk-5', name: 'Fresh Farm Chicken', category: 'Meat', quantity: 35, unit: 'kg', minThreshold: 10, unitPrice: 220 },
  { id: 'stk-6', name: 'Fresh Malai Paneer', category: 'Dairy', quantity: 18, unit: 'kg', minThreshold: 6, unitPrice: 380 },
  { id: 'stk-7', name: 'Onions', category: 'Vegetables', quantity: 95, unit: 'kg', minThreshold: 25, unitPrice: 35 },
  { id: 'stk-8', name: 'Country Tomatoes', category: 'Vegetables', quantity: 60, unit: 'kg', minThreshold: 20, unitPrice: 40 },
  { id: 'stk-9', name: 'Filter Coffee Beans', category: 'Beverages', quantity: 15, unit: 'kg', minThreshold: 5, unitPrice: 550 },
  { id: 'stk-10', name: 'Spices & Garam Masala', category: 'Spices', quantity: 20, unit: 'kg', minThreshold: 5, unitPrice: 480 },
];

export async function runFullSeed() {
  console.log('[Seed] Starting idempotent database seed...');
  const client = getSupabase();
  const now = new Date().toISOString();

  // 1. Tables Seed (Clean base schema: id, data, version, updated_at, deleted_at)
  const { data: existingTables } = await client.from('tables').select('id').is('deleted_at', null);
  const existingTableIds = new Set((existingTables || []).map((t) => t.id));
  const newTables = STARTER_TABLES.filter((t) => !existingTableIds.has(t.id)).map((t) => ({
    id: t.id,
    data: t,
    version: 1,
    updated_at: now,
    deleted_at: null,
  }));

  let tablesInserted = 0;
  if (newTables.length > 0) {
    const { error: tblErr } = await client.from('tables').upsert(newTables);
    if (!tblErr) tablesInserted = newTables.length;
    else console.warn('[Seed] Tables upsert error:', tblErr.message);
  }
  console.log(`[Seed] Tables seeded: ${tablesInserted} new (total: ${existingTableIds.size + tablesInserted})`);

  // 2. Menu Seed
  const { data: existingMenu } = await client.from('menu').select('id').is('deleted_at', null);
  const existingMenuIds = new Set((existingMenu || []).map((m) => m.id));
  const newMenu = STARTER_MENU.filter((m) => !existingMenuIds.has(m.id)).map((m) => ({
    id: m.id,
    data: m,
    version: 1,
    updated_at: now,
    deleted_at: null,
  }));

  let menuInserted = 0;
  if (newMenu.length > 0) {
    const { error: menuErr } = await client.from('menu').upsert(newMenu);
    if (!menuErr) menuInserted = newMenu.length;
    else console.warn('[Seed] Menu upsert error:', menuErr.message);
  }
  console.log(`[Seed] Menu items seeded: ${menuInserted} new (total: ${existingMenuIds.size + menuInserted})`);

  // 3. Stock Seed
  const { data: existingStock } = await client.from('stock').select('id').is('deleted_at', null);
  const existingStockIds = new Set((existingStock || []).map((s) => s.id));
  const newStock = STARTER_STOCK.filter((s) => !existingStockIds.has(s.id)).map((s) => ({
    id: stkId(s.id),
    data: { ...s, lastUpdated: now },
    version: 1,
    updated_at: now,
    deleted_at: null,
  }));

  function stkId(id: string) { return id; }

  let stockInserted = 0;
  if (newStock.length > 0) {
    const { error: stkErr } = await client.from('stock').upsert(newStock);
    if (!stkErr) stockInserted = newStock.length;
    else console.warn('[Seed] Stock upsert error:', stkErr.message);
  }
  console.log(`[Seed] Stock items seeded: ${stockInserted} new (total: ${existingStockIds.size + stockInserted})`);

  // 4. Staff Seed (Admin, Waiter, Kitchen, Cashier)
  const defaultStaff = [
    {
      id: 'emp-emp101',
      employeeId: 'EMP-101',
      name: process.env.BOOTSTRAP_ADMIN_NAME || 'Admin',
      role: 'admin',
      password: process.env.BOOTSTRAP_ADMIN_PASSWORD || 'admin@101',
      phone: '9876543210',
      authorized: true,
    },
    {
      id: 'emp-emp102',
      employeeId: 'EMP-102',
      name: 'Waiter Ramesh',
      role: 'waiter',
      password: 'waiter@102',
      phone: '9876543211',
      authorized: true,
    },
    {
      id: 'emp-emp103',
      employeeId: 'EMP-103',
      name: 'Chef Murugan',
      role: 'kitchen',
      password: 'kitchen@103',
      phone: '9876543212',
      authorized: true,
    },
    {
      id: 'emp-emp104',
      employeeId: 'EMP-104',
      name: 'Cashier Priya',
      role: 'cashier',
      password: 'cashier@104',
      phone: '9876543213',
      authorized: true,
    },
  ];

  const { data: existingStaff } = await client.from('staff').select('id, data').is('deleted_at', null);
  const staffEmpIds = new Set((existingStaff || []).map((s) => s.data?.employeeId?.toUpperCase()));
  let staffInserted = 0;

  for (const stf of defaultStaff) {
    if (!staffEmpIds.has(stf.employeeId.toUpperCase())) {
      const hashedPassword = await hashPassword(stf.password);
      const { error: stfErr } = await client.from('staff').insert({
        id: stf.id,
        data: {
          ...stf,
          password: hashedPassword,
          active: true,
          createdAt: now,
          authorizedAt: now,
        },
        version: 1,
        updated_at: now,
        deleted_at: null,
      });
      if (!stfErr) staffInserted++;
    }
  }
  console.log(`[Seed] Staff accounts seeded: ${staffInserted} new (total: ${staffEmpIds.size + staffInserted})`);

  // 5. Settings Seed
  const { data: existingSettings } = await client.from('settings').select('id').eq('id', 'main');
  if (!existingSettings || existingSettings.length === 0) {
    await client.from('settings').insert({
      id: 'main',
      data: IN_CODE_DEFAULT_SETTINGS,
      version: 1,
      updated_at: now,
      deleted_at: null,
    });
    console.log('[Seed] Settings row created.');
  }

  console.log('[Seed] Seeding completed successfully!');
  return {
    tablesInserted,
    menuInserted,
    stockInserted,
    staffInserted,
  };
}

// Execute when invoked directly
if (process.argv[1] && process.argv[1].endsWith('seed.ts')) {
  runFullSeed()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[Seed Error]', err);
      process.exit(1);
    });
}
