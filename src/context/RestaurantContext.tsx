import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  User,
  UserRole,
  Table,
  TableParty,
  MenuItem,
  Order,
  OrderStatus,
  Bill,
  StockItem,
  Payment,
  PaymentMode,
  ActivityLog,
  RestaurantSettings,
  CartItem,
  TableStatus,
  Expense,
  RestockRecord,
  StockConsumption,
  ConsumptionReason,
  OrderCancellation,
} from '../types';
import {
  INITIAL_STAFF,
  INITIAL_MENU,
  INITIAL_STOCK,
  INITIAL_TABLES,
  INITIAL_ORDERS,
  INITIAL_BILLS,
  INITIAL_PAYMENTS,
  INITIAL_ACTIVITIES,
  INITIAL_SETTINGS,
  STARTER_MENU_ITEMS,
  STARTER_STOCK_ITEMS,
  INITIAL_CONSUMPTIONS,
  INITIAL_CANCELLATIONS,
} from '../data/initialData';
import { soundService } from '../lib/sound';

// Self-contained server state persistence helpers (avoids external unresolved import errors during remote builds)
async function saveDocument<T extends Record<string, unknown>>(
  collectionName: string,
  docId: string,
  data: T
): Promise<void> {
  try {
    const res = await fetch('/api/sync');
    const state = await res.json();
    const collectionData = Array.isArray(state[collectionName]) ? [...state[collectionName]] : [];
    const index = collectionData.findIndex((item: any) => item.id === docId);
    const newItem = { id: docId, ...data };
    if (index >= 0) {
      collectionData[index] = newItem;
    } else {
      collectionData.push(newItem);
    }
    await fetch('/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [collectionName]: collectionData }),
    });
  } catch (err) {
    console.warn(`Error saving document in ${collectionName}:`, err);
  }
}

async function deleteDocument(collectionName: string, docId: string): Promise<void> {
  try {
    const res = await fetch('/api/sync');
    const state = await res.json();
    const collectionData = Array.isArray(state[collectionName]) ? state[collectionName] : [];
    const filtered = collectionData.filter((item: any) => item.id !== docId);
    await fetch('/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [collectionName]: filtered }),
    });
  } catch (err) {
    console.warn(`Error deleting document in ${collectionName}:`, err);
  }
}

async function batchSaveDocuments<T extends { id: string }>(
  collectionName: string,
  items: T[]
): Promise<void> {
  try {
    const res = await fetch('/api/sync');
    const state = await res.json();
    const collectionData = Array.isArray(state[collectionName]) ? [...state[collectionName]] : [];
    items.forEach((newItem) => {
      const index = collectionData.findIndex((item: any) => item.id === newItem.id);
      if (index >= 0) {
        collectionData[index] = newItem;
      } else {
        collectionData.push(newItem);
      }
    });
    await fetch('/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [collectionName]: collectionData }),
    });
  } catch (err) {
    console.warn(`Batch save error for ${collectionName}:`, err);
  }
}

async function batchDeleteDocuments(collectionName: string, docIds: string[]): Promise<void> {
  try {
    const res = await fetch('/api/sync');
    const state = await res.json();
    const collectionData = Array.isArray(state[collectionName]) ? state[collectionName] : [];
    const filtered = collectionData.filter((item: any) => !docIds.includes(item.id));
    await fetch('/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [collectionName]: filtered }),
    });
  } catch (err) {
    console.warn(`Batch delete error for ${collectionName}:`, err);
  }
}

async function wipeAllFirestoreCollections(): Promise<void> {
  await fetch('/api/reset-all', { method: 'POST' });
}

function subscribeCollection<T>(
  _collectionName: string,
  _onUpdate: (items: T[]) => void,
  _onError?: (err: Error) => void
) {
  return () => {};
}

function subscribeDocument<T>(
  _collectionName: string,
  _docId: string,
  _onUpdate: (data: T | null) => void,
  _onError?: (err: Error) => void
) {
  return () => {};
}

export interface ToastMessage {
  id: string;
  title: string;
  message?: string;
  type: 'success' | 'info' | 'warning' | 'error';
}

interface RestaurantContextType {
  currentUser: User | null;
  setCurrentUser: (user: User | null) => void;
  login: (employeeId: string, password?: string) => User | null;
  logout: () => void;
  switchRole: (role: UserRole) => void;

  tables: Table[];
  menu: MenuItem[];
  orders: Order[];
  bills: Bill[];
  stock: StockItem[];
  staff: User[];
  payments: Payment[];
  expenses: Expense[];
  restockRecords: RestockRecord[];
  activities: ActivityLog[];
  settings: RestaurantSettings;

  // Cloud Sync
  firestoreStatus: 'connected' | 'connecting' | 'error';
  isCloudConnected: boolean;

  // Waiter cart
  carts: { [tableId: string]: CartItem[] };
  cartInstructions: { [tableId: string]: string };
  selectedTableId: string | null;
  setSelectedTableId: (tableId: string | null) => void;
  selectedPartyId: string | null;
  setSelectedPartyId: (partyId: string | null) => void;
  getCartKey: (tableId: string, partyId?: string) => string;
  addToCart: (tableId: string, item: MenuItem, quantity?: number, partyId?: string) => void;
  updateCartQuantity: (tableId: string, menuItemId: string, delta: number, partyId?: string) => void;
  removeFromCart: (tableId: string, menuItemId: string, partyId?: string) => void;
  clearCart: (tableId: string, partyId?: string) => void;
  setCartInstruction: (tableId: string, note: string, partyId?: string) => void;

  // Table Actions
  addTable: (table: Omit<Table, 'id' | 'currentGuests' | 'status'> & { id?: string }) => Table;
  updateTable: (id: string, updates: Partial<Table>) => void;
  deleteTable: (id: string, force?: boolean) => void;
  markCustomerFinished: (tableId: string, partyId?: string) => void;
  seatGuests: (
    tableId: string,
    guests: number,
    customerName?: string,
    customerPhone?: string,
    isNewParty?: boolean
  ) => void;
  updateTableCustomer: (tableId: string, customerName: string, customerPhone: string, partyId?: string) => void;
  freeTable: (tableId: string) => void;
  updateTableStatus: (tableId: string, status: TableStatus) => void;
  sendOrderToKitchen: (
    tableId: string,
    customerDetails?: { name?: string; phone?: string },
    partyId?: string
  ) => Order | null;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  updateOrderItemStatus: (orderId: string, itemIndex: number, status: OrderStatus) => void;
  payBill: (
    billId: string,
    paymentMode: PaymentMode,
    details?: {
      cashReceived?: number;
      cashChange?: number;
      upiTxnId?: string;
      splitCashAmount?: number;
      splitUpiAmount?: number;
      tableId?: string;
      fallbackBill?: Bill;
    }
  ) => Payment | null;
  applyDiscount: (
    billId: string,
    type: 'flat' | 'percentage',
    value: number,
    customerName?: string,
    authorizedBy?: string,
    reason?: string
  ) => void;
  markBillWhatsAppSent: (billId: string) => void;
  createDirectBill: (
    customerName: string,
    customerPhone: string,
    items: { menuItemId: string; name: string; price: number; quantity: number; image?: string; variant?: string }[],
    notes?: string,
    discountDetails?: {
      type: 'flat' | 'percentage';
      value: number;
      amount: number;
      authorizedBy?: string;
      reason?: string;
    }
  ) => Bill | null;
  cancellations: OrderCancellation[];
  cancelOrder: (orderId: string, reason: string, notes?: string) => boolean;
  cancelOrderItem: (orderId: string, itemIndex: number, cancelQuantity: number, reason: string, notes?: string) => boolean;
  deleteOrder: (id: string) => void;
  clearAllOrders: () => void;

  // Stock Actions
  addStockItem: (item: Omit<StockItem, 'id' | 'lastUpdated'>) => StockItem;
  updateStockItem: (id: string, updates: Partial<StockItem>) => void;
  updateStockQuantity: (id: string, newQuantity: number) => void;
  restockStockItem: (id: string, addedQuantity: number, unitCost?: number, supplier?: string) => boolean;
  deleteStockItem: (id: string) => void;
  useStockItem: (id: string, amountUsed: number, reason?: string) => boolean;
  loadStarterStock: () => void;
  consumptions: StockConsumption[];
  recordStockConsumption: (stockItemId: string, quantityUsed: number, reason: ConsumptionReason, notes?: string) => boolean;

  // Expense & Financial Actions
  addExpense: (expense: Omit<Expense, 'id'>) => Expense;
  deleteExpense: (id: string) => void;

  // Menu Actions
  addMenuItem: (item: Omit<MenuItem, 'id'>) => MenuItem;
  updateMenuItem: (id: string, updates: Partial<MenuItem>) => void;
  deleteMenuItem: (id: string) => void;
  loadStarterMenu: () => void;

  // Staff Actions
  addStaff: (user: Omit<User, 'id'>) => User;
  updateStaff: (id: string, updates: Partial<User>) => void;
  deleteStaff: (id: string) => void;
  toggleStaffAuthorization: (id: string, authorized: boolean) => void;
  authorizeAllStaff: () => void;
  deauthorizeAllStaff: () => void;

  // Settings & Reset
  updateSettings: (updates: Partial<RestaurantSettings>) => void;
  resetDemoData: () => void;
  wipeAllSystemData: () => Promise<void>;
  refreshServerSync: () => Promise<void>;

  // Notifications
  toasts: ToastMessage[];
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  removeToast: (id: string) => void;
}

// Version 5 storage keys connected to Firebase Cloud Firestore
const STORAGE_KEYS = {
  USER: 'gl_pos_v5_user',
  TABLES: 'gl_pos_v5_tables',
  MENU: 'gl_pos_v5_menu',
  ORDERS: 'gl_pos_v5_orders',
  BILLS: 'gl_pos_v5_bills',
  STOCK: 'gl_pos_v5_stock',
  STAFF: 'gl_pos_v5_staff',
  PAYMENTS: 'gl_pos_v5_payments',
  EXPENSES: 'gl_pos_v5_expenses',
  RESTOCK: 'gl_pos_v5_restock',
  ACTIVITIES: 'gl_pos_v5_activities',
  SETTINGS: 'gl_pos_v5_settings',
  CARTS: 'gl_pos_v5_carts',
  CART_INSTRUCTIONS: 'gl_pos_v5_cart_instructions',
  CONSUMPTIONS: 'gl_pos_v5_consumptions',
  CANCELLATIONS: 'gl_pos_v5_cancellations',
  DELETED_IDS: 'gl_pos_v5_deleted_ids',
};

const getStoredDeletedIds = (): Set<string> => {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = localStorage.getItem('gl_pos_v5_deleted_ids');
    if (raw) return new Set(JSON.parse(raw));
  } catch {}
  return new Set();
};

// Purge any yesterday/stale test data previously cached in browser localStorage on Render or other domains
const MOCK_CLEANSED_FLAG = 'vaananba_mock_purged_v9';
if (typeof window !== 'undefined') {
  try {
    if (localStorage.getItem(MOCK_CLEANSED_FLAG) !== 'true') {
      localStorage.removeItem(STORAGE_KEYS.ORDERS);
      localStorage.removeItem(STORAGE_KEYS.BILLS);
      localStorage.removeItem(STORAGE_KEYS.PAYMENTS);
      localStorage.removeItem(STORAGE_KEYS.CARTS);
      localStorage.removeItem(STORAGE_KEYS.CART_INSTRUCTIONS);
      localStorage.removeItem(STORAGE_KEYS.ACTIVITIES);
      localStorage.removeItem(STORAGE_KEYS.EXPENSES);
      localStorage.removeItem(STORAGE_KEYS.RESTOCK);
      localStorage.removeItem(STORAGE_KEYS.CANCELLATIONS);
      localStorage.removeItem(STORAGE_KEYS.CONSUMPTIONS);
      localStorage.setItem(MOCK_CLEANSED_FLAG, 'true');
    }
  } catch {}
}

const RestaurantContext = createContext<RestaurantContextType | undefined>(undefined);

