import { Table, MenuItem, StockItem, User, RestaurantSettings, Order, Bill, ActivityLog, Payment, StockConsumption, OrderCancellation } from '../types';

export const DEFAULT_MENU_CATEGORIES = [
  'Main Course',
  'Starters',
  'Beverages',
  'Desserts',
  'Breads',
  'Biryani',
  'Snacks',
  'Soups',
];

export const INITIAL_SETTINGS: RestaurantSettings = {
  restaurantName: 'Vaa Nanba Restaurant',
  tagline: 'Good Food • Happy People',
  address: '42, Park View Avenue, Connaught Place, New Delhi - 110001',
  phone: '+91 98765 43210',
  gstin: '07AAAAA0000A1Z5',
  gstPercent: 5,
  currency: '₹',
  upiId: 'vaananba@okaxis',
  upiName: 'Vaa Nanba Restaurant',
  receiptFooter: 'Thank you for dining with us! Visit again for good food & happy moments.',
  autoDeductStock: true,
  soundAlerts: true,
  discountAuthorizers: [
    'Owner / Proprietor',
    'General Manager',
    'Restaurant Manager',
    'Senior Admin',
    'Partner',
  ],
  menuCategories: DEFAULT_MENU_CATEGORIES,
};

// Initial staff team with accounts for Admin, Cashier, Kitchen, and Waiters
export const INITIAL_STAFF: User[] = [
  {
    id: 'user-admin-1',
    name: 'Admin Manager',
    role: 'admin',
    employeeId: 'EMP-401',
    password: 'password123',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=150&q=80',
    phone: '+91 98444 55667',
    active: true,
    authorized: true,
  },
  {
    id: 'user-cashier-1',
    name: 'Riya',
    role: 'cashier',
    employeeId: 'EMP-301',
    password: 'password123',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80',
    phone: '+91 98333 44556',
    active: true,
    authorized: true,
  },
  {
    id: 'user-kitchen-1',
    name: 'Chef Suresh',
    role: 'kitchen',
    employeeId: 'EMP-201',
    password: 'password123',
    avatar: 'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&w=150&q=80',
    phone: '+91 98222 33445',
    active: true,
    authorized: true,
  },
  {
    id: 'user-waiter-1',
    name: 'Ravi',
    role: 'waiter',
    employeeId: 'EMP-101',
    password: 'password123',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
    phone: '+91 98111 22334',
    active: true,
    authorized: true,
  },
  {
    id: 'user-waiter-2',
    name: 'Arun',
    role: 'waiter',
    employeeId: 'EMP-102',
    password: 'password123',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
    phone: '+91 98111 22335',
    active: true,
    authorized: true,
  },
  {
    id: 'user-waiter-3',
    name: 'Meera',
    role: 'waiter',
    employeeId: 'EMP-103',
    password: 'password123',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80',
    phone: '+91 98111 22336',
    active: true,
    authorized: true,
  },
];

export const INITIAL_ORDERS: Order[] = [];
export const INITIAL_BILLS: Bill[] = [];
export const INITIAL_PAYMENTS: Payment[] = [];
export const INITIAL_ACTIVITIES: ActivityLog[] = [];

// Restaurant tables with shapes, max guest limits, and sections
export const INITIAL_TABLES: Table[] = [
  { id: 'table-1', number: 1, name: 'Table 1', capacity: 4, maxCapacity: 4, shape: 'square', section: 'Main Hall', currentGuests: 0, status: 'Empty' },
  { id: 'table-2', number: 2, name: 'Table 2', capacity: 2, maxCapacity: 2, shape: 'round', section: 'Main Hall', currentGuests: 0, status: 'Empty' },
  { id: 'table-3', number: 3, name: 'Table 3', capacity: 4, maxCapacity: 4, shape: 'square', section: 'Main Hall', currentGuests: 0, status: 'Empty' },
  { id: 'table-4', number: 4, name: 'Table 4', capacity: 6, maxCapacity: 6, shape: 'rectangle', section: 'AC Section', currentGuests: 0, status: 'Empty' },
  { id: 'table-5', number: 5, name: 'Table 5', capacity: 2, maxCapacity: 2, shape: 'round', section: 'AC Section', currentGuests: 0, status: 'Empty' },
  { id: 'table-6', number: 6, name: 'Table 6', capacity: 8, maxCapacity: 8, shape: 'long', section: 'Family Lounge', currentGuests: 0, status: 'Empty' },
  { id: 'table-7', number: 7, name: 'Table 7', capacity: 4, maxCapacity: 4, shape: 'booth', section: 'Family Lounge', currentGuests: 0, status: 'Empty' },
  { id: 'table-8', number: 8, name: 'Table 8', capacity: 2, maxCapacity: 2, shape: 'round', section: 'Balcony', currentGuests: 0, status: 'Empty' },
  { id: 'table-9', number: 9, name: 'Table 9', capacity: 10, maxCapacity: 10, shape: 'long', section: 'Banquet Hall', currentGuests: 0, status: 'Empty' },
  { id: 'table-10', number: 10, name: 'Table 10', capacity: 4, maxCapacity: 4, shape: 'booth', section: 'Main Hall', currentGuests: 0, status: 'Empty' },
  { id: 'table-11', number: 11, name: 'Table 11', capacity: 6, maxCapacity: 6, shape: 'rectangle', section: 'AC Section', currentGuests: 0, status: 'Empty' },
  { id: 'table-12', number: 12, name: 'Table 12', capacity: 12, maxCapacity: 12, shape: 'long', section: 'Banquet Hall', currentGuests: 0, status: 'Empty' },
];

