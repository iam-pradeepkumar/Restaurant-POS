import { Table, MenuItem, StockItem, User, RestaurantSettings, Order, Bill, ActivityLog, Payment, StockConsumption, OrderCancellation } from '../types';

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
};

export const INITIAL_STAFF: User[] = [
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
    id: 'user-admin-1',
    name: 'Priya Sharma',
    role: 'admin',
    employeeId: 'EMP-401',
    password: 'password123',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=150&q=80',
    phone: '+91 98444 55667',
    active: true,
    authorized: true,
  },
];

// Clean ready slate for testing: dishes and stock loaded and ready, orders and bills completely empty
export const INITIAL_ORDERS: Order[] = [];

export const INITIAL_BILLS: Bill[] = [];

export const INITIAL_PAYMENTS: Payment[] = [];

export const INITIAL_ACTIVITIES: ActivityLog[] = [
  {
    id: 'act-init-1',
    type: 'staff_login',
    title: 'POS System Ready',
    description: 'Vaa Nanba Restaurant POS initialized',
    timestamp: new Date().toISOString(),
    iconType: 'staff',
  },
];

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

// Optional starter dishes for 1-click loading if the user wants ready items
export const STARTER_MENU_ITEMS: MenuItem[] = [
  {
    id: 'menu-1',
    name: 'Chicken Biryani',
    category: 'Main Course',
    price: 180,
    image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=400&q=80',
    isVeg: false,
    available: true,
    description: 'Fragrant basmati rice cooked with succulent chicken and aromatic whole spices.',
    variant: 'Regular',
    recipe: [
      { stockItemId: 'stock-3', quantity: 0.25 },
      { stockItemId: 'stock-5', quantity: 0.2 },
      { stockItemId: 'stock-2', quantity: 0.1 },
    ],
  },
  {
    id: 'menu-2',
    name: 'Paneer Tikka',
    category: 'Starters',
    price: 160,
    image: 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=400&q=80',
    isVeg: true,
    available: true,
    description: 'Char-grilled cottage cheese cubes marinated in yogurt, tandoori masala, and bell peppers.',
    variant: 'Starter',
    recipe: [
      { stockItemId: 'stock-4', quantity: 0.2 },
      { stockItemId: 'stock-2', quantity: 0.05 },
    ],
  },
  {
    id: 'menu-3',
    name: 'Masala Coke',
    category: 'Beverages',
    price: 50,
    image: 'https://images.unsplash.com/photo-1554866585-cd94860890b7?auto=format&fit=crop&w=400&q=80',
    isVeg: true,
    available: true,
    description: 'Chilled cola spiced with roasted cumin, chaat masala, and a splash of lime juice.',
    variant: 'Regular',
  },
  {
    id: 'menu-4',
    name: 'Lemon Juice',
    category: 'Beverages',
    price: 60,
    image: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=400&q=80',
    isVeg: true,
    available: true,
    description: 'Freshly squeezed lemon juice with mint leaves, chilled rock salt, and sugar syrup.',
    variant: 'Regular',
  },
  {
    id: 'menu-5',
    name: 'Veg Fried Rice',
    category: 'Main Course',
    price: 120,
    image: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=400&q=80',
    isVeg: true,
    available: true,
    description: 'Wok-tossed basmati rice with crunchy seasonal vegetables, spring onions, and soy glaze.',
    variant: 'Regular',
    recipe: [
      { stockItemId: 'stock-5', quantity: 0.2 },
      { stockItemId: 'stock-1', quantity: 0.05 },
    ],
  },
  {
    id: 'menu-6',
    name: 'Butter Chicken',
    category: 'Main Course',
    price: 220,
    image: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=400&q=80',
    isVeg: false,
    available: true,
    description: 'Tender chicken simmered in rich creamy tomato, cashew butter gravy, finished with fenugreek.',
    variant: 'Regular',
    recipe: [
      { stockItemId: 'stock-3', quantity: 0.25 },
      { stockItemId: 'stock-1', quantity: 0.15 },
    ],
  },
  {
    id: 'menu-7',
    name: 'Dal Makhani',
    category: 'Main Course',
    price: 150,
    image: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=400&q=80',
    isVeg: true,
    available: true,
    description: 'Slow-cooked whole black lentils and kidney beans enriched with dairy butter and cream.',
    variant: 'Regular',
  },
  {
    id: 'menu-8',
    name: 'Garlic Naan',
    category: 'Breads',
    price: 45,
    image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=400&q=80',
    isVeg: true,
    available: true,
    description: 'Crisp, pillowy tandoori flatbread topped with minced garlic, coriander, and melted butter.',
    variant: 'Piece',
  },
  {
    id: 'menu-9',
    name: 'Gulab Jamun (2 Pcs)',
    category: 'Desserts',
    price: 80,
    image: 'https://images.unsplash.com/photo-1593701478542-a8c62b3226db?auto=format&fit=crop&w=400&q=80',
    isVeg: true,
    available: true,
    description: 'Warm milk dumplings soaked in cardamom and saffron infused sugar syrup.',
    variant: '2 Pcs',
  },
];

// Optional starter stock ingredients for 1-click loading
export const STARTER_STOCK_ITEMS: StockItem[] = [
  {
    id: 'stock-1',
    name: 'Tomato',
    category: 'Vegetables',
    quantity: 12,
    unit: 'kg',
    alertLevel: 5,
    unitPrice: 40,
    image: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=200&q=80',
    lastUpdated: new Date().toISOString(),
  },
  {
    id: 'stock-2',
    name: 'Onion',
    category: 'Vegetables',
    quantity: 15,
    unit: 'kg',
    alertLevel: 5,
    unitPrice: 35,
    image: 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?auto=format&fit=crop&w=200&q=80',
    lastUpdated: new Date().toISOString(),
  },
  {
    id: 'stock-3',
    name: 'Chicken',
    category: 'Meat',
    quantity: 8,
    unit: 'kg',
    alertLevel: 4,
    unitPrice: 220,
    image: 'https://images.unsplash.com/photo-1604503468506-a8da13d82791?auto=format&fit=crop&w=200&q=80',
    lastUpdated: new Date().toISOString(),
  },
  {
    id: 'stock-4',
    name: 'Paneer',
    category: 'Dairy',
    quantity: 6,
    unit: 'kg',
    alertLevel: 3,
    unitPrice: 320,
    image: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=200&q=80',
    lastUpdated: new Date().toISOString(),
  },
  {
    id: 'stock-5',
    name: 'Rice',
    category: 'Grains',
    quantity: 20,
    unit: 'kg',
    alertLevel: 8,
    unitPrice: 85,
    image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=200&q=80',
    lastUpdated: new Date().toISOString(),
  },
];

export const INITIAL_CONSUMPTIONS: StockConsumption[] = [];

export const INITIAL_CANCELLATIONS: OrderCancellation[] = [];

export const INITIAL_MENU: MenuItem[] = STARTER_MENU_ITEMS;

export const INITIAL_STOCK: StockItem[] = STARTER_STOCK_ITEMS;

