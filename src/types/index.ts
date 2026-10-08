export type UserRole = 'waiter' | 'kitchen' | 'cashier' | 'admin';

export interface User {
  id: string;
  name: string;
  role: UserRole;
  employeeId: string;
  password?: string;
  avatar?: string;
  phone?: string;
  active: boolean;
  authorized?: boolean; // Daily shift authorization granted by Admin
  authorizedAt?: string;
  lastLoginAt?: string;
  lastLogoutAt?: string;
  version?: number;
  updatedAt?: string;
}

export type TableStatus = 'Empty' | 'Active' | 'Pending' | 'Occupied'; // 'Pending' means Customer Finished / Bill Pending

export type TableShape = 'rectangle' | 'square' | 'round' | 'long' | 'booth';

export interface TableParty {
  id: string;
  partyNumber?: number;
  partyName: string;
  name?: string; // Alias for partyName
  guests: number;
  guestCount?: number;
  customerName?: string;
  customerPhone?: string;
  billId?: string;
  status?: 'Active' | 'Pending';
  seatedAt: string;
}

export interface Table {
  id: string;
  number: number;
  name: string;
  capacity: number; // Max guest count
  maxCapacity?: number; // Alias for capacity
  shape?: TableShape;
  section?: string; // e.g. "Main Hall", "AC Room", "Outdoor", "Terrace"
  currentGuests: number;
  status: TableStatus;
  currentBillId?: string;
  parties?: TableParty[];
  assignedWaiterId?: string;
  customerName?: string;
  customerPhone?: string;
  version?: number;
  updatedAt?: string;
}

export type MenuCategory = string;

export interface RecipeIngredient {
  stockItemId: string;
  quantity: number; // amount used per item
}

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  price: number;
  costPrice?: number;
  image?: string;
  isVeg?: boolean;
  available: boolean;
  description?: string;
  variant?: string; // e.g. "Regular", "Large"
  variants?: string[];
  preparationTime?: string;
  recipe?: RecipeIngredient[];
  version?: number;
  updatedAt?: string;
}

export interface CartItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
  variant?: string;
  instructions?: string;
}

export type OrderStatus = 'Pending' | 'Preparing' | 'Ready' | 'Delivered' | 'Cancelled';

export interface OrderItem {
  id?: string;
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
  variant?: string;
  instructions?: string;
  status?: OrderStatus; // Per-item readiness: 'Pending' | 'Preparing' | 'Ready' | 'Delivered'
  placedAt?: string;
  cookingStartedAt?: string;
  readyAt?: string;
  deliveredAt?: string;
  round?: number;
}

export interface Order {
  id: string;
  orderNumber: number; // e.g. 1023
  billId?: string;
  tableId: string;
  tableName: string;
  partyId?: string;
  partyName?: string;
  customerName?: string;
  customerPhone?: string;
  items: OrderItem[];
  instructions?: string;
  status: OrderStatus;
  total?: number;
  totalAmount?: number;
  stockDeducted?: boolean;
  createdBy: string; // Waiter Name or ID
  createdAt: string; // ISO string
  cookingStartedAt?: string; // When kitchen started prep
  readyAt?: string; // When kitchen marked ready
  deliveredAt?: string; // When waiter served / delivered to table
  updatedAt?: string;
  version?: number;
}

export interface StaffShiftLog {
  id: string;
  userId: string;
  userName: string;
  employeeId: string;
  role: UserRole;
  loginTime: string;
  logoutTime?: string;
  durationMinutes?: number;
  date: string; // YYYY-MM-DD
}

export type PaymentMode = 'Cash' | 'UPI' | 'Cash & UPI' | 'Split' | 'Card';

export interface Bill {
  id: string;
  billNumber?: string;
  tableId: string;
  tableName: string;
  partyId?: string;
  partyName?: string;
  customerName?: string;
  customerPhone?: string;
  orderIds?: string[];
  items?: any[];
  subtotal: number;
  discountType?: 'flat' | 'percentage';
  discountValue?: number;
  discountAmount: number;
  discountAuthorizedBy?: string; // Name of Admin/Owner who authorized the discount
  discountReason?: string;
  taxPercent: number;
  taxAmount: number;
  total: number;
  paymentMode?: PaymentMode;
  splitCashAmount?: number;
  splitUpiAmount?: number;
  status: 'Open' | 'Paid';
  paidAt?: string;
  createdAt?: string;
  cashierName?: string;
  notes?: string;
  whatsappSent?: boolean;
  whatsAppSent?: boolean;
  version?: number;
  updatedAt?: string;
}