export const STARTER_MENU_ITEMS: MenuItem[] = [
  {
    id: 'menu-1',
    name: 'Special Chicken Biryani',
    description: 'Fragrant basmati rice layered with spiced chicken, fried onions, and fresh mint',
    price: 240,
    category: 'Biryani',
    available: true,
    isVeg: false,
    image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'menu-2',
    name: 'Paneer Butter Masala',
    description: 'Cottage cheese cubes simmered in a rich tomato, butter, and cashew gravy',
    price: 210,
    category: 'Main Course',
    available: true,
    isVeg: true,
    image: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'menu-3',
    name: 'Butter Chicken',
    description: 'Tender tandoori chicken cooked in creamy makhani gravy',
    price: 260,
    category: 'Main Course',
    available: true,
    isVeg: false,
    image: 'https://images.unsplash.com/photo-1588166524941-3bf61a9c41db?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'menu-4',
    name: 'Tandoori Chicken Tikka',
    description: 'Boneless chicken marinated in yogurt and aromatic spices, grilled in tandoor',
    price: 190,
    category: 'Starters',
    available: true,
    isVeg: false,
    image: 'https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'menu-5',
    name: 'Crispy Paneer Tikka',
    description: 'Char-grilled cottage cheese cubes with bell peppers and onions',
    price: 170,
    category: 'Starters',
    available: true,
    isVeg: true,
    image: 'https://images.unsplash.com/photo-1567184109-7756f7e44a4e?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'menu-6',
    name: 'Garlic Butter Naan',
    description: 'Clay-oven baked leavened bread brushed with garlic butter',
    price: 45,
    category: 'Breads',
    available: true,
    isVeg: true,
    image: 'https://images.unsplash.com/photo-1626074353765-517a681e40be?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'menu-7',
    name: 'Fresh Mango Lassi',
    description: 'Chilled sweet yogurt smoothie blended with ripe Alphonso mangoes',
    price: 70,
    category: 'Beverages',
    available: true,
    isVeg: true,
    image: 'https://images.unsplash.com/photo-1546173159-315724a31696?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'menu-8',
    name: 'Warm Gulab Jamun (2 Pcs)',
    description: 'Soft milk-solid dumplings soaked in rose and cardamom sugar syrup',
    price: 60,
    category: 'Desserts',
    available: true,
    isVeg: true,
    image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=400&q=80',
  },
];

export const STARTER_STOCK_ITEMS: StockItem[] = [
  { id: 'stock-1', name: 'Basmati Rice', category: 'Grains', quantity: 45, unit: 'kg', alertLevel: 15, unitPrice: 85, lastUpdated: new Date().toISOString() },
  { id: 'stock-2', name: 'Chicken (Fresh)', category: 'Meat', quantity: 18, unit: 'kg', alertLevel: 10, unitPrice: 180, lastUpdated: new Date().toISOString() },
  { id: 'stock-3', name: 'Paneer (Cottage Cheese)', category: 'Dairy', quantity: 10, unit: 'kg', alertLevel: 5, unitPrice: 240, lastUpdated: new Date().toISOString() },
  { id: 'stock-4', name: 'Butter', category: 'Dairy', quantity: 12, unit: 'kg', alertLevel: 4, unitPrice: 420, lastUpdated: new Date().toISOString() },
  { id: 'stock-5', name: 'Cooking Oil', category: 'Others', quantity: 30, unit: 'L', alertLevel: 10, unitPrice: 135, lastUpdated: new Date().toISOString() },
  { id: 'stock-6', name: 'Tomatoes', category: 'Vegetables', quantity: 16, unit: 'kg', alertLevel: 10, unitPrice: 35, lastUpdated: new Date().toISOString() },
  { id: 'stock-7', name: 'Onions', category: 'Vegetables', quantity: 28, unit: 'kg', alertLevel: 10, unitPrice: 30, lastUpdated: new Date().toISOString() },
  { id: 'stock-8', name: 'Spices & Garam Masala', category: 'Spices', quantity: 8, unit: 'kg', alertLevel: 3, unitPrice: 350, lastUpdated: new Date().toISOString() },
];

export const INITIAL_CONSUMPTIONS: StockConsumption[] = [];
export const INITIAL_CANCELLATIONS: OrderCancellation[] = [];
export const INITIAL_MENU: MenuItem[] = STARTER_MENU_ITEMS;
export const INITIAL_STOCK: StockItem[] = STARTER_STOCK_ITEMS;
