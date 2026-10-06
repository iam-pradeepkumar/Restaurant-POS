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
    avatar: '',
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
    avatar: '',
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
    avatar: '',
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
    avatar: '',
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
    avatar: '',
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
    avatar: '',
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

export const STARTER_MENU_ITEMS: MenuItem[] = [];

export const STARTER_STOCK_ITEMS: StockItem[] = [];

export const INITIAL_CONSUMPTIONS: StockConsumption[] = [];
export const INITIAL_CANCELLATIONS: OrderCancellation[] = [];
export const INITIAL_MENU: MenuItem[] = [];
export const INITIAL_STOCK: StockItem[] = [];