export type StockCategory =
  | 'Vegetables'
  | 'Meat'
  | 'Dairy'
  | 'Grains'
  | 'Spices'
  | 'Others'
  | 'Meat & Poultry'
  | 'Grains & Rice'
  | 'Oils & Spices'
  | string;

export interface StockItem {
  id: string;
  name: string;
  category: StockCategory;
  quantity: number;
  unit: string; // 'kg' | 'liter' | 'packet' | 'g' | 'L' | 'ml' | 'pcs' | or custom unit
  alertLevel: number;
  unitPrice?: number; // Purchase price per unit in INR
  image?: string;
  lastUpdated: string;
  version?: number;
  updatedAt?: string;
}

export interface Payment {
  id: string;
  billId: string;
  billNumber?: string;
  tableId?: string;
  tableName?: string;
  customerName?: string;
  customerPhone?: string;
  amount: number;
  paymentMode: PaymentMode;
  cashReceived?: number;
  cashChange?: number;
  upiTxnId?: string;
  splitCashAmount?: number;
  splitUpiAmount?: number;
  discountAmount?: number;
  discountAuthorizedBy?: string;
  discountReason?: string;
  timestamp: string;
  cashierName?: string;
  version?: number;
  updatedAt?: string;
}

export interface CancelledItem {
  menuItemId: string;
  name: string;
  quantity: number;
  price: number;
  variant?: string;
}

export interface OrderCancellation {
  id: string;
  orderId: string;
  orderNumber: number;
  billId?: string;
  tableId: string;
  tableName: string;
  cancelledBy: string; // Cashier who cancelled
  cancelledAt: string; // ISO timestamp
  reason: string;
  notes?: string;
  items?: any[];
  totalAmount: number;
  type?: 'full_order' | 'specific_items';
  version?: number;
  updatedAt?: string;
}

export interface Expense {
  id: string;
  title: string;
  category:
    | 'Stock / Ingredients'
    | 'Kitchen Gas & Fuel'
    | 'Staff Wages'
    | 'Rent & Utilities'
    | 'Maintenance'
    | 'Marketing'
    | 'Miscellaneous';
  amount: number;
  paymentMode: 'Cash' | 'UPI' | 'Bank Transfer';
  date: string;
  recordedBy: string;
  notes?: string;
  stockItemId?: string;
  version?: number;
  updatedAt?: string;
}

export type ConsumptionReason =
  | 'Kitchen Cooking'
  | 'Prep & Wastage'
  | 'Spoilage / Expired'
  | 'Staff Meal'
  | 'Customer Tasting'
  | 'Inventory Audit'
  | 'Other';

export interface StockConsumption {
  id: string;
  stockItemId: string;
  stockItemName: string;
  quantityUsed: number;
  unit: string;
  reason: ConsumptionReason;
  notes?: string;
  timestamp: string;
  recordedBy: string;
  version?: number;
  updatedAt?: string;
}

export interface RestockRecord {
  id: string;
  stockItemId: string;
  stockItemName: string;
  quantityAdded: number;
  unit: string;
  unitPrice?: number;
  unitCost?: number;
  totalCost: number;
  supplier?: string;
  timestamp: string;
  performedBy?: string;
  loggedBy?: string;
  version?: number;
  updatedAt?: string;
}

export interface ActivityLog {
  id: string;
  type:
    | 'order_received'
    | 'order_status'
    | 'order_cancelled'
    | 'discount_applied'
    | 'stock_updated'
    | 'stock_restocked'
    | 'stock_used'
    | 'menu_updated'
    | 'staff_login'
    | 'payment_received'
    | 'table_seated'
    | 'table_finished'
    | 'bill_whatsapp_sent'
    | 'expense_added';
  title: string;
  description: string;
  timestamp: string;
  iconType: 'order' | 'stock' | 'menu' | 'staff' | 'payment' | 'table' | 'whatsapp';
  version?: number;
  updatedAt?: string;
}

export interface RestaurantSettings {
  restaurantName: string;
  tagline: string;
  address: string;
  phone: string;
  gstin: string;
  gstPercent: number;
  isGstEnabled?: boolean;
  taxEnabled?: boolean;
  taxPercent?: number;
  currency: string;
  upiId: string;
  upiName: string;
  receiptFooter: string;
  autoDeductStock: boolean;
  soundAlerts: boolean;
  logoUrl?: string;
  upiQrImage?: string;
  discountAuthorizers?: string[];
  menuCategories?: string[];
  version?: number;
  updatedAt?: string;
}
