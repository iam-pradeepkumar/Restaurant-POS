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
  gstin: '',
  gstPercent: 0,
  isGstEnabled: false,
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
    avatar: '',
    phone: '+91 98444 55667',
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

export const STARTER_MENU_ITEMS: MenuItem[] = [
  {
    id: 'm-1',
    name: 'Paneer Butter Masala',
    category: 'Main Course',
    price: 240,
    isVeg: true,
    available: true,
    description: 'Rich and creamy tomato gravy with soft paneer cubes',
    image: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=400&q=80',
    variant: 'Regular',
  },
  {
    id: 'm-2',
    name: 'Chicken Biryani',
    category: 'Biryani',
    price: 280,
    isVeg: false,
    available: true,
    description: 'Aromatic basmati rice cooked with tender spiced chicken',
    image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=400&q=80',
    variant: 'Regular',
  },
  {
    id: 'm-3',
    name: 'Veg Fried Rice',
    category: 'Main Course',
    price: 180,
    isVeg: true,
    available: true,
    description: 'Tossed wok rice with fresh vegetables and soy sauce',
    image: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=400&q=80',
    variant: 'Regular',
  },
  {
    id: 'm-4',
    name: 'Butter Naan',
    category: 'Breads',
    price: 45,
    isVeg: true,
    available: true,
    description: 'Soft tandoori flatbread brushed with butter',
    image: 'https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?auto=format&fit=crop&w=400&q=80',
    variant: 'Regular',
  },
  {
    id: 'm-5',
    name: 'Fresh Lime Soda',
    category: 'Beverages',
    price: 70,
    isVeg: true,
    available: true,
    description: 'Refreshing sparkling lime drink',
    image: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=400&q=80',
    variant: 'Sweet',
  },
  {
    id: 'm-6',
    name: 'Gulab Jamun (2 pcs)',
    category: 'Desserts',
    price: 90,
    isVeg: true,
    available: true,
    description: 'Deep-fried milk dumplings soaked in rose sugar syrup',
    image: 'https://images.unsplash.com/photo-1541781774459-bb2af2f05b55?auto=format&fit=crop&w=400&q=80',
    variant: 'Standard',
  },
];

export const STARTER_STOCK_ITEMS: StockItem[] = [
  { id: 's-1', name: 'Paneer', category: 'Dairy', quantity: 15, unit: 'kg', alertLevel: 3, unitPrice: 320, lastUpdated: new Date().toISOString() },
  { id: 's-2', name: 'Chicken', category: 'Meat', quantity: 25, unit: 'kg', alertLevel: 5, unitPrice: 240, lastUpdated: new Date().toISOString() },
  { id: 's-3', name: 'Basmati Rice', category: 'Grains', quantity: 50, unit: 'kg', alertLevel: 10, unitPrice: 90, lastUpdated: new Date().toISOString() },
  { id: 's-4', name: 'Refined Oil', category: 'Spices', quantity: 20, unit: 'L', alertLevel: 4, unitPrice: 140, lastUpdated: new Date().toISOString() },
  { id: 's-5', name: 'Onions', category: 'Vegetables', quantity: 40, unit: 'kg', alertLevel: 8, unitPrice: 30, lastUpdated: new Date().toISOString() },
  { id: 's-6', name: 'Tomatoes', category: 'Vegetables', quantity: 30, unit: 'kg', alertLevel: 6, unitPrice: 35, lastUpdated: new Date().toISOString() },
];

export const INITIAL_CONSUMPTIONS: StockConsumption[] = [];
export const INITIAL_CANCELLATIONS: OrderCancellation[] = [];
export const INITIAL_MENU: MenuItem[] = [];
export const INITIAL_STOCK: StockItem[] = [];