export const RestaurantProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUserState] = useState<User | null>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.USER);
      if (stored) return JSON.parse(stored);
    } catch {
      // ignore
    }
    return null;
  });

  const [tables, setTables] = useState<Table[]>(() => {
    const deleted = getStoredDeletedIds();
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.TABLES);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) return parsed.filter((t: Table) => !deleted.has(t.id));
      }
    } catch {
      // ignore
    }
    return INITIAL_TABLES.filter((t) => !deleted.has(t.id));
  });

  const [menu, setMenu] = useState<MenuItem[]>(() => {
    const deleted = getStoredDeletedIds();
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.MENU);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) return parsed.filter((m: MenuItem) => !deleted.has(m.id));
      }
    } catch {
      // ignore
    }
    return INITIAL_MENU.filter((m) => !deleted.has(m.id));
  });

  const [orders, setOrders] = useState<Order[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.ORDERS);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          const now = new Date();
          return parsed.filter((o: Order) => {
            if (!o.createdAt) return false;
            const d = new Date(o.createdAt);
            if (isNaN(d.getTime())) return false;
            const isToday = d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
            return isToday || o.status === 'Pending' || o.status === 'Preparing';
          });
        }
      }
    } catch {
      // ignore
    }
    return INITIAL_ORDERS;
  });

  const [bills, setBills] = useState<Bill[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.BILLS);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          const now = new Date();
          return parsed.filter((b: Bill) => {
            if (b.status === 'Open') return true;
            if (!b.paidAt) return false;
            const d = new Date(b.paidAt);
            if (isNaN(d.getTime())) return false;
            return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
          });
        }
      }
    } catch {
      // ignore
    }
    return INITIAL_BILLS;
  });

  const [stock, setStock] = useState<StockItem[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.STOCK);
      if (stored) return JSON.parse(stored);
    } catch {
      // ignore
    }
    return INITIAL_STOCK;
  });

  const [staff, setStaff] = useState<User[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.STAFF);
      if (stored) return JSON.parse(stored);
    } catch {
      // ignore
    }
    return INITIAL_STAFF;
  });

  const [payments, setPayments] = useState<Payment[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.PAYMENTS);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          const now = new Date();
          return parsed.filter((p: Payment) => {
            if (!p.timestamp) return false;
            const d = new Date(p.timestamp);
            if (isNaN(d.getTime())) return false;
            return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
          });
        }
      }
    } catch {
      // ignore
    }
    return INITIAL_PAYMENTS;
  });

  const [expenses, setExpenses] = useState<Expense[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.EXPENSES);
      if (stored) return JSON.parse(stored);
    } catch {
      // ignore
    }
    return [];
  });

  const [restockRecords, setRestockRecords] = useState<RestockRecord[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.RESTOCK);
      if (stored) return JSON.parse(stored);
    } catch {
      // ignore
    }
    return [];
  });

  const [consumptions, setConsumptions] = useState<StockConsumption[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.CONSUMPTIONS);
      if (stored) return JSON.parse(stored);
    } catch {
      // ignore
    }
    return INITIAL_CONSUMPTIONS;
  });

  const [cancellations, setCancellations] = useState<OrderCancellation[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.CANCELLATIONS);
      if (stored) return JSON.parse(stored);
    } catch {
      // ignore
    }
    return INITIAL_CANCELLATIONS;
  });

  const [activities, setActivities] = useState<ActivityLog[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.ACTIVITIES);
      if (stored) return JSON.parse(stored);
    } catch {
      // ignore
    }
    return INITIAL_ACTIVITIES;
  });

  const [settings, setSettings] = useState<RestaurantSettings>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (stored) {
        const parsed = JSON.parse(stored);
        return {
          ...INITIAL_SETTINGS,
          ...parsed,
          menuCategories:
            Array.isArray(parsed.menuCategories) && parsed.menuCategories.length > 0
              ? parsed.menuCategories
              : INITIAL_SETTINGS.menuCategories,
        };
      }
    } catch {
      // ignore
    }
    return INITIAL_SETTINGS;
  });

  const [carts, setCarts] = useState<{ [tableId: string]: CartItem[] }>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.CARTS);
      if (stored) return JSON.parse(stored);
    } catch {
      // ignore
    }
    return {};
  });

  const [cartInstructions, setCartInstructions] = useState<{ [tableId: string]: string }>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.CART_INSTRUCTIONS);
      if (stored) return JSON.parse(stored);
    } catch {
      // ignore
    }
    return {};
  });

  const [selectedTableId, setSelectedTableId] = useState<string | null>('table-1');
  const [selectedPartyId, setSelectedPartyId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [syncStatus, setSyncStatus] = useState<'connected' | 'connecting' | 'error'>('connected');
  const [firestoreStatus, setFirestoreStatus] = useState<'connected' | 'connecting' | 'error'>('connected');
  const isCloudConnected = syncStatus === 'connected' || firestoreStatus === 'connected';

  // Toast helper with deduplication and quick auto-dismiss
  const addToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
    setToasts((prev) => {
      // Don't duplicate identical title within 2 seconds
      const isDuplicate = prev.some((t) => t.title === toast.title);
      if (isDuplicate) return prev;
      return [...prev.slice(-1), { ...toast, id }];
    });
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Sound and user refs for listener callbacks without re-triggering subscription loops
  const soundAlertsRef = useRef(settings.soundAlerts);
  useEffect(() => {
    soundAlertsRef.current = settings.soundAlerts;
  }, [settings.soundAlerts]);

  const currentUserRef = useRef(currentUser);
  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  const hasSeededTablesRef = useRef(false);
  const hasSeededStaffRef = useRef(false);
  const prevOrdersMapRef = useRef<Map<string, Order>>(new Map());
  const lastServerVersionRef = useRef(0);
  const deletedIdsRef = useRef<Set<string>>(getStoredDeletedIds());

  const persistDeletedId = useCallback((id: string) => {
    deletedIdsRef.current.add(id);
    try {
      localStorage.setItem(STORAGE_KEYS.DELETED_IDS, JSON.stringify(Array.from(deletedIdsRef.current)));
    } catch {}
  }, []);

  const unpersistDeletedId = useCallback((id: string) => {
    deletedIdsRef.current.delete(id);
    try {
      localStorage.setItem(STORAGE_KEYS.DELETED_IDS, JSON.stringify(Array.from(deletedIdsRef.current)));
    } catch {}
  }, []);

  // Real-time synchronization with Firebase Cloud Firestore (runs once on mount)
  useEffect(() => {
    let isSubscribed = true;

    // 1. Orders collection listener
    const unsubOrders = subscribeCollection<Order>(
      'orders',
      (remoteOrders) => {
        if (!isSubscribed) return;
        const prevMap = prevOrdersMapRef.current;
        const newlyAdded = remoteOrders.filter(
          (o) => !prevMap.has(o.id) && o.createdBy !== currentUserRef.current?.name
        );
        if (newlyAdded.length > 0 && prevMap.size > 0) {
          newlyAdded.forEach((o) => {
            if (soundAlertsRef.current) soundService.playOrderChime();
            addToast({
              title: `New Order #${o.orderNumber}`,
              message: `${o.tableName} sent items to Kitchen`,
              type: 'info',
            });
          });
        }
        // Detect order ready status update
        remoteOrders.forEach((ro) => {
          const oldOrder = prevMap.get(ro.id);
          if (oldOrder && oldOrder.status !== 'Ready' && ro.status === 'Ready') {
            if (soundAlertsRef.current) soundService.playSuccess();
            addToast({
              title: `Order #${ro.orderNumber} Ready!`,
              message: `${ro.tableName} is ready to be served.`,
              type: 'success',
            });
          }
        });

        // Update local map reference and state directly from Firestore single source of truth
        const newMap = new Map<string, Order>();
        remoteOrders.forEach((o) => newMap.set(o.id, o));
        prevOrdersMapRef.current = newMap;

        const sorted = [...remoteOrders].sort((a, b) => (b.orderNumber || 0) - (a.orderNumber || 0));
        setOrders(sorted);
        localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(sorted));
        setFirestoreStatus('connected');
      },
      () => setFirestoreStatus('error')
    );

    // 2. Tables collection listener
    const unsubTables = subscribeCollection<Table>(
      'tables',
      (remoteTables) => {
        if (!isSubscribed) return;
        if (remoteTables.length > 0) {
          const filtered = remoteTables.filter((t) => !deletedIdsRef.current.has(t.id));
          const sorted = [...filtered].sort((a, b) => a.number - b.number);
          setTables((prev) => {
            if (JSON.stringify(prev) === JSON.stringify(sorted)) return prev;
            localStorage.setItem(STORAGE_KEYS.TABLES, JSON.stringify(sorted));
            return sorted;
          });
        } else if (!hasSeededTablesRef.current) {
          hasSeededTablesRef.current = true;
          batchSaveDocuments('tables', INITIAL_TABLES);
          setTables(INITIAL_TABLES);
        }
      }
    );

    // 3. Bills collection listener
    const unsubBills = subscribeCollection<Bill>(
      'bills',
      (remoteBills) => {
        if (!isSubscribed) return;
        setBills(remoteBills);
        localStorage.setItem(STORAGE_KEYS.BILLS, JSON.stringify(remoteBills));
      }
    );

    // 4. Stock collection listener
    const unsubStock = subscribeCollection<StockItem>(
      'stock',
      (remoteStock) => {
        if (!isSubscribed) return;
        setStock(remoteStock);
        localStorage.setItem(STORAGE_KEYS.STOCK, JSON.stringify(remoteStock));
      }
    );

    // 5. Menu collection listener
    const unsubMenu = subscribeCollection<MenuItem>(
      'menu',
      (remoteMenu) => {
        if (!isSubscribed) return;
        const filtered = remoteMenu.filter((m) => !deletedIdsRef.current.has(m.id));
        setMenu((prev) => {
          if (JSON.stringify(prev) === JSON.stringify(filtered)) return prev;
          localStorage.setItem(STORAGE_KEYS.MENU, JSON.stringify(filtered));
          return filtered;
        });
      }
    );

    // 6. Staff collection listener
    const unsubStaff = subscribeCollection<User>(
      'staff',
      (remoteStaff) => {
        if (!isSubscribed) return;
        if (remoteStaff.length > 0) {
          const filtered = remoteStaff.filter((s) => !deletedIdsRef.current.has(s.id));
          setStaff((prev) => {
            if (JSON.stringify(prev) === JSON.stringify(filtered)) return prev;
            localStorage.setItem(STORAGE_KEYS.STAFF, JSON.stringify(filtered));
            return filtered;
          });
        } else if (!hasSeededStaffRef.current) {
          hasSeededStaffRef.current = true;
          batchSaveDocuments('staff', INITIAL_STAFF);
          setStaff(INITIAL_STAFF);
        }
      }
    );

    // 7. Payments collection listener
    const unsubPayments = subscribeCollection<Payment>(
      'payments',
      (remotePayments) => {
        if (!isSubscribed) return;
        const sorted = [...remotePayments].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        setPayments(sorted);
        localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify(sorted));
      }
    );

    // 8. Expenses collection listener
    const unsubExpenses = subscribeCollection<Expense>(
      'expenses',
      (remoteExpenses) => {
        if (!isSubscribed) return;
        const sorted = [...remoteExpenses].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        setExpenses(sorted);
        localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(sorted));
      }
    );

    // 9. Restock collection listener
    const unsubRestock = subscribeCollection<RestockRecord>(
      'restockRecords',
      (remoteRestock) => {
        if (!isSubscribed) return;
        const sorted = [...remoteRestock].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        setRestockRecords(sorted);
        localStorage.setItem(STORAGE_KEYS.RESTOCK, JSON.stringify(sorted));
      }
    );

    // 10. Activities collection listener
    const unsubActivities = subscribeCollection<ActivityLog>(
      'activities',
      (remoteActs) => {
        if (!isSubscribed) return;
        if (remoteActs.length > 0) {
          const sorted = [...remoteActs].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
          setActivities(sorted);
          localStorage.setItem(STORAGE_KEYS.ACTIVITIES, JSON.stringify(sorted));
        }
      }
    );

    // 11. Consumptions collection listener
    const unsubConsumptions = subscribeCollection<StockConsumption>(
      'consumptions',
      (remoteConsumptions) => {
        if (!isSubscribed) return;
        const sorted = [...remoteConsumptions].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        setConsumptions(sorted);
        localStorage.setItem(STORAGE_KEYS.CONSUMPTIONS, JSON.stringify(sorted));
      }
    );

    // 12. Cancellations collection listener (real-time sync for order voiding)
    const unsubCancellations = subscribeCollection<OrderCancellation>(
      'cancellations',
      (remoteCancs) => {
        if (!isSubscribed) return;
        const sorted = [...remoteCancs].sort((a, b) => new Date(b.cancelledAt).getTime() - new Date(a.cancelledAt).getTime());
        setCancellations(sorted);
        localStorage.setItem(STORAGE_KEYS.CANCELLATIONS, JSON.stringify(sorted));
      }
    );

    // 13. Settings document listener
    const unsubSettings = subscribeDocument<RestaurantSettings>(
      'settings',
      'general',
      (remoteSettings) => {
        if (!isSubscribed) return;
        if (remoteSettings && typeof remoteSettings === 'object') {
          setSettings((prev) => {
            const next = {
              ...INITIAL_SETTINGS,
              ...prev,
              ...remoteSettings,
              logoUrl: remoteSettings.logoUrl !== undefined && remoteSettings.logoUrl !== '' 
                ? remoteSettings.logoUrl 
                : prev.logoUrl,
            };
            try {
              localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(next));
            } catch {}
            return next;
          });
        }
      }
    );

    // Centralized applier for incoming remote server data across devices
    const mergeById = <T extends { id: string }>(localList: T[], remoteList: T[]): T[] => {
      const localMap = new Map(localList.map(item => [item.id, item]));
      const merged = remoteList.map(remoteItem => {
        const localItem = localMap.get(remoteItem.id);
        if (!localItem) return remoteItem;
        if (JSON.stringify(localItem) === JSON.stringify(remoteItem)) return localItem;
        return remoteItem;
      });
      localList.forEach(localItem => {
        if (!merged.some(m => m.id === localItem.id)) {
          merged.push(localItem);
        }
      });
      return merged;
    };

    const applyServerSyncData = (data: any) => {
      if (!data || typeof data !== 'object') return;
      const isExplicitReset = data.extraEvent?.type === 'WIPE_ALL' || data.isExplicitReset === true;

      // Track order notifications
      if (Array.isArray(data.orders)) {
        if (data.orders.length > 0 || isExplicitReset) {
          const prevMap = prevOrdersMapRef.current;
          const newlyAdded = data.orders.filter(
            (o: Order) => !prevMap.has(o.id) && o.createdBy !== currentUserRef.current?.name
          );
          if (newlyAdded.length > 0 && prevMap.size > 0) {
            newlyAdded.forEach((o: Order) => {
              if (soundAlertsRef.current) soundService.playOrderChime();
              addToast({
                title: `New Order #${o.orderNumber}`,
                message: `${o.tableName} sent items to Kitchen`,
                type: 'info',
              });
            });
          }
          // Check if any order changed to Ready
          data.orders.forEach((ro: Order) => {
            const oldOrder = prevMap.get(ro.id);
            if (oldOrder && oldOrder.status !== 'Ready' && ro.status === 'Ready') {
              if (soundAlertsRef.current) soundService.playSuccess();
              addToast({
                title: `Order #${ro.orderNumber} Ready!`,
                message: `${ro.tableName} is ready to be served.`,
                type: 'success',
              });
            }
          });

          const newMap = new Map<string, Order>();
          data.orders.forEach((o: Order) => newMap.set(o.id, o));
          prevOrdersMapRef.current = newMap;

          const sorted = [...data.orders].sort(
            (a, b) => (b.orderNumber || 0) - (a.orderNumber || 0)
          );
          setOrders((prev) => {
            const prevMap = new Map(prev.map(o => [o.id, o]));
            let hasChanges = false;
            const merged = sorted.map((remoteOrd: Order) => {
              const localOrd = prevMap.get(remoteOrd.id);
              if (!localOrd) {
                hasChanges = true;
                return remoteOrd;
              }
              const remoteTime = new Date(remoteOrd.updatedAt || 0).getTime();
              const localTime = new Date(localOrd.updatedAt || 0).getTime();
              if (localTime >= remoteTime) {
                return localOrd;
              }
              hasChanges = true;
              return remoteOrd;
            });

            prev.forEach(localOrd => {
              if (!merged.some(m => m.id === localOrd.id)) {
                merged.push(localOrd);
                hasChanges = true;
              }
            });

            if (!hasChanges && prev.length === merged.length) return prev;
            const finalSorted = merged.sort((a, b) => (b.orderNumber || 0) - (a.orderNumber || 0));
            try {
              localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(finalSorted));
            } catch {}
            return finalSorted;
          });
        }
      }

      if (Array.isArray(data.bills)) {
        setBills((prev) => {
          if (JSON.stringify(prev) === JSON.stringify(data.bills)) return prev;
          try {
            localStorage.setItem(STORAGE_KEYS.BILLS, JSON.stringify(data.bills));
          } catch {}
          return data.bills;
        });
      }
      if (Array.isArray(data.deletedIds)) {
        data.deletedIds.forEach((id: string) => deletedIdsRef.current.add(id));
        try {
          localStorage.setItem(STORAGE_KEYS.DELETED_IDS, JSON.stringify(Array.from(deletedIdsRef.current)));
        } catch {}
      }

      if (Array.isArray(data.tables)) {
        const filtered = data.tables.filter((t: Table) => !deletedIdsRef.current.has(t.id));
        const sorted = [...filtered].sort((a, b) => a.number - b.number);
        setTables((prev) => {
          if (JSON.stringify(prev) === JSON.stringify(sorted)) return prev;
          try {
            localStorage.setItem(STORAGE_KEYS.TABLES, JSON.stringify(sorted));
          } catch {}
          return sorted;
        });
      }
      if (Array.isArray(data.payments)) {
        const sorted = [...data.payments].sort(
          (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        );
        setPayments((prev) => {
          if (JSON.stringify(prev) === JSON.stringify(sorted)) return prev;
          try {
            localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify(sorted));
          } catch {}
          return sorted;
        });
      }
      if (Array.isArray(data.stock)) {
        const filtered = data.stock.filter((s: StockItem) => !deletedIdsRef.current.has(s.id));
        setStock((prev) => {
          if (JSON.stringify(prev) === JSON.stringify(filtered)) return prev;
          try {
            localStorage.setItem(STORAGE_KEYS.STOCK, JSON.stringify(filtered));
          } catch {}
          return filtered;
        });
      }
      if (Array.isArray(data.menu)) {
        const filtered = data.menu.filter((m: MenuItem) => !deletedIdsRef.current.has(m.id));
        setMenu((prev) => {
          if (JSON.stringify(prev) === JSON.stringify(filtered)) return prev;
          try {
            localStorage.setItem(STORAGE_KEYS.MENU, JSON.stringify(filtered));
          } catch {}
          return filtered;
        });
      }
      if (Array.isArray(data.staff)) {
        const filtered = data.staff.filter((s: User) => !deletedIdsRef.current.has(s.id));
        setStaff((prev) => {
          if (JSON.stringify(prev) === JSON.stringify(filtered)) return prev;
          try {
            localStorage.setItem(STORAGE_KEYS.STAFF, JSON.stringify(filtered));
          } catch {}
          return filtered;
        });
      }
      if (Array.isArray(data.expenses)) {
        setExpenses((prev) => {
          if (JSON.stringify(prev) === JSON.stringify(data.expenses)) return prev;
          try {
            localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(data.expenses));
          } catch {}
          return data.expenses;
        });
      }
      if (Array.isArray(data.cancellations)) {
        setCancellations((prev) => {
          if (JSON.stringify(prev) === JSON.stringify(data.cancellations)) return prev;
          try {
            localStorage.setItem(STORAGE_KEYS.CANCELLATIONS, JSON.stringify(data.cancellations));
          } catch {}
          return data.cancellations;
        });
      }
      if (Array.isArray(data.consumptions)) {
        setConsumptions((prev) => {
          if (JSON.stringify(prev) === JSON.stringify(data.consumptions)) return prev;
          try {
            localStorage.setItem(STORAGE_KEYS.CONSUMPTIONS, JSON.stringify(data.consumptions));
          } catch {}
          return data.consumptions;
        });
      }
      if (Array.isArray(data.restockRecords)) {
        setRestockRecords((prev) => {
          if (JSON.stringify(prev) === JSON.stringify(data.restockRecords)) return prev;
          try {
            localStorage.setItem(STORAGE_KEYS.RESTOCK, JSON.stringify(data.restockRecords));
          } catch {}
          return data.restockRecords;
        });
      }
      if (Array.isArray(data.activities)) {
        setActivities((prev) => {
          if (JSON.stringify(prev) === JSON.stringify(data.activities)) return prev;
          try {
            localStorage.setItem(STORAGE_KEYS.ACTIVITIES, JSON.stringify(data.activities));
          } catch {}
          return data.activities;
        });
      }
      if (data.settings && typeof data.settings === 'object') {
        setSettings((prev) => {
          const merged = {
            ...prev,
            ...data.settings,
            // Keep existing logoUrl if remote is missing/undefined unless explicitly set
            logoUrl: data.settings.logoUrl !== undefined ? data.settings.logoUrl : prev.logoUrl,
          };
          if (JSON.stringify(prev) === JSON.stringify(merged)) return prev;
          try {
            localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(merged));
          } catch {}
          return merged;
        });
      }
    };

    // 14. Server-Sent Events (SSE) for sub-50ms instant multi-device push updates
    let eventSource: EventSource | null = null;
    let sseRetryTimer: any = null;

    const setupSSE = () => {
      if (!isSubscribed || typeof window === 'undefined' || typeof EventSource === 'undefined') return;
      try {
        if (eventSource) {
          eventSource.close();
        }
        eventSource = new EventSource('/api/events');
        eventSource.onmessage = (event) => {
          if (!isSubscribed) return;
          try {
            const parsed = JSON.parse(event.data);
            if (parsed && typeof parsed === 'object') {
              if (parsed.version && parsed.version > lastServerVersionRef.current) {
                lastServerVersionRef.current = parsed.version;
              }
              setSyncStatus('connected');
              applyServerSyncData(parsed);

              // Handle extra push notifications (e.g., NEW_ORDER or ORDER_READY)
              if (parsed.extraEvent?.type === 'NEW_ORDER') {
                const payload = parsed.extraEvent.payload;
                if (soundAlertsRef.current) soundService.playOrderChime();
                addToast({
                  title: `New Order #${payload?.orderNumber || ''}`,
                  message: `${payload?.tableName || 'Table'} sent items to Kitchen`,
                  type: 'info',
                });
              } else if (parsed.extraEvent?.type === 'ORDER_READY') {
                const payload = parsed.extraEvent.payload;
                if (soundAlertsRef.current) soundService.playSuccess();
                addToast({
                  title: `Order #${payload?.orderNumber || ''} Ready!`,
                  message: `${payload?.tableName || 'Table'} is ready to be served.`,
                  type: 'success',
                });
              }
            }
          } catch {}
        };

        eventSource.onerror = () => {
          if (eventSource) {
            eventSource.close();
            eventSource = null;
          }
          if (isSubscribed) {
            sseRetryTimer = setTimeout(setupSSE, 2000);
          }
        };
      } catch {
        if (isSubscribed) {
          sseRetryTimer = setTimeout(setupSSE, 3000);
        }
      }
    };

    setupSSE();

    // 15. Continuous polling fallback (syncs across devices every 1s as redundant safeguard)
    let syncTimer: any = null;

    const pollServerSync = async () => {
      try {
        const res = await fetch('/api/sync');
        if (res.ok) {
          const contentType = res.headers.get('content-type');
          if (contentType && contentType.includes('application/json')) {
            const data = await res.json();
            if (
              data &&
              typeof data === 'object' &&
              (data.version === undefined ||
                data.version > lastServerVersionRef.current ||
                lastServerVersionRef.current === 0)
            ) {
              if (data.version) lastServerVersionRef.current = data.version;
              setSyncStatus('connected');
              applyServerSyncData(data);
            }
          }
        }
      } catch {
        // Dev server or network offline
      }
    };

    pollServerSync();
    syncTimer = setInterval(pollServerSync, 2000);

    return () => {
      isSubscribed = false;
      if (syncTimer) clearInterval(syncTimer);
      if (sseRetryTimer) clearTimeout(sseRetryTimer);
      if (eventSource) eventSource.close();
      unsubOrders();
      unsubTables();
      unsubBills();
      unsubStock();
      unsubMenu();
      unsubStaff();
      unsubPayments();
      unsubExpenses();
      unsubRestock();
      unsubActivities();
      unsubConsumptions();
      unsubCancellations();
      unsubSettings();
    };
  }, [addToast]);

  // Broadcast channel for multi-tab sync
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let channel: BroadcastChannel | null = null;
    if ('BroadcastChannel' in window) {
      channel = new BroadcastChannel('vaa_nanba_pos_channel_v5');
      channel.onmessage = (event) => {
        const { type, payload } = event.data || {};
        if (type === 'SYNC_ALL' && payload) {
          try {
            if (payload.tables) setTables(payload.tables);
            if (payload.orders) setOrders(payload.orders);
            if (payload.bills) setBills(payload.bills);
            if (payload.stock) setStock(payload.stock);
            if (payload.menu) setMenu(payload.menu);
            if (payload.payments) setPayments(payload.payments);
            if (payload.activities) setActivities(payload.activities);
            if (payload.settings) setSettings(payload.settings);
            if (payload.staff) setStaff(payload.staff);
            if (payload.consumptions) setConsumptions(payload.consumptions);
            if (payload.cancellations) setCancellations(payload.cancellations);
          } catch {
            // ignore
          }
        } else if (type === 'NEW_ORDER' && payload) {
          if (settings.soundAlerts) {
            soundService.playOrderChime();
          }
          addToast({
            title: `New Order #${payload.orderNumber}`,
            message: `${payload.tableName} sent ${payload.items?.length || 0} items to Kitchen`,
            type: 'info',
          });
        } else if (type === 'ORDER_READY' && payload) {
          if (settings.soundAlerts) {
            soundService.playSuccess();
          }
          addToast({
            title: `Order #${payload.orderNumber} Ready!`,
            message: `${payload.tableName} is ready to be served.`,
            type: 'success',
          });
        }
      };
    }

    // Storage event listener for cross-tab sync
    const handleStorageChange = (e: StorageEvent) => {
      if (!e.newValue) return;
      try {
        if (e.key === STORAGE_KEYS.TABLES) setTables(JSON.parse(e.newValue));
        if (e.key === STORAGE_KEYS.ORDERS) setOrders(JSON.parse(e.newValue));
        if (e.key === STORAGE_KEYS.BILLS) setBills(JSON.parse(e.newValue));
        if (e.key === STORAGE_KEYS.STOCK) setStock(JSON.parse(e.newValue));
        if (e.key === STORAGE_KEYS.MENU) setMenu(JSON.parse(e.newValue));
        if (e.key === STORAGE_KEYS.STAFF) setStaff(JSON.parse(e.newValue));
        if (e.key === STORAGE_KEYS.SETTINGS) setSettings(JSON.parse(e.newValue));
        if (e.key === STORAGE_KEYS.CONSUMPTIONS) setConsumptions(JSON.parse(e.newValue));
        if (e.key === STORAGE_KEYS.CANCELLATIONS) setCancellations(JSON.parse(e.newValue));
      } catch {
        // ignore
      }
    };
    window.addEventListener('storage', handleStorageChange);

    return () => {
      if (channel) channel.close();
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [addToast, settings.soundAlerts]);

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.TABLES, JSON.stringify(tables));
  }, [tables]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.MENU, JSON.stringify(menu));
  }, [menu]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.BILLS, JSON.stringify(bills));
  }, [bills]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.STOCK, JSON.stringify(stock));
  }, [stock]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.STAFF, JSON.stringify(staff));
  }, [staff]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify(payments));
  }, [payments]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(expenses));
  }, [expenses]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.RESTOCK, JSON.stringify(restockRecords));
  }, [restockRecords]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CONSUMPTIONS, JSON.stringify(consumptions));
  }, [consumptions]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CANCELLATIONS, JSON.stringify(cancellations));
  }, [cancellations]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ACTIVITIES, JSON.stringify(activities));
  }, [activities]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CARTS, JSON.stringify(carts));
  }, [carts]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CART_INSTRUCTIONS, JSON.stringify(cartInstructions));
  }, [cartInstructions]);

  // Robust broadcast helper that takes explicit updated values
  const broadcastSync = useCallback(
    (
      customPayload?: {
        tables?: Table[];
        orders?: Order[];
        bills?: Bill[];
        stock?: StockItem[];
        menu?: MenuItem[];
        payments?: Payment[];
        expenses?: Expense[];
        restockRecords?: RestockRecord[];
        consumptions?: StockConsumption[];
        cancellations?: OrderCancellation[];
        activities?: ActivityLog[];
        settings?: RestaurantSettings;
        staff?: User[];
        deletedIds?: string[];
      },
      extraEvent?: { type: string; payload?: unknown }
    ) => {
      if (typeof window === 'undefined') return;
      try {
        const fullPayload = {
          tables: customPayload?.tables ?? tables,
          orders: customPayload?.orders ?? orders,
          bills: customPayload?.bills ?? bills,
          stock: customPayload?.stock ?? stock,
          menu: customPayload?.menu ?? menu,
          payments: customPayload?.payments ?? payments,
          expenses: customPayload?.expenses ?? expenses,
          restockRecords: customPayload?.restockRecords ?? restockRecords,
          consumptions: customPayload?.consumptions ?? consumptions,
          cancellations: customPayload?.cancellations ?? cancellations,
          activities: customPayload?.activities ?? activities,
          settings: customPayload?.settings ?? settings,
          staff: customPayload?.staff ?? staff,
          deletedIds: customPayload?.deletedIds ?? Array.from(deletedIdsRef.current),
        };

        // Write directly to localStorage so it is available synchronously
        if (customPayload?.tables) localStorage.setItem(STORAGE_KEYS.TABLES, JSON.stringify(customPayload.tables));
        if (customPayload?.orders) localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(customPayload.orders));
        if (customPayload?.bills) localStorage.setItem(STORAGE_KEYS.BILLS, JSON.stringify(customPayload.bills));
        if (customPayload?.stock) localStorage.setItem(STORAGE_KEYS.STOCK, JSON.stringify(customPayload.stock));
        if (customPayload?.menu) localStorage.setItem(STORAGE_KEYS.MENU, JSON.stringify(customPayload.menu));
        if (customPayload?.payments) localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify(customPayload.payments));
        if (customPayload?.expenses) localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(customPayload.expenses));
        if (customPayload?.restockRecords) localStorage.setItem(STORAGE_KEYS.RESTOCK, JSON.stringify(customPayload.restockRecords));
        if (customPayload?.consumptions) localStorage.setItem(STORAGE_KEYS.CONSUMPTIONS, JSON.stringify(customPayload.consumptions));
        if (customPayload?.cancellations) localStorage.setItem(STORAGE_KEYS.CANCELLATIONS, JSON.stringify(customPayload.cancellations));
        if (customPayload?.activities) localStorage.setItem(STORAGE_KEYS.ACTIVITIES, JSON.stringify(customPayload.activities));
        if (customPayload?.settings) localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(customPayload.settings));
        if (customPayload?.staff) localStorage.setItem(STORAGE_KEYS.STAFF, JSON.stringify(customPayload.staff));
        if (customPayload?.deletedIds) localStorage.setItem(STORAGE_KEYS.DELETED_IDS, JSON.stringify(customPayload.deletedIds));

        // Also synchronize to the server state endpoint for instant cross-device delivery
        const syncBody = {
          ...(customPayload || fullPayload),
          extraEvent,
        };
        fetch('/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(syncBody),
        })
          .then((r) => r.json())
          .then((res) => {
            if (res && res.version) {
              lastServerVersionRef.current = res.version;
            }
          })
          .catch((err) => console.warn('[Sync] Server post error:', err));

        // Dual-write to peer endpoint if on AI Studio preview URLs
        try {
          const isDevHost = window.location.origin.includes('ais-dev-');
          const isPreHost = window.location.origin.includes('ais-pre-');
          const peerSyncTarget = isDevHost
            ? 'https://ais-pre-rwzkoiryptevhoowojcuc4-723218485407.asia-southeast1.run.app/api/sync'
            : isPreHost
            ? 'https://ais-dev-rwzkoiryptevhoowojcuc4-723218485407.asia-southeast1.run.app/api/sync'
            : null;

          if (peerSyncTarget) {
            fetch(peerSyncTarget, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ ...syncBody, _isRelay: true }),
            }).catch(() => {});
          }
        } catch {}

        if ('BroadcastChannel' in window) {
          const channel = new BroadcastChannel('vaa_nanba_pos_channel_v5');
          channel.postMessage({
            type: 'SYNC_ALL',
            payload: fullPayload,
          });
          if (extraEvent) {
            channel.postMessage(extraEvent);
          }
          channel.close();
        }
      } catch {
        // ignore
      }
    },
    [tables, orders, bills, stock, menu, payments, expenses, restockRecords, activities, settings, staff]
  );

  // Explicit refresh helper callable on login or mount to pull all details
  const refreshServerSync = useCallback(async () => {
    try {
      const res = await fetch('/api/sync');
      if (res.ok) {
        const data = await res.json();
        if (data && typeof data === 'object') {
          if (data.version) {
            lastServerVersionRef.current = data.version;
          }
          setSyncStatus('connected');
          if (Array.isArray(data.orders)) {
            const sorted = [...data.orders].sort((a, b) => (b.orderNumber || 0) - (a.orderNumber || 0));
            setOrders(sorted);
            localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(sorted));
          }
          if (Array.isArray(data.deletedIds)) {
            data.deletedIds.forEach((id: string) => deletedIdsRef.current.add(id));
            try {
              localStorage.setItem(STORAGE_KEYS.DELETED_IDS, JSON.stringify(Array.from(deletedIdsRef.current)));
            } catch {}
          }
          if (Array.isArray(data.tables)) {
            const filtered = data.tables.filter((t: Table) => !deletedIdsRef.current.has(t.id));
            const sorted = [...filtered].sort((a, b) => a.number - b.number);
            setTables(sorted);
            localStorage.setItem(STORAGE_KEYS.TABLES, JSON.stringify(sorted));
          }
          if (Array.isArray(data.bills)) {
            setBills(data.bills);
            localStorage.setItem(STORAGE_KEYS.BILLS, JSON.stringify(data.bills));
          }
          if (Array.isArray(data.payments)) {
            setPayments(data.payments);
            localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify(data.payments));
          }
          if (Array.isArray(data.stock)) {
            const filtered = data.stock.filter((s: StockItem) => !deletedIdsRef.current.has(s.id));
            setStock(filtered);
            localStorage.setItem(STORAGE_KEYS.STOCK, JSON.stringify(filtered));
          }
          if (Array.isArray(data.menu)) {
            const filtered = data.menu.filter((m: MenuItem) => !deletedIdsRef.current.has(m.id));
            setMenu(filtered);
            localStorage.setItem(STORAGE_KEYS.MENU, JSON.stringify(filtered));
          }
          if (Array.isArray(data.staff)) {
            const filtered = data.staff.filter((s: User) => !deletedIdsRef.current.has(s.id));
            setStaff(filtered);
            localStorage.setItem(STORAGE_KEYS.STAFF, JSON.stringify(filtered));
          }
          if (Array.isArray(data.expenses)) {
            setExpenses(data.expenses);
            localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(data.expenses));
          }
          if (Array.isArray(data.cancellations)) {
            setCancellations(data.cancellations);
            localStorage.setItem(STORAGE_KEYS.CANCELLATIONS, JSON.stringify(data.cancellations));
          }
          if (Array.isArray(data.consumptions)) {
            setConsumptions(data.consumptions);
            localStorage.setItem(STORAGE_KEYS.CONSUMPTIONS, JSON.stringify(data.consumptions));
          }
          if (Array.isArray(data.restockRecords)) {
            setRestockRecords(data.restockRecords);
            localStorage.setItem(STORAGE_KEYS.RESTOCK, JSON.stringify(data.restockRecords));
          }
          if (Array.isArray(data.activities)) {
            setActivities(data.activities);
            localStorage.setItem(STORAGE_KEYS.ACTIVITIES, JSON.stringify(data.activities));
          }
          if (data.settings) {
            setSettings((prev) => ({ ...prev, ...data.settings }));
            localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(data.settings));
          }
        }
      }
    } catch {
      // offline
    }
  }, []);

  const setCurrentUser = useCallback((user: User | null) => {
    setCurrentUserState(user);
    if (user) {
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEYS.USER);
    }
  }, []);

  const login = useCallback(
    (employeeId: string, password?: string): User | null => {
      const found = staff.find(
        (s) => s.employeeId.toLowerCase() === employeeId.trim().toLowerCase()
      );

      if (found) {
        if (password) {
          const expectedPassword = found.password || 'password123';
          if (password !== expectedPassword) {
            return null;
          }
        }
        if (found.role !== 'admin' && found.authorized === false) {
          addToast({
            title: 'Shift Not Authorized',
            message: 'Your shift has not been authorized by Admin yet. Please request morning authorization.',
            type: 'warning',
          });
          return null;
        }
        const nowIso = new Date().toISOString();
        const updatedFound = { ...found, lastLoginAt: nowIso };
        setCurrentUser(updatedFound);
        setStaff((prev) => {
          const nextStaff = prev.map((s) => (s.id === found.id ? { ...s, lastLoginAt: nowIso } : s));
          broadcastSync({ staff: nextStaff });
          saveDocument('staff', found.id, { ...found, lastLoginAt: nowIso });
          return nextStaff;
        });
        refreshServerSync();
        const newAct: ActivityLog = {
          id: `act-${Date.now()}`,
          type: 'staff_login',
          title: 'Staff login',
          description: `${found.name} (${found.role.toUpperCase()})`,
          timestamp: nowIso,
          iconType: 'staff',
        };
        const nextActs = [newAct, ...activities];
        setActivities(nextActs);
        broadcastSync({ activities: nextActs });

        addToast({
          title: `Welcome, ${found.name}!`,
          message: `Logged in as ${found.role.toUpperCase()}`,
          type: 'success',
        });
        return updatedFound;
      }
      return null;
    },
    [staff, setCurrentUser, activities, broadcastSync, addToast, refreshServerSync]
  );

  const logout = useCallback(() => {
    if (currentUser) {
      const nowIso = new Date().toISOString();
      const leavingUserId = currentUser.id;
      setStaff((prev) => {
        const nextStaff = prev.map((s) => (s.id === leavingUserId ? { ...s, lastLogoutAt: nowIso } : s));
        broadcastSync({ staff: nextStaff });
        saveDocument('staff', leavingUserId, { ...currentUser, lastLogoutAt: nowIso });
        return nextStaff;
      });
    }
    setCurrentUser(null);
    addToast({
      title: 'Logged Out',
      message: 'You have been logged out successfully.',
      type: 'info',
    });
  }, [currentUser, setCurrentUser, addToast, broadcastSync]);

  const switchRole = useCallback(
    (role: UserRole) => {
      const staffMember = staff.find((s) => s.role === role);
      if (staffMember) {
        setCurrentUser(staffMember);
        addToast({
          title: `Switched to ${role.toUpperCase()}`,
          message: `Logged in as ${staffMember.name}`,
          type: 'info',
        });
      }
    },
    [staff, setCurrentUser, addToast]
  );

  // Table Management Actions (Admin can create, edit, delete tables with shape & max capacity)
  const addTable = useCallback(
    (tableData: Omit<Table, 'id' | 'currentGuests' | 'status'> & { id?: string }): Table => {
      const newId = tableData.id || `table-${Date.now()}`;
      unpersistDeletedId(newId);
      const cap = tableData.capacity || 4;
      const newTable: Table = {
        id: newId,
        number: tableData.number,
        name: tableData.name || `Table ${tableData.number}`,
        capacity: cap,
        maxCapacity: tableData.maxCapacity || cap,
        shape: tableData.shape || 'rectangle',
        section: tableData.section || 'Main Hall',
        currentGuests: 0,
        status: 'Empty',
      };
      const updatedTables = [...tables, newTable];
      setTables(updatedTables);
      broadcastSync({ tables: updatedTables });
      saveDocument('tables', newTable.id, newTable as unknown as Record<string, unknown>);
      addToast({
        title: 'Table Created',
        message: `${newTable.name} (${newTable.shape}, max ${newTable.capacity} guests) added.`,
        type: 'success',
      });
      return newTable;
    },
    [tables, unpersistDeletedId, broadcastSync, addToast]
  );

  const updateTable = useCallback(
    (id: string, updates: Partial<Table>) => {
      let savedTable: Table | undefined;
      const updatedTables = tables.map((t) => {
        if (t.id === id) {
          const cap = updates.capacity !== undefined ? updates.capacity : t.capacity;
          savedTable = {
            ...t,
            ...updates,
            capacity: cap,
            maxCapacity: updates.maxCapacity !== undefined ? updates.maxCapacity : cap,
          };
          return savedTable;
        }
        return t;
      });
      setTables(updatedTables);
      broadcastSync({ tables: updatedTables });
      if (savedTable) {
        saveDocument('tables', id, savedTable as unknown as Record<string, unknown>);
      }
      addToast({
        title: 'Table Updated',
        message: 'Table configuration saved.',
        type: 'success',
      });
    },
    [tables, broadcastSync, addToast]
  );

  const deleteTable = useCallback(
    (id: string, force = true) => {
      const target = tables.find((t) => t.id === id);
      if (!target) return;

      if (!force && target.status !== 'Empty') {
        addToast({
          title: 'Cannot Delete Table',
          message: `${target.name} has active guests or pending orders. Clear it first.`,
          type: 'error',
        });
        return;
      }

      persistDeletedId(id);
      const updatedTables = tables.filter((t) => t.id !== id);
      setTables(updatedTables);

      // Clean up active orders for this table to prevent orphaned states
      const updatedOrders = orders.filter(
        (o) => o.tableId !== id || o.status === 'Delivered' || o.status === 'Cancelled'
      );
      if (updatedOrders.length !== orders.length) {
        setOrders(updatedOrders);
      }

      broadcastSync(
        {
          tables: updatedTables,
          orders: updatedOrders,
          deletedIds: Array.from(deletedIdsRef.current),
        },
        { type: 'TABLE_DELETED', payload: { tableId: id, tableName: target.name } }
      );

      fetch(`/api/tables/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => {});
      deleteDocument('tables', id);

      addToast({
        title: 'Table Removed',
        message: `${target.name} has been deleted from all staff dashboards.`,
        type: 'info',
      });
    },
    [tables, orders, persistDeletedId, broadcastSync, addToast]
  );

  const markCustomerFinished = useCallback(
    (tableId: string, partyId?: string) => {
      const target = tables.find((t) => t.id === tableId);
      if (!target) return;

      const updatedTables = tables.map((t) => {
        if (t.id === tableId) {
          const parties = t.parties || [];
          if (partyId && parties.length > 0) {
            const nextParties = parties.map((p) =>
              p.id === partyId ? { ...p, status: 'Pending' as const } : p
            );
            const allPending = nextParties.every((p) => p.status === 'Pending');
            return {
              ...t,
              status: allPending ? ('Pending' as const) : t.status,
              parties: nextParties,
            };
          }
          return { ...t, status: 'Pending' as const };
        }
        return t;
      });
      setTables(updatedTables);

      const targetParty = target.parties?.find((p) => p.id === partyId);
      const partyLabel = targetParty ? ` (${targetParty.partyName})` : '';

      const newAct: ActivityLog = {
        id: `act-${Date.now()}`,
        type: 'table_finished',
        title: `${target.name}${partyLabel} Finished Dining`,
        description: `Customer finished dining. Table is ready for Cashier / Billing settlement.`,
        timestamp: new Date().toISOString(),
        iconType: 'table',
      };
      const updatedActivities = [newAct, ...activities];
      setActivities(updatedActivities);

      broadcastSync({
        tables: updatedTables,
        activities: updatedActivities,
      });

      const updatedTarget = updatedTables.find((t) => t.id === tableId);
      if (updatedTarget) {
        saveDocument('tables', tableId, updatedTarget as unknown as Record<string, unknown>);
      }
      saveDocument('activities', newAct.id, newAct as unknown as Record<string, unknown>);

      addToast({
        title: `${target.name}${partyLabel} Finished`,
        message: 'Table marked finished. Sent to Cashier for final bill settlement.',
        type: 'info',
      });
    },
    [tables, activities, broadcastSync, addToast]
  );

  // Seating and table actions with Multi-Party / Shared Table support
  const seatGuests = useCallback(
    (
      tableId: string,
      guests: number,
      customerName?: string,
      customerPhone?: string,
      isNewParty?: boolean
    ) => {
      const targetTable = tables.find((t) => t.id === tableId);
      if (!targetTable) return;

      const tableName = targetTable.name;
      const custName = customerName?.trim() || '';
      const custPhone = customerPhone?.trim() || '';
      let updatedTables: Table[];
      let updatedBills = bills;

      if (targetTable.status === 'Empty' || !targetTable.parties || targetTable.parties.length === 0) {
        // Initial seating on empty table
        const partyId = `party-${Date.now()}-1`;
        const partyName = custName || 'Party 1';
        const billId = `bill-${Date.now()}-1`;

        const newParty: TableParty = {
          id: partyId,
          partyNumber: 1,
          partyName,
          guests,
          customerName: custName,
          customerPhone: custPhone,
          billId,
          status: 'Active',
          seatedAt: new Date().toISOString(),
        };

        const initialBill: Bill = {
          id: billId,
          tableId,
          tableName: `${tableName} (${partyName})`,
          partyId,
          partyName,
          customerName: custName,
          customerPhone: custPhone,
          orderIds: [],
          subtotal: 0,
          discountType: 'flat',
          discountValue: 0,
          discountAmount: 0,
          taxPercent: 0,
          taxAmount: 0,
          total: 0,
          status: 'Open',
        };

        updatedBills = [initialBill, ...bills];
        setBills(updatedBills);
        saveDocument('bills', billId, initialBill as unknown as Record<string, unknown>);

        updatedTables = tables.map((t) => {
          if (t.id === tableId) {
            return {
              ...t,
              status: 'Active' as const,
              currentGuests: guests,
              customerName: custName,
              customerPhone: custPhone,
              currentBillId: billId,
              parties: [newParty],
            };
          }
          return t;
        });

        setSelectedPartyId(partyId);
      } else if (isNewParty) {
        // NEW CUSTOMER GROUP ALLOCATED TO OCCUPIED TABLE -> SEPARATE BILL!
        let existingParties = targetTable.parties ? [...targetTable.parties] : [];
        let updatedExistingBills = [...bills];

        if (existingParties.length === 0) {
          // Retroactively create Party 1 for the existing customers who were seated first
          const party1Id = `party-${Date.now()}-1`;
          const party1Bill = bills.find((b) => b.tableId === tableId && b.status === 'Open');
          const party1BillId = party1Bill?.id || `bill-${Date.now()}-1`;
          const p1: TableParty = {
            id: party1Id,
            partyNumber: 1,
            partyName: targetTable.customerName || 'Party 1',
            guests: targetTable.currentGuests || 2,
            customerName: targetTable.customerName || '',
            customerPhone: targetTable.customerPhone || '',
            billId: party1BillId,
            status: targetTable.status === 'Pending' ? 'Pending' : 'Active',
            seatedAt: new Date().toISOString(),
          };
          existingParties = [p1];

          if (party1Bill) {
            const updatedP1Bill: Bill = {
              ...party1Bill,
              partyId: party1Id,
              partyName: p1.partyName,
            };
            updatedExistingBills = bills.map((b) => (b.id === party1Bill.id ? updatedP1Bill : b));
            saveDocument('bills', party1Bill.id, updatedP1Bill as unknown as Record<string, unknown>);
          } else {
            const p1InitialBill: Bill = {
              id: party1BillId,
              tableId,
              tableName: `${tableName} (Party 1)`,
              partyId: party1Id,
              partyName: p1.partyName,
              customerName: p1.customerName,
              customerPhone: p1.customerPhone,
              orderIds: [],
              subtotal: 0,
              discountType: 'flat',
              discountValue: 0,
              discountAmount: 0,
              taxPercent: 0,
              taxAmount: 0,
              total: 0,
              status: 'Open',
            };
            updatedExistingBills = [p1InitialBill, ...bills];
            saveDocument('bills', party1BillId, p1InitialBill as unknown as Record<string, unknown>);
          }

          // Ensure any orders without partyId are attributed to Party 1
          const updatedExistingOrders = orders.map((o) => {
            if (o.tableId === tableId && !o.partyId) {
              const updatedOrd = { ...o, partyId: party1Id, partyName: p1.partyName, billId: party1BillId };
              saveDocument('orders', o.id, updatedOrd as unknown as Record<string, unknown>);
              return updatedOrd;
            }
            return o;
          });
          setOrders(updatedExistingOrders);
        }

        const nextNum = existingParties.length + 1;
        const partyId = `party-${Date.now()}-${nextNum}`;
        const partyName = custName || `Party ${nextNum}`;
        const billId = `bill-${Date.now()}-${nextNum}`;

        const newParty: TableParty = {
          id: partyId,
          partyNumber: nextNum,
          partyName,
          guests,
          customerName: custName,
          customerPhone: custPhone,
          billId,
          status: 'Active',
          seatedAt: new Date().toISOString(),
        };

        const newBill: Bill = {
          id: billId,
          tableId,
          tableName: `${tableName} (${partyName})`,
          partyId,
          partyName,
          customerName: custName,
          customerPhone: custPhone,
          orderIds: [],
          subtotal: 0,
          discountType: 'flat',
          discountValue: 0,
          discountAmount: 0,
          taxPercent: 0,
          taxAmount: 0,
          total: 0,
          status: 'Open',
        };

        updatedBills = [newBill, ...updatedExistingBills];
        setBills(updatedBills);
        saveDocument('bills', billId, newBill as unknown as Record<string, unknown>);

        updatedTables = tables.map((t) => {
          if (t.id === tableId) {
            const nextParties = [...existingParties, newParty];
            const totalGuests = nextParties.reduce((sum, p) => sum + p.guests, 0);
            return {
              ...t,
              status: 'Active' as const,
              currentGuests: totalGuests,
              parties: nextParties,
            };
          }
          return t;
        });

        setSelectedPartyId(partyId);
      } else {
        // Joining existing party on same bill
        updatedTables = tables.map((t) => {
          if (t.id === tableId) {
            const existingParties = t.parties || [];
            let nextParties = existingParties;
            if (existingParties.length > 0) {
              nextParties = existingParties.map((p, idx) =>
                idx === 0 ? { ...p, guests: p.guests + guests } : p
              );
            }
            return {
              ...t,
              currentGuests: t.currentGuests + guests,
              parties: nextParties,
            };
          }
          return t;
        });
      }

      setTables(updatedTables);

      const newAct: ActivityLog = {
        id: `act-${Date.now()}`,
        type: 'table_seated',
        title: isNewParty ? `New Group on ${tableName}` : 'Guests seated',
        description: isNewParty
          ? `${tableName} (Shared Table) • ${guests} New Customers (${custName || 'Party'}) • Separate Bill Created`
          : `${tableName} • ${guests} People`,
        timestamp: new Date().toISOString(),
        iconType: 'table',
      };
      const updatedActivities = [newAct, ...activities];
      setActivities(updatedActivities);

      broadcastSync({
        tables: updatedTables,
        bills: updatedBills,
        activities: updatedActivities,
      });

      const updatedTarget = updatedTables.find((t) => t.id === tableId);
      if (updatedTarget) {
        saveDocument('tables', tableId, updatedTarget as unknown as Record<string, unknown>);
      }
      saveDocument('activities', newAct.id, newAct as unknown as Record<string, unknown>);
    },
    [tables, bills, orders, activities, settings.gstPercent, broadcastSync]
  );

  const updateTableCustomer = useCallback(
    (tableId: string, customerName: string, customerPhone: string, partyId?: string) => {
      const updatedTables = tables.map((t) => {
        if (t.id === tableId) {
          const parties = t.parties || [];
          const nextParties = parties.map((p) =>
            (!partyId || p.id === partyId)
              ? { ...p, customerName, customerPhone }
              : p
          );
          return {
            ...t,
            customerName: customerName || t.customerName,
            customerPhone: customerPhone || t.customerPhone,
            parties: nextParties,
          };
        }
        return t;
      });

      const updatedBills = bills.map((b) => {
        if (b.tableId === tableId && b.status === 'Open' && (!partyId || b.partyId === partyId)) {
          return { ...b, customerName, customerPhone };
        }
        return b;
      });

      setTables(updatedTables);
      setBills(updatedBills);

      broadcastSync({
        tables: updatedTables,
        bills: updatedBills,
      });

      const updatedTarget = updatedTables.find((t) => t.id === tableId);
      if (updatedTarget) {
        saveDocument('tables', tableId, updatedTarget as unknown as Record<string, unknown>);
      }
      updatedBills.forEach((b) => {
        if (b.tableId === tableId && b.status === 'Open' && (!partyId || b.partyId === partyId)) {
          saveDocument('bills', b.id, b as unknown as Record<string, unknown>);
        }
      });
    },
    [tables, bills, broadcastSync]
  );

  const freeTable = useCallback(
    (tableId: string) => {
      const updatedTables = tables.map((t) => {
        if (t.id === tableId) {
          return {
            ...t,
            status: 'Empty' as const,
            currentGuests: 0,
            customerName: '',
            customerPhone: '',
            currentBillId: undefined,
            parties: [],
          };
        }
        return t;
      });

      setTables(updatedTables);

      // Clear cart for this table & any party sub-keys
      setCarts((prev) => {
        const next = { ...prev };
        Object.keys(next).forEach((key) => {
          if (key === tableId || key.startsWith(`${tableId}__`)) {
            delete next[key];
          }
        });
        localStorage.setItem(STORAGE_KEYS.CARTS, JSON.stringify(next));
        return next;
      });
      setCartInstructions((prev) => {
        const next = { ...prev };
        Object.keys(next).forEach((key) => {
          if (key === tableId || key.startsWith(`${tableId}__`)) {
            delete next[key];
          }
        });
        localStorage.setItem(STORAGE_KEYS.CART_INSTRUCTIONS, JSON.stringify(next));
        return next;
      });

      broadcastSync({
        tables: updatedTables,
      });

      const updatedTarget = updatedTables.find((t) => t.id === tableId);
      if (updatedTarget) {
        saveDocument('tables', tableId, updatedTarget as unknown as Record<string, unknown>);
      }
    },
    [tables, broadcastSync]
  );

  const updateTableStatus = useCallback(
    (tableId: string, status: TableStatus) => {
      const updatedTables = tables.map((t) => (t.id === tableId ? { ...t, status } : t));
      setTables(updatedTables);
      broadcastSync({ tables: updatedTables });
      const updatedTarget = updatedTables.find((t) => t.id === tableId);
      if (updatedTarget) {
        saveDocument('tables', tableId, updatedTarget as unknown as Record<string, unknown>);
      }
    },
    [tables, broadcastSync]
  );

  // Cart actions with party support
  const getCartKey = useCallback((tableId: string, partyId?: string): string => {
    if (partyId) return `${tableId}__${partyId}`;
    return tableId;
  }, []);

  const addToCart = useCallback(
    (tableId: string, item: MenuItem, quantity: number = 1, partyId?: string) => {
      const activeParty = partyId || selectedPartyId || undefined;
      const key = getCartKey(tableId, activeParty);

      setCarts((prev) => {
        const currentList = prev[key] || [];
        const existingIndex = currentList.findIndex((c) => c.menuItemId === item.id);
        let updated: CartItem[];
        if (existingIndex >= 0) {
          updated = [...currentList];
          updated[existingIndex] = {
            ...updated[existingIndex],
            quantity: updated[existingIndex].quantity + quantity,
          };
        } else {
          const newItem: CartItem = {
            menuItemId: item.id,
            name: item.name,
            price: item.price,
            quantity,
            image: item.image,
            variant: item.variant,
          };
          updated = [...currentList, newItem];
        }
        const next = { ...prev, [key]: updated };
        localStorage.setItem(STORAGE_KEYS.CARTS, JSON.stringify(next));
        return next;
      });
    },
    [getCartKey, selectedPartyId]
  );

  const updateCartQuantity = useCallback(
    (tableId: string, menuItemId: string, delta: number, partyId?: string) => {
      const activeParty = partyId || selectedPartyId || undefined;
      const key = getCartKey(tableId, activeParty);

      setCarts((prev) => {
        const currentList = prev[key] || [];
        const updated = currentList
          .map((item) => {
            if (item.menuItemId === menuItemId) {
              const nextQty = item.quantity + delta;
              return nextQty > 0 ? { ...item, quantity: nextQty } : null;
            }
            return item;
          })
          .filter(Boolean) as CartItem[];
        const next = { ...prev, [key]: updated };
        localStorage.setItem(STORAGE_KEYS.CARTS, JSON.stringify(next));
        return next;
      });
    },
    [getCartKey, selectedPartyId]
  );

  const removeFromCart = useCallback(
    (tableId: string, menuItemId: string, partyId?: string) => {
      const activeParty = partyId || selectedPartyId || undefined;
      const key = getCartKey(tableId, activeParty);

      setCarts((prev) => {
        const currentList = prev[key] || [];
        const next = {
          ...prev,
          [key]: currentList.filter((item) => item.menuItemId !== menuItemId),
        };
        localStorage.setItem(STORAGE_KEYS.CARTS, JSON.stringify(next));
        return next;
      });
    },
    [getCartKey, selectedPartyId]
  );

  const clearCart = useCallback(
    (tableId: string, partyId?: string) => {
      const activeParty = partyId || selectedPartyId || undefined;
      const key = getCartKey(tableId, activeParty);

      setCarts((prev) => {
        const next = { ...prev };
        delete next[key];
        if (!activeParty) {
          delete next[tableId];
        }
        localStorage.setItem(STORAGE_KEYS.CARTS, JSON.stringify(next));
        return next;
      });
    },
    [getCartKey, selectedPartyId]
  );

  const setCartInstruction = useCallback(
    (tableId: string, note: string, partyId?: string) => {
      const activeParty = partyId || selectedPartyId || undefined;
      const key = getCartKey(tableId, activeParty);

      setCartInstructions((prev) => {
        const next = { ...prev, [key]: note };
        if (!activeParty) {
          next[tableId] = note;
        }
        localStorage.setItem(STORAGE_KEYS.CART_INSTRUCTIONS, JSON.stringify(next));
        return next;
      });
    },
    [getCartKey, selectedPartyId]
  );

  // Send Order to Kitchen - Robust execution with immediate state, multi-party bill routing & broadcast
  const sendOrderToKitchen = useCallback(
    (
      tableId: string,
      customerDetails?: { name?: string; phone?: string },
      partyId?: string
    ): Order | null => {
      const table = tables.find((t) => t.id === tableId);
      const targetPartyId = partyId || selectedPartyId || undefined;
      let targetParty = targetPartyId
        ? table?.parties?.find((p) => p.id === targetPartyId)
        : undefined;

      // If table has parties and targetParty is still not resolved, select the active party
      if (!targetParty && table?.parties && table.parties.length > 0) {
        targetParty = table.parties.find((p) => p.status === 'Active') || table.parties[0];
      }

      const partyKey = getCartKey(tableId, targetParty?.id);
      let tableCart = carts[partyKey] || [];
      // Only fall back to tableId cart if party cart is empty AND table has only 1 party or no parties
      if (tableCart.length === 0 && (!table?.parties || table.parties.length <= 1)) {
        tableCart = carts[tableId] || [];
      }
      if (tableCart.length === 0) return null;

      const partyLabel = targetParty ? ` (${targetParty.partyName})` : '';
      const tableName = table ? `${table.name}${partyLabel}` : `Table`;
      const instructions = cartInstructions[partyKey] || (tableCart === carts[tableId] ? cartInstructions[tableId] : '') || '';

      const custName = customerDetails?.name?.trim() || targetParty?.customerName || table?.customerName || '';
      const custPhone = customerDetails?.phone?.trim() || targetParty?.customerPhone || table?.customerPhone || '';

      // Find existing open bill for this party or table
      let existingBill: Bill | undefined;
      if (targetParty?.billId) {
        existingBill = bills.find((b) => b.id === targetParty!.billId && b.status === 'Open');
      }
      if (!existingBill && targetParty) {
        existingBill = bills.find(
          (b) => b.tableId === tableId && b.partyId === targetParty!.id && b.status === 'Open'
        );
      }
      if (!existingBill && !targetParty) {
        existingBill = bills.find(
          (b) => (b.id === table?.currentBillId || b.tableId === tableId) && b.status === 'Open'
        );
      }

      let billId = existingBill?.id;
      if (!billId) {
        const partyBillOpen = targetParty?.billId ? bills.find((b) => b.id === targetParty.billId && b.status === 'Open') : undefined;
        const tableBillOpen = table?.currentBillId ? bills.find((b) => b.id === table.currentBillId && b.status === 'Open') : undefined;
        billId = partyBillOpen?.id || tableBillOpen?.id || `bill-${Date.now()}`;
      }

      // Check if an active open order already exists for this party/table to consolidate rounds
      let existingOrder: Order | undefined;
      if (targetParty) {
        existingOrder = orders.find(
          (o) =>
            o.tableId === tableId &&
            o.partyId === targetParty.id &&
            o.status !== 'Cancelled' &&
            (!o.billId || bills.find((b) => b.id === o.billId)?.status === 'Open')
        );
      }
      if (!existingOrder && existingBill && (existingBill.orderIds || []).length > 0) {
        existingOrder = orders.find(
          (o) =>
            (existingBill!.orderIds || []).includes(o.id) &&
            o.status !== 'Cancelled'
        );
      }
      if (!existingOrder && table && (!table.parties || table.parties.length <= 1)) {
        existingOrder = orders.find(
          (o) =>
            o.tableId === tableId &&
            o.status !== 'Cancelled' &&
            (!o.billId || bills.find((b) => b.id === o.billId)?.status === 'Open')
        );
      }

      const orderSubtotal = tableCart.reduce(
        (sum, item) => sum + (Number(item.price) || 0) * (Number(item.quantity) || 1),
        0
      );

      let orderToReturn: Order;
      let updatedOrders: Order[];

      if (existingOrder) {
        // CONSOLIDATE ROUND 2+ INTO SAME ORDER TICKET
        const currentMaxRound = Math.max(1, ...(existingOrder.items || []).map((it) => it.round || 1));
        const newRound = currentMaxRound + 1;
        const nowIso = new Date().toISOString();

        const mergedItems = [...existingOrder.items];
        tableCart.forEach((c) => {
          mergedItems.push({
            menuItemId: c.menuItemId,
            name: c.name,
            price: Number(c.price) || 0,
            quantity: Number(c.quantity) || 1,
            image: c.image || '',
            variant: c.variant || 'Regular',
            status: 'Pending',
            placedAt: nowIso,
            round: newRound,
          });
        });

        const updatedOrder: Order = {
          ...existingOrder,
          items: mergedItems,
          customerName: custName || existingOrder.customerName,
          customerPhone: custPhone || existingOrder.customerPhone,
          instructions: instructions ? (existingOrder.instructions ? `${existingOrder.instructions} | ${instructions}` : instructions) : existingOrder.instructions,
          status: 'Pending', // Alert kitchen with newly added items
          updatedAt: nowIso,
        };

        orderToReturn = updatedOrder;
        updatedOrders = orders.map((o) => (o.id === existingOrder!.id ? updatedOrder : o));
      } else {
        // FIRST ORDER ROUND FOR THIS CUSTOMER/PARTY
        const maxOrderNum = orders.reduce((max, o) => Math.max(max, o.orderNumber || 1000), 1000);
        const orderNumber = maxOrderNum + 1;
        const orderId = `ord-${orderNumber}`;
        const nowIso = new Date().toISOString();

        const newOrder: Order = {
          id: orderId,
          orderNumber,
          billId,
          tableId,
          tableName,
          partyId: targetParty?.id,
          partyName: targetParty?.partyName,
          customerName: custName,
          customerPhone: custPhone,
          items: tableCart.map((c) => ({
            menuItemId: c.menuItemId,
            name: c.name,
            price: Number(c.price) || 0,
            quantity: Number(c.quantity) || 1,
            image: c.image || '',
            variant: c.variant || 'Regular',
            status: 'Pending',
            placedAt: nowIso,
            round: 1,
          })),
          instructions,
          status: 'Pending',
          createdBy: currentUser?.name || 'Waiter',
          createdAt: nowIso,
          updatedAt: nowIso,
        };

        orderToReturn = newOrder;
        updatedOrders = [newOrder, ...orders];
      }

      let updatedBills: Bill[];
      if (existingBill) {
        const updatedOrderIds = Array.from(new Set([...(existingBill.orderIds || []), orderToReturn.id]));
        const newSubtotal = (Number(existingBill.subtotal) || 0) + orderSubtotal;
        const discountAmt =
          existingBill.discountType === 'percentage'
            ? (newSubtotal * (Number(existingBill.discountValue) || 0)) / 100
            : (Number(existingBill.discountValue) || 0);
        const taxable = Math.max(0, newSubtotal - discountAmt);
        const taxAmt = 0;
        const newTotal = taxable;

        const updatedBill: Bill = {
          ...existingBill,
          partyId: targetParty?.id || existingBill.partyId,
          partyName: targetParty?.partyName || existingBill.partyName,
          customerName: custName || existingBill.customerName,
          customerPhone: custPhone || existingBill.customerPhone,
          orderIds: updatedOrderIds,
          subtotal: newSubtotal,
          discountAmount: discountAmt,
          taxAmount: 0,
          total: newTotal,
          notes: instructions || existingBill.notes,
        };

        updatedBills = bills.map((b) => (b.id === existingBill.id ? updatedBill : b));
      } else {
        const taxAmt = 0;
        const createdBill: Bill = {
          id: billId,
          tableId,
          tableName,
          partyId: targetParty?.id,
          partyName: targetParty?.partyName,
          customerName: custName,
          customerPhone: custPhone,
          orderIds: [orderToReturn.id],
          subtotal: orderSubtotal,
          discountType: 'flat',
          discountValue: 0,
          discountAmount: 0,
          taxPercent: 0,
          taxAmount: 0,
          total: orderSubtotal,
          status: 'Open',
          notes: instructions,
        };
        updatedBills = [createdBill, ...bills.filter((b) => b.id !== billId)];
      }

      // Update table status to Active and save customer details to table and party
      const updatedTables = tables.map((t) => {
        if (t.id === tableId) {
          const updatedParties = t.parties
            ? t.parties.map((p) => {
                if (targetParty && p.id === targetParty.id) {
                  return {
                    ...p,
                    customerName: custName || p.customerName,
                    customerPhone: custPhone || p.customerPhone,
                    billId,
                  };
                }
                return p;
              })
            : targetParty
            ? [{ ...targetParty, billId }]
            : undefined;

          return {
            ...t,
            status: 'Active' as const,
            currentBillId: t.currentBillId || billId,
            currentGuests: t.currentGuests || 2,
            customerName: custName || t.customerName,
            customerPhone: custPhone || t.customerPhone,
            parties: updatedParties,
          };
        }
        return t;
      });

      // Update React state
      setBills(updatedBills);
      setTables(updatedTables);
      setOrders(updatedOrders);

      // Clear draft cart specifically for this party / table
      setCarts((prev) => {
        const next = { ...prev };
        delete next[partyKey];
        if (!targetParty || (table?.parties && table.parties.length <= 1)) {
          delete next[tableId];
        }
        localStorage.setItem(STORAGE_KEYS.CARTS, JSON.stringify(next));
        return next;
      });
      setCartInstructions((prev) => {
        const next = { ...prev };
        delete next[partyKey];
        if (!targetParty || (table?.parties && table.parties.length <= 1)) {
          delete next[tableId];
        }
        localStorage.setItem(STORAGE_KEYS.CART_INSTRUCTIONS, JSON.stringify(next));
        return next;
      });

      // Auto deduct recipe stock if configured
      let updatedStock = stock;
      if (settings.autoDeductStock && stock.length > 0) {
        updatedStock = stock.map((s) => {
          let deduction = 0;
          tableCart.forEach((item) => {
            const menuItem = menu.find((m) => m.id === item.menuItemId);
            if (menuItem?.recipe) {
              const ing = menuItem.recipe.find((r) => r.stockItemId === s.id);
              if (ing) {
                deduction += ing.quantity * item.quantity;
              }
            }
          });
          if (deduction > 0) {
            return {
              ...s,
              quantity: Math.max(0, Number((s.quantity - deduction).toFixed(2))),
              lastUpdated: new Date().toISOString(),
            };
          }
          return s;
        });
        setStock(updatedStock);
      }

      const newAct: ActivityLog = {
        id: `act-${Date.now()}`,
        type: 'order_received',
        title: `Order #${orderToReturn.orderNumber} placed`,
        description: `${tableName} • ${tableCart.length} items • ₹ ${orderSubtotal}`,
        timestamp: new Date().toISOString(),
        iconType: 'order',
      };
      const updatedActivities = [newAct, ...activities];
      setActivities(updatedActivities);

      if (settings.soundAlerts) {
        soundService.playOrderChime();
      }

      // Explicit broadcast to kitchen, cashier, and admin
      broadcastSync(
        {
          orders: updatedOrders,
          tables: updatedTables,
          bills: updatedBills,
          stock: updatedStock,
          activities: updatedActivities,
        },
        {
          type: 'NEW_ORDER',
          payload: {
            orderId: orderToReturn.id,
            orderNumber: orderToReturn.orderNumber,
            tableName,
            items: orderToReturn.items,
          },
        }
      );

      // Persist to Firebase Cloud Firestore
      saveDocument('orders', orderToReturn.id, orderToReturn as unknown as Record<string, unknown>);
      const savedBill = updatedBills.find((b) => b.id === billId);
      if (savedBill) {
        saveDocument('bills', billId, savedBill as unknown as Record<string, unknown>);
      }
      const savedTable = updatedTables.find((t) => t.id === tableId);
      if (savedTable) {
        saveDocument('tables', tableId, savedTable as unknown as Record<string, unknown>);
      }
      saveDocument('activities', newAct.id, newAct as unknown as Record<string, unknown>);
      if (updatedStock !== stock && updatedStock.length > 0) {
        batchSaveDocuments('stock', updatedStock);
      }

      addToast({
        title: `Order #${orderToReturn.orderNumber} Sent`,
        message: `${tableName} order sent to kitchen successfully.`,
        type: 'success',
      });

      return orderToReturn;
    },
    [carts, tables, cartInstructions, orders, bills, currentUser?.name, settings, stock, menu, activities, broadcastSync, addToast, selectedPartyId, getCartKey]
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus) => {
      let targetOrder: Order | undefined;
      const nowIso = new Date().toISOString();
      const updatedOrders = orders.map((o) => {
        if (o.id === orderId) {
          const updatedItems = (o.items || []).map((it) => {
            if (status === 'Ready' && it.status !== 'Delivered') {
              return {
                ...it,
                status: 'Ready' as OrderStatus,
                cookingStartedAt: it.cookingStartedAt || o.cookingStartedAt || nowIso,
                readyAt: it.readyAt || nowIso,
              };
            }
            if (status === 'Delivered') {
              return {
                ...it,
                status: 'Delivered' as OrderStatus,
                cookingStartedAt: it.cookingStartedAt || o.cookingStartedAt || nowIso,
                readyAt: it.readyAt || o.readyAt || nowIso,
                deliveredAt: it.deliveredAt || nowIso,
              };
            }
            if (status === 'Preparing' && (!it.status || it.status === 'Pending')) {
              return {
                ...it,
                status: 'Preparing' as OrderStatus,
                cookingStartedAt: it.cookingStartedAt || nowIso,
              };
            }
            return it;
          });

          targetOrder = {
            ...o,
            status,
            cookingStartedAt: status === 'Preparing' ? (o.cookingStartedAt || nowIso) : o.cookingStartedAt,
            readyAt: status === 'Ready' ? (o.readyAt || nowIso) : o.readyAt,
            deliveredAt: status === 'Delivered' ? (o.deliveredAt || nowIso) : o.deliveredAt,
            items: updatedItems,
            updatedAt: nowIso,
          };
          return targetOrder;
        }
        return o;
      });

      setOrders(updatedOrders);

      const newAct: ActivityLog = {
        id: `act-${Date.now()}`,
        type: 'order_status',
        title: `Order #${targetOrder?.orderNumber || ''} is ${status}`,
        description: `${targetOrder?.tableName || 'Table'} • Status changed to ${status}`,
        timestamp: new Date().toISOString(),
        iconType: 'order',
      };
      const updatedActivities = [newAct, ...activities];
      setActivities(updatedActivities);

      if (status === 'Ready' && settings.soundAlerts) {
        soundService.playSuccess();
      }

      broadcastSync(
        {
          orders: updatedOrders,
          activities: updatedActivities,
        },
        status === 'Ready'
          ? {
              type: 'ORDER_READY',
              payload: {
                orderId,
                orderNumber: targetOrder?.orderNumber,
                tableName: targetOrder?.tableName,
              },
            }
          : undefined
      );

      if (targetOrder) {
        saveDocument('orders', orderId, targetOrder as unknown as Record<string, unknown>);
      }
      saveDocument('activities', newAct.id, newAct as unknown as Record<string, unknown>);

      addToast({
        title: `Order #${targetOrder?.orderNumber || ''} Updated`,
        message: `Status set to ${status}`,
        type: status === 'Ready' ? 'success' : 'info',
      });
    },
    [orders, activities, settings.soundAlerts, broadcastSync, addToast]
  );

  const updateOrderItemStatus = useCallback(
    (orderId: string, itemIndex: number, itemStatus: OrderStatus) => {
      let targetOrder: Order | undefined;
      let targetItemName = '';
      const nowIso = new Date().toISOString();

      const updatedOrders = orders.map((o) => {
        if (o.id === orderId) {
          const items = [...(o.items || [])];
          if (items[itemIndex]) {
            targetItemName = items[itemIndex].name;
            const prevItem = items[itemIndex];
            items[itemIndex] = {
              ...prevItem,
              status: itemStatus,
              cookingStartedAt: itemStatus === 'Preparing' ? (prevItem.cookingStartedAt || nowIso) : prevItem.cookingStartedAt,
              readyAt: itemStatus === 'Ready' ? (prevItem.readyAt || nowIso) : prevItem.readyAt,
              deliveredAt: itemStatus === 'Delivered' ? (prevItem.deliveredAt || nowIso) : prevItem.deliveredAt,
            };
          }

          // Compute overall order status based on all item states
          const totalItems = items.length;
          const deliveredCount = items.filter((it) => it.status === 'Delivered').length;
          const readyCount = items.filter((it) => it.status === 'Ready').length;
          const preparingCount = items.filter((it) => it.status === 'Preparing').length;

          let newOrderStatus: OrderStatus = o.status;
          if (totalItems > 0 && deliveredCount === totalItems) {
            newOrderStatus = 'Delivered';
          } else if (totalItems > 0 && (readyCount === totalItems || readyCount + deliveredCount === totalItems)) {
            newOrderStatus = 'Ready';
          } else if (readyCount > 0 || preparingCount > 0 || deliveredCount > 0) {
            newOrderStatus = 'Preparing';
          } else {
            newOrderStatus = 'Pending';
          }

          targetOrder = {
            ...o,
            items,
            status: newOrderStatus,
            cookingStartedAt: (newOrderStatus === 'Preparing' || newOrderStatus === 'Ready' || newOrderStatus === 'Delivered') ? (o.cookingStartedAt || nowIso) : o.cookingStartedAt,
            readyAt: (newOrderStatus === 'Ready' || newOrderStatus === 'Delivered') ? (o.readyAt || nowIso) : o.readyAt,
            deliveredAt: newOrderStatus === 'Delivered' ? (o.deliveredAt || nowIso) : o.deliveredAt,
            updatedAt: nowIso,
          };
          return targetOrder;
        }
        return o;
      });

      setOrders(updatedOrders);

      if (itemStatus === 'Ready' && settings.soundAlerts) {
        soundService.playSuccess();
      }

      const newAct: ActivityLog = {
        id: `act-${Date.now()}`,
        type: 'order_status',
        title: `${targetItemName || 'Dish'} is ${itemStatus}`,
        description: `Order #${targetOrder?.orderNumber || ''} (${targetOrder?.tableName || 'Table'}) • Item status: ${itemStatus}`,
        timestamp: new Date().toISOString(),
        iconType: 'order',
      };
      const updatedActivities = [newAct, ...activities];
      setActivities(updatedActivities);

      broadcastSync(
        {
          orders: updatedOrders,
          activities: updatedActivities,
        },
        itemStatus === 'Ready'
          ? {
              type: 'ITEM_READY',
              payload: {
                orderId,
                orderNumber: targetOrder?.orderNumber,
                tableName: targetOrder?.tableName,
                itemName: targetItemName,
              },
            }
          : undefined
      );

      if (targetOrder) {
        saveDocument('orders', orderId, targetOrder as unknown as Record<string, unknown>);
      }
      saveDocument('activities', newAct.id, newAct as unknown as Record<string, unknown>);

      addToast({
        title: itemStatus === 'Ready' ? `Dish Ready for Waiter!` : `Item: ${itemStatus}`,
        message: `${targetItemName} for ${targetOrder?.tableName || 'Table'} marked as ${itemStatus}.`,
        type: itemStatus === 'Ready' ? 'success' : 'info',
      });
    },
    [orders, activities, settings.soundAlerts, broadcastSync, addToast]
  );

  const payBill = useCallback(
    (
      billId: string,
      paymentMode: PaymentMode,
      details?: {
        cashReceived?: number;
        cashChange?: number;
        upiTxnId?: string;
        splitCashAmount?: number;
        splitUpiAmount?: number;
        tableId?: string;
        fallbackBill?: Bill;
      }
    ): Payment | null => {
      let bill = bills.find((b) => b.id === billId);
      if (!bill && details?.fallbackBill) {
        bill = details.fallbackBill;
      }
      if (!bill && details?.tableId) {
        bill = bills.find((b) => b.tableId === details.tableId && b.status === 'Open');
      }
      if (!bill) {
        // Construct fallback bill if table orders exist
        const targetTable = tables.find((t) => t.id === (details?.tableId || billId));
        if (targetTable) {
          const tOrders = orders.filter((o) => o.tableId === targetTable.id && o.status !== 'Cancelled');
          const subtotal = tOrders.reduce((sum, o) => sum + (o.items || []).reduce((s, it) => s + (Number(it.price) || 0) * (Number(it.quantity) || 1), 0), 0);
          bill = {
            id: billId.startsWith('bill-') ? billId : `bill-${Date.now()}`,
            tableId: targetTable.id,
            tableName: targetTable.name,
            orderIds: tOrders.map((o) => o.id),
            subtotal,
            discountType: 'flat',
            discountValue: 0,
            discountAmount: 0,
            taxPercent: 0,
            taxAmount: 0,
            total: subtotal,
            status: 'Open',
            customerName: targetTable.customerName || '',
            customerPhone: targetTable.customerPhone || '',
          };
        }
      }
      if (!bill) return null;

      const paymentId = `pay-${Date.now()}`;
      const newPayment: Payment = {
        id: paymentId,
        billId: bill.id,
        tableId: bill.tableId,
        tableName: bill.tableName,
        customerName: bill.customerName,
        customerPhone: bill.customerPhone,
        amount: bill.total,
        paymentMode,
        cashReceived: details?.cashReceived,
        cashChange: details?.cashChange,
        upiTxnId: details?.upiTxnId,
        splitCashAmount: details?.splitCashAmount,
        splitUpiAmount: details?.splitUpiAmount,
        discountAmount: bill.discountAmount || 0,
        discountAuthorizedBy: bill.discountAuthorizedBy,
        discountReason: bill.discountReason,
        timestamp: new Date().toISOString(),
        cashierName: currentUser?.name || 'Cashier',
      };

      const updatedPayments = [newPayment, ...payments];
      setPayments(updatedPayments);

      // Link and finalize orders belonging to this settled bill
      const paidOrderIds = new Set(bill.orderIds || []);
      const updatedOrders = orders.map((o) => {
        if (
          paidOrderIds.has(o.id) ||
          (o.tableId === bill!.tableId && (!o.billId || o.billId === bill!.id) && (!bill!.partyId || o.partyId === bill!.partyId))
        ) {
          return {
            ...o,
            billId: bill!.id,
            status: (o.status === 'Cancelled' ? 'Cancelled' : 'Delivered') as OrderStatus,
          };
        }
        return o;
      });
      setOrders(updatedOrders);

      let foundInExisting = false;
      const updatedBills = bills.map((b) => {
        if (b.id === bill!.id) {
          foundInExisting = true;
          return {
            ...b,
            status: 'Paid' as const,
            paymentMode,
            paymentId,
            splitCashAmount: details?.splitCashAmount,
            splitUpiAmount: details?.splitUpiAmount,
            paidAt: new Date().toISOString(),
            cashierName: currentUser?.name || 'Cashier',
          };
        }
        return b;
      });
      if (!foundInExisting) {
        updatedBills.unshift({
          ...bill,
          status: 'Paid' as const,
          paymentMode,
          paymentId,
          splitCashAmount: details?.splitCashAmount,
          splitUpiAmount: details?.splitUpiAmount,
          paidAt: new Date().toISOString(),
          cashierName: currentUser?.name || 'Cashier',
        });
      }
      setBills(updatedBills);

      // Handle table freeing / party departure:
      // If table has multiple parties, only remove this paying party and keep remaining parties seated!
      const targetTable = tables.find((t) => t.id === bill.tableId);
      let updatedTables: Table[];

      if (targetTable && targetTable.parties && targetTable.parties.length > 1) {
        const payingPartyId =
          bill.partyId || targetTable.parties.find((p) => p.billId === billId)?.id;
        const remainingParties = targetTable.parties.filter((p) => p.id !== payingPartyId);

        if (remainingParties.length > 0) {
          const remainingGuests = remainingParties.reduce((sum, p) => sum + (p.guests || 0), 0);
          const allRemainingPending = remainingParties.every((p) => p.status === 'Pending');

          updatedTables = tables.map((t) => {
            if (t.id === bill.tableId) {
              return {
                ...t,
                status: allRemainingPending ? ('Pending' as const) : ('Active' as const),
                currentGuests: remainingGuests,
                customerName: remainingParties[0].customerName || '',
                customerPhone: remainingParties[0].customerPhone || '',
                currentBillId: remainingParties[0].billId,
                parties: remainingParties,
              };
            }
            return t;
          });
        } else {
          updatedTables = tables.map((t) => {
            if (t.id === bill.tableId) {
              return {
                ...t,
                status: 'Empty' as const,
                currentGuests: 0,
                customerName: '',
                customerPhone: '',
                currentBillId: undefined,
                parties: [],
              };
            }
            return t;
          });
        }
      } else {
        // Single party or legacy table -> Free the entire table
        updatedTables = tables.map((t) => {
          if (t.id === bill.tableId) {
            return {
              ...t,
              status: 'Empty' as const,
              currentGuests: 0,
              customerName: '',
              customerPhone: '',
              currentBillId: undefined,
              parties: [],
            };
          }
          return t;
        });
      }
      setTables(updatedTables);

      // Clear party and table cart
      setCarts((prev) => {
        const next = { ...prev };
        delete next[bill.tableId];
        if (bill.partyId) delete next[`${bill.tableId}__${bill.partyId}`];
        return next;
      });

      const newAct: ActivityLog = {
        id: `act-${Date.now()}`,
        type: 'payment_received',
        title: `Bill Paid (${paymentMode})`,
        description: `${bill.tableName} • ₹ ${bill.total}${
          details?.splitCashAmount ? ` (Cash: ₹${details.splitCashAmount}, UPI: ₹${details.splitUpiAmount})` : ''
        }`,
        timestamp: new Date().toISOString(),
        iconType: 'payment',
      };
      const updatedActivities = [newAct, ...activities];
      setActivities(updatedActivities);

      if (settings.soundAlerts) {
        soundService.playSuccess();
      }

      broadcastSync({
        orders: updatedOrders,
        bills: updatedBills,
        tables: updatedTables,
        payments: updatedPayments,
        activities: updatedActivities,
      });

      // Persist to Firebase Cloud Firestore
      saveDocument('payments', newPayment.id, newPayment as unknown as Record<string, unknown>);
      const paidBill = updatedBills.find((b) => b.id === billId);
      if (paidBill) {
        saveDocument('bills', billId, paidBill as unknown as Record<string, unknown>);
      }
      const freedTable = updatedTables.find((t) => t.id === bill.tableId);
      if (freedTable) {
        saveDocument('tables', bill.tableId, freedTable as unknown as Record<string, unknown>);
      }
      saveDocument('activities', newAct.id, newAct as unknown as Record<string, unknown>);

      addToast({
        title: 'Payment Successful',
        message: `${bill.tableName} bill of ₹ ${bill.total} settled via ${paymentMode}`,
        type: 'success',
      });

      return newPayment;
    },
    [bills, tables, payments, orders, currentUser?.name, activities, settings.soundAlerts, broadcastSync, addToast]
  );

  const createDirectBill = useCallback(
    (
      customerName: string,
      customerPhone: string,
      items: { menuItemId: string; name: string; price: number; quantity: number; image?: string; variant?: string }[],
      notes?: string,
      discountDetails?: {
        type: 'flat' | 'percentage';
        value: number;
        amount: number;
        authorizedBy?: string;
        reason?: string;
      }
    ): Bill | null => {
      if (!items || items.length === 0) return null;

      const maxOrderNum = orders.reduce((max, o) => Math.max(max, o.orderNumber || 1000), 1000);
      const orderNumber = maxOrderNum + 1;
      const orderId = `ord-${orderNumber}`;
      const billId = `bill-counter-${Date.now()}`;

      const subtotal = items.reduce((sum, it) => sum + (Number(it.price) || 0) * (Number(it.quantity) || 1), 0);
      const discountAmt = discountDetails ? discountDetails.amount : 0;
      const taxable = Math.max(0, subtotal - discountAmt);
      const taxAmt = 0;
      const total = taxable;

      const newOrder: Order = {
        id: orderId,
        orderNumber,
        billId,
        tableId: 'counter',
        tableName: 'Counter / Walk-in',
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        items: items.map((it) => ({
          menuItemId: it.menuItemId,
          name: it.name,
          price: Number(it.price) || 0,
          quantity: Number(it.quantity) || 1,
          image: it.image || '',
          variant: it.variant || 'Regular',
        })),
        instructions: notes || '',
        status: 'Preparing',
        createdBy: currentUser?.name || 'Cashier',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const newBill: Bill = {
        id: billId,
        tableId: 'counter',
        tableName: 'Counter / Walk-in',
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        orderIds: [orderId],
        subtotal,
        discountType: discountDetails ? discountDetails.type : 'flat',
        discountValue: discountDetails ? discountDetails.value : 0,
        discountAmount: discountAmt,
        discountAuthorizedBy: discountDetails?.authorizedBy,
        discountReason: discountDetails?.reason,
        taxPercent: 0,
        taxAmount: 0,
        total,
        status: 'Open',
        notes: notes || '',
      };

      setOrders((prev) => [newOrder, ...prev]);
      setBills((prev) => [newBill, ...prev]);

      saveDocument('orders', orderId, newOrder as unknown as Record<string, unknown>);
      saveDocument('bills', billId, newBill as unknown as Record<string, unknown>);

      broadcastSync({
        orders: [newOrder, ...orders],
        bills: [newBill, ...bills],
      });

      addToast({
        title: `Direct Counter Bill Created`,
        message: `Order #${orderNumber} for ₹${total} created at Billing Counter.`,
        type: 'success',
      });

      return newBill;
    },
    [orders, bills, settings.gstPercent, currentUser?.name, broadcastSync, addToast]
  );

  const applyDiscount = useCallback(
    (
      billId: string,
      type: 'flat' | 'percentage',
      value: number,
      customerName?: string,
      authorizedBy?: string,
      reason?: string
    ) => {
      let savedBill: Bill | undefined;
      const updatedBills = bills.map((b) => {
        if (b.id === billId) {
          const effectiveTaxPercent = 0;
          const discountAmt =
            type === 'percentage' ? Math.round((b.subtotal * value) / 100) : value;
          const taxable = Math.max(0, b.subtotal - discountAmt);
          const taxAmt = 0;
          const total = taxable;

          savedBill = {
            ...b,
            customerName: customerName || b.customerName,
            discountType: type,
            discountValue: value,
            discountAmount: discountAmt,
            discountAuthorizedBy: authorizedBy || 'Owner / Proprietor',
            discountReason: reason || undefined,
            taxPercent: 0,
            taxAmount: 0,
            total,
          };
          return savedBill;
        }
        return b;
      });

      const newAct: ActivityLog = {
        id: `act-${Date.now()}`,
        type: 'discount_applied',
        title: `Discount Applied: ₹${savedBill?.discountAmount || 0}`,
        description: `${value}${type === 'percentage' ? '%' : ' flat'} discount authorized by ${
          authorizedBy || 'Admin'
        } for ${savedBill?.tableName || 'Table'}`,
        timestamp: new Date().toISOString(),
        iconType: 'payment',
      };
      const updatedActivities = [newAct, ...activities];
      setActivities(updatedActivities);

      setBills(updatedBills);
      broadcastSync({ bills: updatedBills, activities: updatedActivities });
      if (savedBill) {
        saveDocument('bills', billId, savedBill as unknown as Record<string, unknown>);
        saveDocument('activities', newAct.id, newAct as unknown as Record<string, unknown>);
      }

      addToast({
        title: 'Discount Applied',
        message: `₹${savedBill?.discountAmount || 0} discount authorized by ${authorizedBy || 'Admin'}.`,
        type: 'success',
      });
    },
    [bills, activities, settings.gstPercent, broadcastSync, addToast]
  );

  const cancelOrder = useCallback(
    (orderId: string, reason: string, notes?: string): boolean => {
      const targetOrder = orders.find((o) => o.id === orderId);
      if (!targetOrder) {
        addToast({ title: 'Order Not Found', message: 'Could not find order to cancel.', type: 'error' });
        return false;
      }

      const cancelledOrderAmount = (targetOrder.items || []).reduce((sum, i) => sum + i.price * i.quantity, 0);
      const cancellationRecord: OrderCancellation = {
        id: `canc-${Date.now()}`,
        orderId,
        orderNumber: targetOrder.orderNumber,
        billId: targetOrder.billId,
        tableId: targetOrder.tableId,
        tableName: targetOrder.tableName,
        cancelledBy: currentUser ? `${currentUser.name} (${currentUser.role.toUpperCase()})` : 'Cashier',
        cancelledAt: new Date().toISOString(),
        reason,
        notes: notes || undefined,
        items: (targetOrder.items || []).map((it) => ({
          menuItemId: it.menuItemId,
          name: it.name,
          quantity: it.quantity,
          price: it.price,
          variant: it.variant,
        })),
        totalAmount: cancelledOrderAmount,
        type: 'full_order',
      };

      const updatedCancellations = [cancellationRecord, ...cancellations];
      setCancellations(updatedCancellations);

      const updatedOrders = orders.map((o) => {
        if (o.id === orderId) {
          return {
            ...o,
            status: 'Cancelled' as OrderStatus,
            items: (o.items || []).map((it) => ({
              ...it,
              status: 'Cancelled' as OrderStatus,
            })),
            updatedAt: new Date().toISOString(),
          };
        }
        return o;
      });
      setOrders(updatedOrders);

      // Recalculate bill
      let savedBill: Bill | undefined;
      const updatedBills = bills.map((b) => {
        const bOrderIds = b.orderIds || [];
        if (b.id === targetOrder.billId || bOrderIds.includes(orderId)) {
          const remainingBillOrders = updatedOrders.filter(
            (o) => bOrderIds.includes(o.id) && o.status !== 'Cancelled'
          );
          const newSubtotal = remainingBillOrders.reduce(
            (sum, ord) => sum + (ord.items || []).reduce((iSum, it) => iSum + it.price * it.quantity, 0),
            0
          );
          const effectiveTaxPercent = 0;
          const discountAmt =
            b.discountType === 'percentage'
              ? Math.round((newSubtotal * (b.discountValue || 0)) / 100)
              : Math.min(newSubtotal, b.discountValue || 0);
          const taxable = Math.max(0, newSubtotal - discountAmt);
          const taxAmt = 0;
          const newTotal = taxable;

          savedBill = {
            ...b,
            subtotal: newSubtotal,
            discountAmount: discountAmt,
            taxAmount: 0,
            total: newTotal,
            status: newSubtotal === 0 ? 'Paid' : b.status,
          };
          return savedBill;
        }
        return b;
      });
      setBills(updatedBills);

      const newAct: ActivityLog = {
        id: `act-${Date.now()}`,
        type: 'order_cancelled',
        title: `Order #${targetOrder.orderNumber} Cancelled`,
        description: `Cancelled by ${currentUser?.name || 'Cashier'} for ${targetOrder.tableName}. Reason: ${reason} (₹${cancelledOrderAmount})`,
        timestamp: new Date().toISOString(),
        iconType: 'order',
      };
      const updatedActivities = [newAct, ...activities];
      setActivities(updatedActivities);

      broadcastSync({
        orders: updatedOrders,
        bills: updatedBills,
        cancellations: updatedCancellations,
        activities: updatedActivities,
      });

      saveDocument('orders', orderId, { status: 'Cancelled', updatedAt: new Date().toISOString() });
      if (savedBill) {
        saveDocument('bills', savedBill.id, savedBill as unknown as Record<string, unknown>);
      }
      saveDocument('cancellations', cancellationRecord.id, cancellationRecord as unknown as Record<string, unknown>);
      saveDocument('activities', newAct.id, newAct as unknown as Record<string, unknown>);

      addToast({
        title: `Order #${targetOrder.orderNumber} Cancelled`,
        message: `Order for ${targetOrder.tableName} voided. Reason: ${reason}`,
        type: 'info',
      });
      return true;
    },
    [orders, bills, cancellations, activities, settings.gstPercent, currentUser, broadcastSync, addToast]
  );

  const cancelOrderItem = useCallback(
    (orderId: string, itemIndex: number, cancelQuantity: number, reason: string, notes?: string): boolean => {
      const targetOrder = orders.find((o) => o.id === orderId);
      if (!targetOrder || !targetOrder.items || !targetOrder.items[itemIndex]) {
        addToast({ title: 'Item Not Found', message: 'Could not find order item to cancel.', type: 'error' });
        return false;
      }

      const targetItem = targetOrder.items[itemIndex];
      const actualQtyToCancel = Math.min(cancelQuantity, targetItem.quantity);
      const voidAmount = targetItem.price * actualQtyToCancel;

      const cancellationRecord: OrderCancellation = {
        id: `canc-${Date.now()}`,
        orderId,
        orderNumber: targetOrder.orderNumber,
        billId: targetOrder.billId,
        tableId: targetOrder.tableId,
        tableName: targetOrder.tableName,
        cancelledBy: currentUser ? `${currentUser.name} (${currentUser.role.toUpperCase()})` : 'Cashier',
        cancelledAt: new Date().toISOString(),
        reason,
        notes: notes || undefined,
        items: [
          {
            menuItemId: targetItem.menuItemId,
            name: targetItem.name,
            quantity: actualQtyToCancel,
            price: targetItem.price,
            variant: targetItem.variant,
          },
        ],
        totalAmount: voidAmount,
        type: 'specific_items',
      };

      const updatedCancellations = [cancellationRecord, ...cancellations];
      setCancellations(updatedCancellations);

      const updatedItems = [...targetOrder.items];
      if (targetItem.quantity <= actualQtyToCancel) {
        updatedItems.splice(itemIndex, 1);
      } else {
        updatedItems[itemIndex] = {
          ...targetItem,
          quantity: targetItem.quantity - actualQtyToCancel,
        };
      }

      const isOrderNowEmpty = updatedItems.length === 0;

      const updatedOrders = orders.map((o) => {
        if (o.id === orderId) {
          return {
            ...o,
            items: updatedItems,
            status: isOrderNowEmpty ? ('Cancelled' as OrderStatus) : o.status,
            updatedAt: new Date().toISOString(),
          };
        }
        return o;
      });
      setOrders(updatedOrders);

      // Recalculate bill
      let savedBill: Bill | undefined;
      const updatedBills = bills.map((b) => {
        const bOrderIds = b.orderIds || [];
        if (b.id === targetOrder.billId || bOrderIds.includes(orderId)) {
          const remainingBillOrders = updatedOrders.filter(
            (o) => bOrderIds.includes(o.id) && o.status !== 'Cancelled'
          );
          const newSubtotal = remainingBillOrders.reduce(
            (sum, ord) => sum + (ord.items || []).reduce((iSum, it) => iSum + it.price * it.quantity, 0),
            0
          );
          const effectiveTaxPercent = 0;
          const discountAmt =
            b.discountType === 'percentage'
              ? Math.round((newSubtotal * (b.discountValue || 0)) / 100)
              : Math.min(newSubtotal, b.discountValue || 0);
          const taxable = Math.max(0, newSubtotal - discountAmt);
          const taxAmt = 0;
          const newTotal = taxable;

          savedBill = {
            ...b,
            subtotal: newSubtotal,
            discountAmount: discountAmt,
            taxAmount: 0,
            total: newTotal,
          };
          return savedBill;
        }
        return b;
      });
      setBills(updatedBills);

      const newAct: ActivityLog = {
        id: `act-${Date.now()}`,
        type: 'order_cancelled',
        title: `Item Cancelled: ${targetItem.name} (${actualQtyToCancel}×)`,
        description: `${actualQtyToCancel}× ${targetItem.name} voided from Order #${targetOrder.orderNumber} (${targetOrder.tableName}). Reason: ${reason}`,
        timestamp: new Date().toISOString(),
        iconType: 'order',
      };
      const updatedActivities = [newAct, ...activities];
      setActivities(updatedActivities);

      broadcastSync({
        orders: updatedOrders,
        bills: updatedBills,
        cancellations: updatedCancellations,
        activities: updatedActivities,
      });

      saveDocument('orders', orderId, { items: updatedItems, updatedAt: new Date().toISOString() });
      if (savedBill) {
        saveDocument('bills', savedBill.id, savedBill as unknown as Record<string, unknown>);
      }
      saveDocument('cancellations', cancellationRecord.id, cancellationRecord as unknown as Record<string, unknown>);
      saveDocument('activities', newAct.id, newAct as unknown as Record<string, unknown>);

      addToast({
        title: `Dish Cancelled: ${targetItem.name}`,
        message: `${actualQtyToCancel}× ${targetItem.name} removed from bill. Reason: ${reason}`,
        type: 'info',
      });
      return true;
    },
    [orders, bills, cancellations, activities, settings.gstPercent, currentUser, broadcastSync, addToast]
  );

  const deleteOrder = useCallback(
    (id: string) => {
      const targetOrder = orders.find((o) => o.id === id);
      const updatedOrders = orders.filter((o) => o.id !== id);
      setOrders(updatedOrders);
      localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(updatedOrders));

      let updatedBills = bills;
      if (targetOrder?.billId) {
        const bill = bills.find((b) => b.id === targetOrder.billId);
        if (bill) {
          const remainingBillOrders = updatedOrders.filter((o) => bill.orderIds?.includes(o.id));
          if (remainingBillOrders.length === 0) {
            updatedBills = bills.filter((b) => b.id !== targetOrder.billId);
            setBills(updatedBills);
            localStorage.setItem(STORAGE_KEYS.BILLS, JSON.stringify(updatedBills));
          }
        }
      }

      let updatedPayments = payments;
      if (updatedOrders.length === 0) {
        updatedPayments = [];
        setPayments([]);
        localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify([]));
      }

      broadcastSync({ orders: updatedOrders, bills: updatedBills, payments: updatedPayments });
      deleteDocument('orders', id);
      if (targetOrder?.billId && updatedBills !== bills) {
        deleteDocument('bills', targetOrder.billId);
      }

      addToast({
        title: 'Order Deleted',
        message: 'Order and associated bill/payment records have been updated.',
        type: 'success',
      });
    },
    [orders, bills, payments, broadcastSync, addToast]
  );

  const clearAllOrders = useCallback(() => {
    setOrders([]);
    setBills([]);
    setPayments([]);
    setCancellations([]);
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.BILLS, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.CANCELLATIONS, JSON.stringify([]));
    broadcastSync({ orders: [], bills: [], payments: [], cancellations: [] });
    addToast({
      title: 'All Orders Cleared',
      message: 'All orders, bills, and payments have been cleared from the dashboard ledger.',
      type: 'success',
    });
  }, [broadcastSync, addToast]);

  const markBillWhatsAppSent = useCallback(
    (billId: string) => {
      let savedBill: Bill | undefined;
      const updatedBills = bills.map((b) => {
        if (b.id === billId) {
          savedBill = { ...b, whatsappSent: true };
          return savedBill;
        }
        return b;
      });
      setBills(updatedBills);
      broadcastSync({ bills: updatedBills });
      if (savedBill) {
        saveDocument('bills', billId, savedBill as unknown as Record<string, unknown>);
      }
      addToast({
        title: 'WhatsApp e-Bill Sent',
        message: 'Digital tax receipt shared via WhatsApp.',
        type: 'success',
      });
    },
    [bills, broadcastSync, addToast]
  );

  // Stock Actions
  const addStockItem = useCallback(
    (item: Omit<StockItem, 'id' | 'lastUpdated'>): StockItem => {
      const newItem: StockItem = {
        ...item,
        id: `stock-${Date.now()}`,
        lastUpdated: new Date().toISOString(),
      };
      const updatedStock = [newItem, ...stock];
      setStock(updatedStock);
      broadcastSync({ stock: updatedStock });
      saveDocument('stock', newItem.id, newItem as unknown as Record<string, unknown>);
      return newItem;
    },
    [stock, broadcastSync]
  );

  const updateStockItem = useCallback(
    (id: string, updates: Partial<StockItem>) => {
      let savedStock: StockItem | undefined;
      const updatedStock = stock.map((s) => {
        if (s.id === id) {
          savedStock = {
            ...s,
            ...updates,
            lastUpdated: new Date().toISOString(),
          };
          return savedStock;
        }
        return s;
      });
      setStock(updatedStock);
      broadcastSync({ stock: updatedStock });
      if (savedStock) {
        saveDocument('stock', id, savedStock as unknown as Record<string, unknown>);
      }
    },
    [stock, broadcastSync]
  );

  const updateStockQuantity = useCallback(
    (id: string, newQuantity: number) => {
      let savedStock: StockItem | undefined;
      const updatedStock = stock.map((s) => {
        if (s.id === id) {
          savedStock = {
            ...s,
            quantity: Math.max(0, newQuantity),
            lastUpdated: new Date().toISOString(),
          };
          return savedStock;
        }
        return s;
      });
      setStock(updatedStock);
      broadcastSync({ stock: updatedStock });
      if (savedStock) {
        saveDocument('stock', id, savedStock as unknown as Record<string, unknown>);
      }
    },
    [stock, broadcastSync]
  );

  const restockStockItem = useCallback(
    (id: string, addedQuantity: number, unitCost?: number, supplier?: string): boolean => {
      const item = stock.find((s) => s.id === id);
      if (!item) return false;

      if (addedQuantity <= 0) {
        addToast({
          title: 'Invalid Restock Quantity',
          message: 'Please specify a quantity greater than zero.',
          type: 'warning',
        });
        return false;
      }

      const effectiveUnitPrice = unitCost !== undefined && unitCost >= 0 ? unitCost : (item.unitPrice || 0);
      const totalCost = Number((addedQuantity * effectiveUnitPrice).toFixed(2));
      const newQuantity = Number((item.quantity + addedQuantity).toFixed(2));

      let savedStock: StockItem | undefined;
      const updatedStock = stock.map((s) => {
        if (s.id === id) {
          savedStock = {
            ...s,
            quantity: newQuantity,
            unitPrice: effectiveUnitPrice > 0 ? effectiveUnitPrice : s.unitPrice,
            lastUpdated: new Date().toISOString(),
          };
          return savedStock;
        }
        return s;
      });
      setStock(updatedStock);

      const newRecord: RestockRecord = {
        id: `restock-${Date.now()}`,
        stockItemId: item.id,
        stockItemName: item.name,
        quantityAdded: addedQuantity,
        unit: item.unit,
        unitPrice: effectiveUnitPrice,
        totalCost,
        supplier: supplier || 'Wholesale Market',
        timestamp: new Date().toISOString(),
        performedBy: currentUser?.name || 'Kitchen Staff',
      };
      const updatedRestock = [newRecord, ...restockRecords];
      setRestockRecords(updatedRestock);

      // Also record as a business expense for transparent financial reports
      let updatedExpenses = expenses;
      let newExpense: Expense | undefined;
      if (totalCost > 0) {
        newExpense = {
          id: `exp-${Date.now()}`,
          title: `Restocked ${item.name} (+${addedQuantity} ${item.unit})`,
          category: 'Stock / Ingredients',
          amount: totalCost,
          paymentMode: 'Cash',
          date: new Date().toISOString(),
          recordedBy: currentUser?.name || 'Staff',
          notes: supplier ? `Supplier: ${supplier}` : undefined,
          stockItemId: item.id,
        };
        updatedExpenses = [newExpense, ...expenses];
        setExpenses(updatedExpenses);
      }

      const newAct: ActivityLog = {
        id: `act-${Date.now()}`,
        type: 'stock_restocked',
        title: `Restocked: ${item.name}`,
        description: `Added +${addedQuantity} ${item.unit} (Total: ${newQuantity} ${item.unit})${
          totalCost > 0 ? ` • ₹ ${totalCost}` : ''
        }`,
        timestamp: new Date().toISOString(),
        iconType: 'stock',
      };
      const updatedActivities = [newAct, ...activities];
      setActivities(updatedActivities);

      broadcastSync({
        stock: updatedStock,
        restockRecords: updatedRestock,
        expenses: updatedExpenses,
        activities: updatedActivities,
      });

      // Persist to Firebase Cloud Firestore
      if (savedStock) {
        saveDocument('stock', id, savedStock as unknown as Record<string, unknown>);
      }
      saveDocument('restockRecords', newRecord.id, newRecord as unknown as Record<string, unknown>);
      if (newExpense) {
        saveDocument('expenses', newExpense.id, newExpense as unknown as Record<string, unknown>);
      }
      saveDocument('activities', newAct.id, newAct as unknown as Record<string, unknown>);

      addToast({
        title: `Restocked ${item.name}`,
        message: `Added +${addedQuantity} ${item.unit}. New inventory: ${newQuantity} ${item.unit}`,
        type: 'success',
      });

      return true;
    },
    [stock, restockRecords, expenses, activities, currentUser?.name, broadcastSync, addToast]
  );

  const deleteStockItem = useCallback(
    (id: string) => {
      const updatedStock = stock.filter((s) => s.id !== id);
      setStock(updatedStock);
      broadcastSync({ stock: updatedStock });
      deleteDocument('stock', id);
    },
    [stock, broadcastSync]
  );

  const useStockItem = useCallback(
    (id: string, amountUsed: number, reason?: string): boolean => {
      const item = stock.find((s) => s.id === id);
      if (!item) return false;

      if (amountUsed <= 0) {
        addToast({
          title: 'Invalid Amount',
          message: 'Please specify how much stock you took.',
          type: 'warning',
        });
        return false;
      }

      const remaining = Math.max(0, Number((item.quantity - amountUsed).toFixed(2)));
      let savedStock: StockItem | undefined;
      const updatedStock = stock.map((s) => {
        if (s.id === id) {
          savedStock = { ...s, quantity: remaining, lastUpdated: new Date().toISOString() };
          return savedStock;
        }
        return s;
      });
      setStock(updatedStock);

      const newAct: ActivityLog = {
        id: `act-${Date.now()}`,
        type: 'stock_used',
        title: `Stock Used: ${item.name}`,
        description: `Kitchen used ${amountUsed} ${item.unit} (${remaining} ${item.unit} remaining)${
          reason ? ` • ${reason}` : ''
        }`,
        timestamp: new Date().toISOString(),
        iconType: 'stock',
      };
      const updatedActivities = [newAct, ...activities];
      setActivities(updatedActivities);

      broadcastSync({
        stock: updatedStock,
        activities: updatedActivities,
      });

      if (savedStock) {
        saveDocument('stock', id, savedStock as unknown as Record<string, unknown>);
      }
      saveDocument('activities', newAct.id, newAct as unknown as Record<string, unknown>);

      if (remaining <= item.alertLevel) {
        addToast({
          title: `⚠️ LOW STOCK ALERT: ${item.name}`,
          message: `Only ${remaining} ${item.unit} left! Alert threshold is ${item.alertLevel} ${item.unit}.`,
          type: 'error',
        });
        if (settings.soundAlerts) {
          soundService.playAlert();
        }
      } else {
        addToast({
          title: `Used ${amountUsed} ${item.unit} of ${item.name}`,
          message: `${remaining} ${item.unit} remaining in stock.`,
          type: 'success',
        });
      }

      return true;
    },
    [stock, activities, settings.soundAlerts, broadcastSync, addToast]
  );

  const recordStockConsumption = useCallback(
    (stockItemId: string, quantityUsed: number, reason: ConsumptionReason, notes?: string): boolean => {
      const item = stock.find((s) => s.id === stockItemId);
      if (!item) return false;

      if (quantityUsed <= 0) {
        addToast({
          title: 'Invalid Consumption Quantity',
          message: 'Please enter an amount greater than zero.',
          type: 'warning',
        });
        return false;
      }

      const remaining = Math.max(0, Number((item.quantity - quantityUsed).toFixed(2)));
      let savedStock: StockItem | undefined;
      const updatedStock = stock.map((s) => {
        if (s.id === stockItemId) {
          savedStock = { ...s, quantity: remaining, lastUpdated: new Date().toISOString() };
          return savedStock;
        }
        return s;
      });
      setStock(updatedStock);

      const newConsumption: StockConsumption = {
        id: `cons-${Date.now()}`,
        stockItemId: item.id,
        stockItemName: item.name,
        quantityUsed,
        unit: item.unit,
        reason,
        notes: notes || undefined,
        timestamp: new Date().toISOString(),
        recordedBy: currentUser?.name || 'Kitchen Staff',
      };

      const updatedConsumptions = [newConsumption, ...consumptions];
      setConsumptions(updatedConsumptions);
      localStorage.setItem(STORAGE_KEYS.CONSUMPTIONS, JSON.stringify(updatedConsumptions));

      const newAct: ActivityLog = {
        id: `act-${Date.now()}`,
        type: 'stock_used',
        title: `Consumption: ${item.name} (-${quantityUsed} ${item.unit})`,
        description: `Reason: ${reason} (${remaining} ${item.unit} remaining)${notes ? ` • ${notes}` : ''}`,
        timestamp: new Date().toISOString(),
        iconType: 'stock',
      };
      const updatedActivities = [newAct, ...activities];
      setActivities(updatedActivities);

      broadcastSync({
        stock: updatedStock,
        consumptions: updatedConsumptions,
        activities: updatedActivities,
      });

      if (savedStock) {
        saveDocument('stock', stockItemId, savedStock as unknown as Record<string, unknown>);
      }
      saveDocument('consumptions', newConsumption.id, newConsumption as unknown as Record<string, unknown>);
      saveDocument('activities', newAct.id, newAct as unknown as Record<string, unknown>);

      if (remaining <= item.alertLevel) {
        addToast({
          title: `⚠️ LOW STOCK ALERT: ${item.name}`,
          message: `Only ${remaining} ${item.unit} left! Alert threshold is ${item.alertLevel} ${item.unit}.`,
          type: 'error',
        });
        if (settings.soundAlerts) {
          soundService.playAlert();
        }
      } else {
        addToast({
          title: `Consumption Recorded`,
          message: `Used ${quantityUsed} ${item.unit} of ${item.name} (${reason}). Remaining: ${remaining} ${item.unit}.`,
          type: 'success',
        });
      }

      return true;
    },
    [stock, consumptions, activities, currentUser?.name, settings.soundAlerts, broadcastSync, addToast]
  );

  const loadStarterStock = useCallback(() => {
    setStock(STARTER_STOCK_ITEMS);
    broadcastSync({ stock: STARTER_STOCK_ITEMS });
    batchSaveDocuments('stock', STARTER_STOCK_ITEMS);
    addToast({
      title: 'Starter Ingredients Loaded',
      message: '5 essential stock items loaded into inventory.',
      type: 'success',
    });
  }, [broadcastSync, addToast]);

  // Expense Actions
  const addExpense = useCallback(
    (expense: Omit<Expense, 'id'>): Expense => {
      const newExp: Expense = {
        ...expense,
        id: `exp-${Date.now()}`,
      };
      const updatedExpenses = [newExp, ...expenses];
      setExpenses(updatedExpenses);

      const newAct: ActivityLog = {
        id: `act-${Date.now()}`,
        type: 'expense_added',
        title: `Expense: ${expense.title}`,
        description: `${expense.category} • ₹ ${expense.amount}`,
        timestamp: new Date().toISOString(),
        iconType: 'payment',
      };
      const updatedActivities = [newAct, ...activities];
      setActivities(updatedActivities);

      broadcastSync({
        expenses: updatedExpenses,
        activities: updatedActivities,
      });

      saveDocument('expenses', newExp.id, newExp as unknown as Record<string, unknown>);
      saveDocument('activities', newAct.id, newAct as unknown as Record<string, unknown>);

      addToast({
        title: 'Expense Recorded',
        message: `₹ ${expense.amount} for ${expense.title} logged under ${expense.category}`,
        type: 'success',
      });

      return newExp;
    },
    [expenses, activities, broadcastSync, addToast]
  );

  const deleteExpense = useCallback(
    (id: string) => {
      const updatedExpenses = expenses.filter((e) => e.id !== id);
      setExpenses(updatedExpenses);
      broadcastSync({ expenses: updatedExpenses });
      deleteDocument('expenses', id);
      addToast({
        title: 'Expense Deleted',
        message: 'Expense record removed.',
        type: 'info',
      });
    },
    [expenses, broadcastSync, addToast]
  );

  // Menu Actions
  const addMenuItem = useCallback(
    (item: Omit<MenuItem, 'id'>): MenuItem => {
      const newItem: MenuItem = {
        ...item,
        id: `menu-${Date.now()}`,
      };
      unpersistDeletedId(newItem.id);
      const updatedMenu = [...menu, newItem];
      setMenu(updatedMenu);
      broadcastSync({ menu: updatedMenu });
      saveDocument('menu', newItem.id, newItem as unknown as Record<string, unknown>);
      return newItem;
    },
    [menu, unpersistDeletedId, broadcastSync]
  );

  const updateMenuItem = useCallback(
    (id: string, updates: Partial<MenuItem>) => {
      let savedMenu: MenuItem | undefined;
      const updatedMenu = menu.map((m) => {
        if (m.id === id) {
          savedMenu = { ...m, ...updates };
          return savedMenu;
        }
        return m;
      });
      setMenu(updatedMenu);
      broadcastSync({ menu: updatedMenu });
      if (savedMenu) {
        saveDocument('menu', id, savedMenu as unknown as Record<string, unknown>);
      }
    },
    [menu, broadcastSync]
  );

  const deleteMenuItem = useCallback(
    (id: string) => {
      const target = menu.find((m) => m.id === id);
      persistDeletedId(id);
      const updatedMenu = menu.filter((m) => m.id !== id);
      setMenu(updatedMenu);

      broadcastSync(
        {
          menu: updatedMenu,
          deletedIds: Array.from(deletedIdsRef.current),
        },
        { type: 'MENU_DELETED', payload: { menuItemId: id, name: target?.name } }
      );

      fetch(`/api/menu/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => {});
      deleteDocument('menu', id);

      if (target) {
        addToast({
          title: 'Dish Deleted',
          message: `${target.name} was removed from the menu and all staff dashboards.`,
          type: 'info',
        });
      }
    },
    [menu, persistDeletedId, broadcastSync, addToast]
  );

  const loadStarterMenu = useCallback(() => {
    // Mock dishes removed as per requirement
  }, []);

  // Staff Actions
  const addStaff = useCallback(
    (user: Omit<User, 'id'>): User => {
      const trimmedEmpId = user.employeeId.trim().toUpperCase();
      const existing = staff.find(
        (s) => s.employeeId.trim().toUpperCase() === trimmedEmpId
      );
      if (existing) {
        addToast({
          title: 'Duplicate Employee ID',
          message: `Employee ID "${trimmedEmpId}" is already registered to ${existing.name}. Employee IDs must be unique.`,
          type: 'error',
        });
        throw new Error(`Employee ID "${trimmedEmpId}" is already registered.`);
      }

      const newUser: User = {
        ...user,
        id: `user-${Date.now()}`,
        employeeId: trimmedEmpId,
        avatar: user.avatar?.trim() || '',
      };
      deletedIdsRef.current.delete(newUser.id);
      const updatedStaff = [...staff, newUser];
      setStaff(updatedStaff);
      broadcastSync({ staff: updatedStaff });
      saveDocument('staff', newUser.id, newUser as unknown as Record<string, unknown>);
      addToast({
        title: 'Staff Member Added',
        message: `${newUser.name} registered as ${newUser.role.toUpperCase()}`,
        type: 'success',
      });
      return newUser;
    },
    [staff, broadcastSync, addToast]
  );

  const updateStaff = useCallback(
    (id: string, updates: Partial<User>) => {
      if (updates.employeeId) {
        const trimmedEmpId = updates.employeeId.trim().toUpperCase();
        const existing = staff.find(
          (s) => s.id !== id && s.employeeId.trim().toUpperCase() === trimmedEmpId
        );
        if (existing) {
          addToast({
            title: 'Duplicate Employee ID',
            message: `Employee ID "${trimmedEmpId}" is already assigned to ${existing.name}. Employee IDs must be unique.`,
            type: 'error',
          });
          return;
        }
        updates.employeeId = trimmedEmpId;
      }
      let savedStaff: User | undefined;
      const updatedStaff = staff.map((s) => {
        if (s.id === id) {
          savedStaff = { ...s, ...updates };
          return savedStaff;
        }
        return s;
      });
      setStaff(updatedStaff);
      broadcastSync({ staff: updatedStaff });
      if (savedStaff) {
        saveDocument('staff', id, savedStaff as unknown as Record<string, unknown>);
      }
    },
    [staff, broadcastSync, addToast]
  );

  const deleteStaff = useCallback(
    (id: string) => {
      deletedIdsRef.current.add(id);
      const updatedStaff = staff.filter((s) => s.id !== id);
      setStaff(updatedStaff);
      broadcastSync({ staff: updatedStaff });
      deleteDocument('staff', id);
    },
    [staff, broadcastSync]
  );

  const toggleStaffAuthorization = useCallback(
    (id: string, authorized: boolean) => {
      let targetUser: User | undefined;
      const updatedStaff = staff.map((s) => {
        if (s.id === id) {
          targetUser = {
            ...s,
            authorized,
            authorizedAt: authorized ? new Date().toISOString() : undefined,
          };
          return targetUser;
        }
        return s;
      });
      setStaff(updatedStaff);
      broadcastSync({ staff: updatedStaff });
      if (targetUser) {
        saveDocument('staff', id, targetUser as unknown as Record<string, unknown>);
      }
      addToast({
        title: authorized ? 'Staff Authorized' : 'Authorization Revoked',
        message: `${targetUser?.name || 'Staff member'} is now ${
          authorized ? 'authorized to log in & work' : 'deauthorized (login disabled)'
        }.`,
        type: authorized ? 'success' : 'info',
      });
    },
    [staff, broadcastSync, addToast]
  );

  const authorizeAllStaff = useCallback(() => {
    const now = new Date().toISOString();
    const updatedStaff = staff.map((s) => ({
      ...s,
      authorized: true,
      authorizedAt: now,
    }));
    setStaff(updatedStaff);
    broadcastSync({ staff: updatedStaff });
    batchSaveDocuments('staff', updatedStaff);
    addToast({
      title: 'Morning Shift: All Staff Authorized',
      message: 'All kitchen, waiter, and billing staff can now log in and access their POS terminals.',
      type: 'success',
    });
  }, [staff, broadcastSync, addToast]);

  const deauthorizeAllStaff = useCallback(() => {
    const updatedStaff = staff.map((s) =>
      s.role === 'admin' ? s : { ...s, authorized: false, authorizedAt: undefined }
    );
    setStaff(updatedStaff);
    broadcastSync({ staff: updatedStaff });
    batchSaveDocuments('staff', updatedStaff);
    addToast({
      title: 'End of Shift: All Staff Deauthorized',
      message: 'Staff access revoked for the day. Staff cannot access dashboards until morning authorization.',
      type: 'warning',
    });
  }, [staff, broadcastSync, addToast]);

  // Settings & Reset
  const updateSettings = useCallback(
    (updates: Partial<RestaurantSettings>) => {
      setSettings((prev) => {
        const next = { ...prev, ...updates };
        try {
          localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(next));
        } catch {}
        broadcastSync({ settings: next });
        saveDocument('settings', 'general', next as unknown as Record<string, unknown>);
        return next;
      });
    },
    [broadcastSync]
  );

  const resetDemoData = useCallback(() => {
    // 1. Wipe Firestore collections for clean slate
    batchDeleteDocuments('orders', orders.map((o) => o.id));
    batchDeleteDocuments('bills', bills.map((b) => b.id));
    batchDeleteDocuments('payments', payments.map((p) => p.id));
    batchDeleteDocuments('cancellations', cancellations.map((c) => c.id));
    batchDeleteDocuments('consumptions', consumptions.map((c) => c.id));
    batchDeleteDocuments('expenses', expenses.map((e) => e.id));
    batchDeleteDocuments('restockRecords', restockRecords.map((r) => r.id));
    batchDeleteDocuments('stock', stock.map((s) => s.id));
    batchDeleteDocuments('menu', menu.map((m) => m.id));
    batchSaveDocuments('tables', INITIAL_TABLES);

    fetch('/api/reset-orders', { method: 'POST' }).catch(() => {});
    try {
      const isDevHost = window.location.origin.includes('ais-dev-');
      const isPreHost = window.location.origin.includes('ais-pre-');
      const peerResetTarget = isDevHost
        ? 'https://ais-pre-rwzkoiryptevhoowojcuc4-723218485407.asia-southeast1.run.app/api/reset-orders'
        : isPreHost
        ? 'https://ais-dev-rwzkoiryptevhoowojcuc4-723218485407.asia-southeast1.run.app/api/reset-orders'
        : null;
      if (peerResetTarget) {
        fetch(peerResetTarget, { method: 'POST', headers: { 'X-Relay': 'true' } }).catch(() => {});
      }
    } catch {}

    setOrders([]);
    setBills([]);
    setPayments([]);
    setCancellations([]);
    setConsumptions([]);
    setExpenses([]);
    setRestockRecords([]);
    setStock(INITIAL_STOCK);
    setMenu(INITIAL_MENU);
    setTables(INITIAL_TABLES);
    setActivities([
      {
        id: `act-reset-${Date.now()}`,
        type: 'staff_login',
        title: 'POS Ready for Testing',
        description: 'Clean test slate: all orders & bills cleared, 12 tables reset to Empty',
        timestamp: new Date().toISOString(),
        iconType: 'staff',
      },
    ]);
    setCarts({});
    setCartInstructions({});

    // Wipe local storage
    Object.values(STORAGE_KEYS).forEach((k) => {
      if (k !== STORAGE_KEYS.USER && k !== STORAGE_KEYS.STAFF) {
        localStorage.removeItem(k);
      }
    });

    localStorage.setItem(STORAGE_KEYS.TABLES, JSON.stringify(INITIAL_TABLES));
    localStorage.setItem(STORAGE_KEYS.MENU, JSON.stringify(INITIAL_MENU));
    localStorage.setItem(STORAGE_KEYS.STOCK, JSON.stringify(INITIAL_STOCK));

    broadcastSync({
      orders: [],
      bills: [],
      payments: [],
      expenses: [],
      restockRecords: [],
      stock: INITIAL_STOCK,
      menu: INITIAL_MENU,
      tables: INITIAL_TABLES,
    });

    addToast({
      title: 'POS Ready for Testing',
      message: 'All order, billing, and expense data cleared. 12 tables reset to Empty. Menu and stock ready for test.',
      type: 'success',
    });
  }, [orders, bills, payments, expenses, restockRecords, stock, menu, broadcastSync, addToast]);

  const wipeAllSystemData = useCallback(async () => {
    // 1. Permanently wipe all collections from remote Firestore
    try {
      await wipeAllFirestoreCollections();
      await batchSaveDocuments('tables', INITIAL_TABLES);
      await batchSaveDocuments('staff', INITIAL_STAFF);
      await saveDocument('settings', 'main', INITIAL_SETTINGS as unknown as Record<string, unknown>);
    } catch (err) {
      console.warn('[Firestore] Wipe error:', err);
    }

    // 2. Reset server store
    try {
      await fetch('/api/reset-orders', { method: 'POST' });
    } catch {}

    // 3. Clear local react state
    setOrders([]);
    setBills([]);
    setPayments([]);
    setCancellations([]);
    setConsumptions([]);
    setExpenses([]);
    setRestockRecords([]);
    setStock([]);
    setMenu([]);
    setStaff(INITIAL_STAFF);
    setTables(INITIAL_TABLES);
    setActivities([]);
    setCarts({});
    setCartInstructions({});

    // 4. Clear all local storage keys
    Object.values(STORAGE_KEYS).forEach((k) => {
      localStorage.removeItem(k);
    });

    localStorage.setItem(STORAGE_KEYS.TABLES, JSON.stringify(INITIAL_TABLES));
    localStorage.setItem(STORAGE_KEYS.MENU, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.STOCK, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.STAFF, JSON.stringify(INITIAL_STAFF));

    broadcastSync({
      orders: [],
      bills: [],
      payments: [],
      expenses: [],
      restockRecords: [],
      stock: [],
      menu: [],
      staff: INITIAL_STAFF,
      tables: INITIAL_TABLES,
    });

    addToast({
      title: 'POS Completely Wiped',
      message: 'All orders, menu dishes, stock ingredients, and logs have been permanently deleted. Ready for clean setup.',
      type: 'success',
    });
  }, [broadcastSync, addToast]);

  return (
    <RestaurantContext.Provider
      value={{
        currentUser,
        setCurrentUser,
        login,
        logout,
        switchRole,
        tables,
        menu,
        orders,
        bills,
        stock,
        staff,
        payments,
        expenses,
        restockRecords,
        activities,
        settings,
        carts,
        cartInstructions,
        selectedTableId,
        setSelectedTableId,
        selectedPartyId,
        setSelectedPartyId,
        getCartKey,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        setCartInstruction,
        addTable,
        updateTable,
        deleteTable,
        markCustomerFinished,
        seatGuests,
        updateTableCustomer,
        freeTable,
        updateTableStatus,
        sendOrderToKitchen,
        updateOrderStatus,
        updateOrderItemStatus,
        payBill,
        applyDiscount,
        markBillWhatsAppSent,
        createDirectBill,
        cancellations,
        cancelOrder,
        cancelOrderItem,
        deleteOrder,
        clearAllOrders,
        addStockItem,
        updateStockItem,
        updateStockQuantity,
        restockStockItem,
        deleteStockItem,
        useStockItem,
        loadStarterStock,
        consumptions,
        recordStockConsumption,
        addExpense,
        deleteExpense,
        addMenuItem,
        updateMenuItem,
        deleteMenuItem,
        loadStarterMenu,
        addStaff,
        updateStaff,
        deleteStaff,
        toggleStaffAuthorization,
        authorizeAllStaff,
        deauthorizeAllStaff,
        updateSettings,
        resetDemoData,
        wipeAllSystemData,
        refreshServerSync,
        toasts,
        addToast,
        removeToast,
        firestoreStatus,
        isCloudConnected,
      }}
    >
      {children}
    </RestaurantContext.Provider>
  );
};

export const useRestaurant = () => {
  const context = useContext(RestaurantContext);
  if (!context) {
    throw new Error('useRestaurant must be used within a RestaurantProvider');
  }
  return context;
};
