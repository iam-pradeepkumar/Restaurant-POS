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
  isGstEnabled: true,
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
export const INITIAL_TABLES: Table[] = [];

export const STARTER_MENU_ITEMS: MenuItem[] = [];

export const STARTER_STOCK_ITEMS: StockItem[] = [];

export const INITIAL_CONSUMPTIONS: StockConsumption[] = [];
export const INITIAL_CANCELLATIONS: OrderCancellation[] = [];
export const INITIAL_MENU: MenuItem[] = [];
export const INITIAL_STOCK: StockItem[] = [];
