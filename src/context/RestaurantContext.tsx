import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  User,
  UserRole,
  Table,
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
import { soundService } from '../lib/sound';

export interface ToastMessage {
  id: string;
  title: string;
  message?: string;
  type: 'success' | 'info' | 'warning' | 'error';
}

interface RestaurantContextType {
  currentUser: User | null;
  setCurrentUser: (user: User | null) => void;
  login: (employeeId: string, password?: string) => Promise<User | null>;
  logout: () => void;
  switchRole: (role: UserRole) => void;
  lastLoginError: string | null;

  tables: Table[];
  menu: MenuItem[];
  orders: Order[];
  bills: Bill[];
  stock: StockItem[];
  staff: User[];
  payments: Payment[];
  expenses: Expense[];
  restockRecords: RestockRecord[];
  consumptions: StockConsumption[];
  cancellations: OrderCancellation[];
  activities: ActivityLog[];
  settings: RestaurantSettings;

  // Connection & Cloud Status
  firestoreStatus: 'connected' | 'connecting' | 'error';
  isCloudConnected: boolean;
  dbError: string | null;
  isInitialLoading: boolean;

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
  deleteTable: (id: string) => void;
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

  // Order Actions
  sendOrderToKitchen: (
    tableId: string,
    customerDetails?: { name?: string; phone?: string },
    partyId?: string
  ) => Order | null;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  updateOrderItemStatus: (orderId: string, itemIndex: number, status: OrderStatus) => void;
  cancelOrder: (orderId: string, reason: string, notes?: string) => boolean;
  cancelOrderItem: (orderId: string, itemIndex: number, cancelQuantity: number, reason: string, notes?: string) => boolean;

  // Billing Actions
  payBill: (
    billIdOrBill: string | Bill,
    paymentMode: PaymentMode,
    details?: {
      cashReceived?: number;
      cashChange?: number;
      upiTxnId?: string;
      splitCashAmount?: number;
      splitUpiAmount?: number;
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

  // Stock Actions
  addStockItem: (item: Omit<StockItem, 'id' | 'lastUpdated'>) => StockItem;
  updateStockItem: (id: string, updates: Partial<StockItem>) => void;
  updateStockQuantity: (id: string, newQuantity: number) => void;
  restockStockItem: (id: string, addedQuantity: number, unitCost?: number, supplier?: string) => boolean;
  deleteStockItem: (id: string) => void;
  useStockItem: (id: string, amountUsed: number, reason?: string) => boolean;
  loadStarterStock: () => void;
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
  refreshServerSync: (customToken?: string) => Promise<void>;
  logActivity: (activity: Omit<ActivityLog, 'id' | 'timestamp'>) => void;

  // Notifications
  toasts: ToastMessage[];
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  removeToast: (id: string) => void;
}

const RestaurantContext = createContext<RestaurantContextType | undefined>(undefined);

// One-time cleanup of legacy localStorage business data keys
const LEGACY_STORAGE_KEYS = [
  'pos_tables_v5', 'pos_menu_v5', 'pos_orders_v5', 'pos_bills_v5',
  'pos_stock_v5', 'pos_staff_v5', 'pos_payments_v5', 'pos_expenses_v5',
  'pos_restock_v5', 'pos_activities_v5', 'pos_settings_v5', 'pos_carts_v5',
  'pos_cart_instructions_v5', 'pos_consumptions_v5', 'pos_cancellations_v5',
  'gl_pos_v5_tables', 'gl_pos_v5_menu', 'gl_pos_v5_orders', 'gl_pos_v5_bills',
  'gl_pos_v5_stock', 'gl_pos_v5_staff', 'gl_pos_v5_payments', 'gl_pos_v5_expenses',
  'gl_pos_v5_restock', 'gl_pos_v5_activities', 'gl_pos_v5_settings', 'gl_pos_v5_carts',
  'gl_pos_v5_cart_instructions', 'gl_pos_v5_consumptions', 'gl_pos_v5_cancellations',
];

if (typeof window !== 'undefined') {
  try {
    LEGACY_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
  } catch {}
}

const AUTH_USER_KEY = 'vaa_pos_auth_user';
const AUTH_TOKEN_KEY = 'vaa_pos_auth_token';

export const RestaurantProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // 1. Authentication State
  const [authToken, setAuthToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem(AUTH_TOKEN_KEY);
    } catch {
      return null;
    }
  });

  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const stored = localStorage.getItem(AUTH_USER_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  // 2. Canonical Business State (Initial state is EMPTY - NEVER mock data)
  const [tables, setTables] = useState<Table[]>([]);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [stock, setStock] = useState<StockItem[]>([]);
  const [staff, setStaff] = useState<User[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [restockRecords, setRestockRecords] = useState<RestockRecord[]>([]);
  const [consumptions, setConsumptions] = useState<StockConsumption[]>([]);
  const [cancellations, setCancellations] = useState<OrderCancellation[]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [settings, setSettings] = useState<RestaurantSettings>({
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
    discountAuthorizers: ['Owner / Proprietor', 'General Manager', 'Restaurant Manager', 'Senior Admin'],
    menuCategories: ['Main Course', 'Starters', 'Beverages', 'Desserts', 'Breads', 'Biryani', 'Snacks', 'Soups'],
  });

  // Ephemeral Cart State (in-memory per browser session)
  const [carts, setCarts] = useState<{ [tableId: string]: CartItem[] }>({});
  const [cartInstructions, setCartInstructions] = useState<{ [tableId: string]: string }>({});
  const [selectedTableId, setSelectedTableId] = useState<string | null>('table-1');
  const [selectedPartyId, setSelectedPartyId] = useState<string | null>(null);

  // Status & Connectivity
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);
  const [sseConnected, setSseConnected] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [lastLoginError, setLastLoginError] = useState<string | null>(null);

  // Refs to track in-flight mutations, tombstones and sync timestamps
  const inFlightMutationsRef = useRef<Set<string>>(new Set());
  const tombstonesRef = useRef<Map<string, { version: number; time: number }>>(new Map());
  const lastSyncedAtRef = useRef<string>(new Date(0).toISOString());
  const prevOrdersMapRef = useRef<Map<string, Order>>(new Map());

  // Toast Helper
  const addToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Authorized HTTP Fetcher Helper
  const authFetch = useCallback(
    async (url: string, options: RequestInit = {}): Promise<Response> => {
      const headers = new Headers(options.headers || {});
      const activeToken =
        authToken || (typeof window !== 'undefined' ? localStorage.getItem(AUTH_TOKEN_KEY) : null);
      if (activeToken) {
        headers.set('Authorization', `Bearer ${activeToken}`);
      }
      if (!headers.has('Content-Type') && options.body && typeof options.body === 'string') {
        headers.set('Content-Type', 'application/json');
      }

      try {
        const res = await fetch(url, { ...options, headers });
        if (res.status === 503) {
          setDbError('Database connection problem, retrying...');
        } else if (res.status === 401) {
          console.warn('[Auth] Session expired or invalid');
        } else {
          setDbError(null);
        }
        return res;
      } catch (err: any) {
        setDbError('Server unreachable. Retrying connection...');
        throw err;
      }
    },
    [authToken]
  );

  // Apply Single Row Upsert/Delete by Version
  const applyRowEvent = useCallback(
    (resource: string, id: string, action: 'upsert' | 'delete', version: number, row?: any) => {
      if (inFlightMutationsRef.current.has(id)) {
        return;
      }

      // Late upsert guard: if row was deleted locally and incoming upsert is older or equal, ignore
      const tombstone = tombstonesRef.current.get(id);
      if (action === 'upsert' && tombstone && version <= tombstone.version) {
        return;
      }

      if (action === 'delete') {
        tombstonesRef.current.set(id, { version: Math.max(version, tombstone?.version || 0), time: Date.now() });
      }

      const updateList = <T extends { id: string; version?: number }>(
        prevList: T[],
        setList: React.Dispatch<React.SetStateAction<T[]>>
      ) => {
        if (action === 'delete') {
          setList(prevList.filter((item) => item.id !== id));
          return;
        }

        if (action === 'upsert' && row) {
          const index = prevList.findIndex((item) => item.id === id);
          if (index === -1) {
            setList([...prevList, row]);
          } else {
            const currentItem = prevList[index];
            const currentVersion = currentItem.version ?? 0;
            if (version > currentVersion || version === 0) {
              const nextList = [...prevList];
              nextList[index] = row;
              setList(nextList);
            }
          }
        }
      };

      switch (resource) {
        case 'tables': updateList(tables, setTables); break;
        case 'menu': updateList(menu, setMenu); break;
        case 'orders': {
          if (action === 'upsert' && row) {
            const prevMap = prevOrdersMapRef.current;
            if (!prevMap.has(id)) {
              soundService.playOrderChime();
              addToast({
                title: `New Order #${row.orderNumber || ''}`,
                message: `${row.tableName || 'Table'} sent items to Kitchen`,
                type: 'info',
              });
            } else {
              const oldOrd = prevMap.get(id);
              if (oldOrd && oldOrd.status !== 'Ready' && row.status === 'Ready') {
                soundService.playSuccess();
                addToast({
                  title: `Order #${row.orderNumber || ''} Ready!`,
                  message: `${row.tableName || 'Table'} is ready to be served.`,
                  type: 'success',
                });
              }
            }
            prevMap.set(id, row);
          }
          updateList(orders, setOrders);
          break;
        }
        case 'bills': updateList(bills, setBills); break;
        case 'stock': updateList(stock, setStock); break;
        case 'staff': updateList(staff, setStaff); break;
        case 'payments': updateList(payments, setPayments); break;
        case 'expenses': updateList(expenses, setExpenses); break;
        case 'restockRecords': updateList(restockRecords, setRestockRecords); break;
        case 'consumptions': updateList(consumptions, setConsumptions); break;
        case 'cancellations': updateList(cancellations, setCancellations); break;
        case 'activities': updateList(activities, setActivities); break;
        case 'settings': {
          if (row) {
            setSettings((prev) => (row.version >= (prev as any).version ? { ...prev, ...row } : prev));
          }
          break;
        }
      }
    },
    [
      tables, menu, orders, bills, stock, staff, payments, expenses,
      restockRecords, consumptions, cancellations, activities, addToast
    ]
  );

  // Initial Snapshot Sync
  const refreshServerSync = useCallback(
    async (customToken?: string) => {
      try {
        const activeToken =
          customToken ||
          authToken ||
          (typeof window !== 'undefined' ? localStorage.getItem(AUTH_TOKEN_KEY) : null);
        const headers: Record<string, string> = {};
        if (activeToken) {
          headers['Authorization'] = `Bearer ${activeToken}`;
        }
        const res = await fetch('/api/sync', { headers });
        if (res.ok) {
          const data = await res.json();
          if (data.serverTime) lastSyncedAtRef.current = data.serverTime;

          if (Array.isArray(data.tables)) setTables(data.tables);
          if (Array.isArray(data.menu)) setMenu(data.menu);
          if (Array.isArray(data.orders)) {
            setOrders(data.orders);
            const map = new Map<string, Order>();
            data.orders.forEach((o: Order) => map.set(o.id, o));
            prevOrdersMapRef.current = map;
          }
          if (Array.isArray(data.bills)) setBills(data.bills);
          if (Array.isArray(data.stock)) setStock(data.stock);
          if (Array.isArray(data.staff)) setStaff(data.staff);
          if (Array.isArray(data.payments)) setPayments(data.payments);
          if (Array.isArray(data.expenses)) setExpenses(data.expenses);
          if (Array.isArray(data.restockRecords)) setRestockRecords(data.restockRecords);
          if (Array.isArray(data.consumptions)) setConsumptions(data.consumptions);
          if (Array.isArray(data.cancellations)) setCancellations(data.cancellations);
          if (Array.isArray(data.activities)) setActivities(data.activities);
          if (Array.isArray(data.settings) && data.settings[0]) {
            setSettings(data.settings[0]);
          }
          setDbError(null);
        }
      } catch (err: any) {
        console.warn('[Sync Error]', err);
      } finally {
        setIsInitialLoading(false);
      }
    },
    [authToken]
  );

  // Delta Sync on Tab Focus / Reconnect
  const fetchDeltaSync = useCallback(async () => {
    try {
      const res = await authFetch(`/api/delta?since=${encodeURIComponent(lastSyncedAtRef.current)}`);
      if (res.ok) {
        const data = await res.json();
        if (data.serverTime) lastSyncedAtRef.current = data.serverTime;
        if (data.delta) {
          Object.keys(data.delta).forEach((resource) => {
            const rows = data.delta[resource] || [];
            rows.forEach((row: any) => {
              const action = row.deletedAt ? 'delete' : 'upsert';
              applyRowEvent(resource, row.id, action, row.version, row);
            });
          });
        }
        setDbError(null);
      }
    } catch {
      // Handled in authFetch
    }
  }, [authFetch, applyRowEvent]);

  useEffect(() => {
    refreshServerSync();
  }, [refreshServerSync]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        fetchDeltaSync();
      }
    };
    window.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleVisibility);
    return () => {
      window.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleVisibility);
    };
  }, [fetchDeltaSync]);

  // Single SSE Stream Connection
  useEffect(() => {
    if (!authToken) return;

    let eventSource: EventSource | null = null;
    let reconnectTimeout: any = null;

    const connectSSE = () => {
      const url = `/api/events?token=${encodeURIComponent(authToken)}`;
      eventSource = new EventSource(url);

      eventSource.onopen = () => {
        setSseConnected(true);
        setDbError(null);
        fetchDeltaSync();
      };

      eventSource.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload && payload.resource && payload.id) {
            applyRowEvent(payload.resource, payload.id, payload.action, payload.version, payload.row);
          }
        } catch {
          // heartbeat comments ignored
        }
      };

      eventSource.onerror = () => {
        setSseConnected(false);
        if (eventSource) eventSource.close();
        reconnectTimeout = setTimeout(connectSSE, 3000);
      };
    };

    connectSSE();

    return () => {
      if (eventSource) eventSource.close();
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
    };
  }, [authToken, applyRowEvent, fetchDeltaSync]);

  // ============================================================================
  // OPTIMISTIC MUTATION ENGINE
  // ============================================================================

  const optimisticPatch = useCallback(
    (
      resource: string,
      id: string,
      patchData: any,
      setList: React.Dispatch<React.SetStateAction<any[]>>
    ) => {
      inFlightMutationsRef.current.add(id);

      let previousItem: any;
      setList((prev) => {
        previousItem = prev.find((item) => item.id === id);
        if (!previousItem) return prev;
        return prev.map((item) => (item.id === id ? { ...item, ...patchData } : item));
      });

      const clientVersion = previousItem?.version ?? 1;
      authFetch(`/api/${resource}/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ version: clientVersion, ...patchData }),
      })
        .then(async (res) => {
          if (res.status === 409) {
            const conflictData = await res.json();
            if (conflictData.current && typeof conflictData.current.version === 'number') {
              try {
                const retryRes = await authFetch(`/api/${resource}/${id}`, {
                  method: 'PATCH',
                  body: JSON.stringify({ version: conflictData.current.version, ...patchData }),
                });
                if (retryRes.ok) {
                  const retryRow = await retryRes.json();
                  setList((prev) => prev.map((item) => (item.id === id ? retryRow : item)));
                  return;
                }
              } catch {}
            }
            if (conflictData.current) {
              setList((prev) => prev.map((item) => (item.id === id ? conflictData.current : item)));
              addToast({
                title: 'Conflict Resolved',
                message: 'Item was updated in another session. Latest state applied.',
                type: 'info',
              });
            }
            return;
          }
          if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            throw new Error(errData.error || `Failed to update ${resource}`);
          }
          const updatedRow = await res.json();
          setList((prev) => prev.map((item) => (item.id === id ? updatedRow : item)));
        })
        .catch((err) => {
          if (previousItem) {
            setList((prev) => prev.map((item) => (item.id === id ? previousItem : item)));
          }
          addToast({ title: 'Update Failed', message: err.message, type: 'error' });
        })
        .finally(() => {
          inFlightMutationsRef.current.delete(id);
        });
    },
    [authFetch, addToast]
  );

  const optimisticCreate = useCallback(
    <T extends { id: string }>(
      resource: string,
      itemData: T,
      setList: React.Dispatch<React.SetStateAction<any[]>>
    ): T => {
      const id = itemData.id;
      inFlightMutationsRef.current.add(id);
      setList((prev) => [...prev, itemData]);

      authFetch(`/api/${resource}`, {
        method: 'POST',
        body: JSON.stringify(itemData),
      })
        .then(async (res) => {
          if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            throw new Error(errData.error || `Failed to create ${resource}`);
          }
          const createdRow = await res.json();
          setList((prev) => prev.map((it) => (it.id === id ? createdRow : it)));
        })
        .catch((err) => {
          setList((prev) => prev.filter((it) => it.id !== id));
          addToast({ title: 'Creation Failed', message: err.message, type: 'error' });
        })
        .finally(() => {
          inFlightMutationsRef.current.delete(id);
        });

      return itemData;
    },
    [authFetch, addToast]
  );

  const optimisticDelete = useCallback(
    (
      resource: string,
      id: string,
      setList: React.Dispatch<React.SetStateAction<any[]>>
    ) => {
      inFlightMutationsRef.current.add(id);
      let previousItem: any;

      setList((prev) => {
        previousItem = prev.find((it) => it.id === id);
        return prev.filter((it) => it.id !== id);
      });

      const currentVersion = previousItem?.version || 1;
      tombstonesRef.current.set(id, { version: currentVersion, time: Date.now() });

      const versionParam = previousItem?.version ? `?version=${previousItem.version}` : '';
      authFetch(`/api/${resource}/${id}${versionParam}`, {
        method: 'DELETE',
      })
        .then((res) => {
          if (!res.ok) throw new Error(`Failed to delete ${resource}`);
        })
        .catch((err) => {
          tombstonesRef.current.delete(id);
          if (previousItem) {
            setList((prev) => [...prev, previousItem]);
          }
          addToast({ title: 'Delete Failed', message: err.message, type: 'error' });
        })
        .finally(() => {
          inFlightMutationsRef.current.delete(id);
        });
    },
    [authFetch, addToast]
  );

  const logActivity = useCallback(
    (activity: Omit<ActivityLog, 'id' | 'timestamp'>) => {
      const newActivity: ActivityLog = {
        ...activity,
        id: `act-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        timestamp: new Date().toISOString(),
      };
      optimisticCreate('activities', newActivity, setActivities);
    },
    [optimisticCreate]
  );

  // ============================================================================
  // AUTH METHODS
  // ============================================================================

  const login = useCallback(
    async (employeeId: string, password = ''): Promise<User | null> => {
      setLastLoginError(null);
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ employeeId, password }),
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          const errMsg = errData.error || `Login failed (HTTP ${res.status})`;
          setLastLoginError(errMsg);
          throw new Error(errMsg);
        }

        const data = await res.json();
        setAuthToken(data.token);
        setCurrentUser(data.user);
        setLastLoginError(null);

        try {
          localStorage.setItem(AUTH_TOKEN_KEY, data.token);
          localStorage.setItem(AUTH_USER_KEY, JSON.stringify(data.user));
        } catch {}

        await refreshServerSync(data.token);
        return data.user;
      } catch (err: any) {
        setLastLoginError(err.message || 'Login failed');
        addToast({ title: 'Login Failed', message: err.message, type: 'error' });
        return null;
      }
    },
    [addToast, refreshServerSync]
  );

  const logout = useCallback(() => {
    setAuthToken(null);
    setCurrentUser(null);
    try {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      localStorage.removeItem(AUTH_USER_KEY);
    } catch {}
  }, []);

  const switchRole = useCallback((role: UserRole) => {
    setCurrentUser((prev) => (prev ? { ...prev, role } : null));
  }, []);

  // ============================================================================
  // TABLE ACTIONS
  // ============================================================================

  const addTable = useCallback(
    (tableData: Omit<Table, 'id' | 'currentGuests' | 'status'> & { id?: string }): Table => {
      const newTable: Table = {
        ...tableData,
        id: tableData.id || `table-${Date.now()}`,
        status: 'Empty',
        currentGuests: 0,
        parties: [],
      };
      return optimisticCreate('tables', newTable, setTables);
    },
    [optimisticCreate]
  );

  const updateTable = useCallback(
    (id: string, updates: Partial<Table>) => {
      optimisticPatch('tables', id, updates, setTables);
    },
    [optimisticPatch]
  );

  const deleteTable = useCallback(
    (id: string) => {
      optimisticDelete('tables', id, setTables);
    },
    [optimisticDelete]
  );

  const updateTableStatus = useCallback(
    (tableId: string, status: TableStatus) => {
      optimisticPatch('tables', tableId, { status }, setTables);
    },
    [optimisticPatch]
  );

  const seatGuests = useCallback(
    (tableId: string, guests: number, customerName?: string, customerPhone?: string) => {
      optimisticPatch(
        'tables',
        tableId,
        {
          status: 'Occupied',
          currentGuests: guests,
          parties: [{
            id: `party-${Date.now()}`,
            partyName: customerName || 'Guests',
            name: customerName || 'Guests',
            customerName,
            customerPhone,
            guests,
            guestCount: guests,
            seatedAt: new Date().toISOString(),
          }],
        },
        setTables
      );
    },
    [optimisticPatch]
  );

  const updateTableCustomer = useCallback(
    (tableId: string, customerName: string, customerPhone: string) => {
      const target = tables.find((t) => t.id === tableId);
      if (!target) return;
      const updatedParties = (target.parties || []).map((p, idx) =>
        idx === 0 ? { ...p, partyName: customerName, name: customerName, customerName, customerPhone } : p
      );
      optimisticPatch('tables', tableId, { parties: updatedParties }, setTables);
    },
    [tables, optimisticPatch]
  );

  const freeTable = useCallback(
    (tableId: string) => {
      optimisticPatch(
        'tables',
        tableId,
        { status: 'Empty', currentGuests: 0, currentBillId: undefined, parties: [] },
        setTables
      );
    },
    [optimisticPatch]
  );

  const markCustomerFinished = useCallback((tableId: string) => {
    freeTable(tableId);
  }, [freeTable]);

  // ============================================================================
  // ORDER ACTIONS
  // ============================================================================

  const sendOrderToKitchen = useCallback(
    (tableId: string, customerDetails?: { name?: string; phone?: string }, partyId?: string): Order | null => {
      const cartKey = partyId ? `${tableId}_${partyId}` : tableId;
      const currentCart = carts[cartKey] || [];
      if (currentCart.length === 0) return null;

      const targetTable = tables.find((t) => t.id === tableId);
      const tableName = targetTable ? targetTable.name : `Table ${tableId}`;
      const instructions = cartInstructions[cartKey] || '';
      const total = currentCart.reduce((sum, item) => sum + item.price * item.quantity, 0);

      const newOrder: Order = {
        id: `ord-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        orderNumber: orders.length + 101,
        tableId,
        tableName,
        items: currentCart.map((c) => ({
          menuItemId: c.menuItemId,
          name: c.name,
          price: c.price,
          quantity: c.quantity,
          variant: c.variant,
          instructions: c.instructions,
          status: 'Pending',
        })),
        status: 'Pending',
        total,
        totalAmount: total,
        instructions,
        createdAt: new Date().toISOString(),
        createdBy: currentUser?.name || 'Waiter',
        partyName: customerDetails?.name,
      };

      const created = optimisticCreate('orders', newOrder, setOrders);

      if (targetTable && targetTable.status !== 'Occupied') {
        optimisticPatch(
          'tables',
          tableId,
          {
            status: 'Occupied',
            currentGuests: targetTable.currentGuests > 0 ? targetTable.currentGuests : 2,
            parties:
              targetTable.parties && targetTable.parties.length > 0
                ? targetTable.parties
                : [
                    {
                      id: partyId || `party-${Date.now()}`,
                      partyName: customerDetails?.name || 'Guests',
                      name: customerDetails?.name || 'Guests',
                      customerName: customerDetails?.name,
                      customerPhone: customerDetails?.phone,
                      guestCount: targetTable.currentGuests || 2,
                      seatedAt: new Date().toISOString(),
                    },
                  ],
          },
          setTables
        );
      }

      setCarts((prev) => {
        const next = { ...prev };
        delete next[cartKey];
        return next;
      });
      setCartInstructions((prev) => {
        const next = { ...prev };
        delete next[cartKey];
        return next;
      });
      addToast({
        title: `Order #${created.orderNumber} Sent`,
        message: `Sent to Kitchen for ${tableName}`,
        type: 'success',
      });

      logActivity({
        type: 'order_received',
        title: `Order #${created.orderNumber} Placed`,
        description: `${created.items.length} items sent for ${tableName}`,
        iconType: 'order',
      });

      return created;
    },
    [carts, cartInstructions, tables, orders.length, currentUser, optimisticCreate, optimisticPatch, addToast, logActivity]
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus) => {
      const order = orders.find((o) => o.id === orderId);
      if (!order) return;

      authFetch(`/api/orders/${orderId}/transition`, {
        method: 'POST',
        body: JSON.stringify({ status, version: order.version }),
      })
        .then(async (res) => {
          if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || 'Failed transition');
          }
          const updated = await res.json();
          setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
        })
        .catch((err) => {
          addToast({ title: 'Status Update Failed', message: err.message, type: 'error' });
        });
    },
    [orders, authFetch, addToast]
  );

  const updateOrderItemStatus = useCallback(
    (orderId: string, itemIndex: number, status: OrderStatus) => {
      const order = orders.find((o) => o.id === orderId);
      if (!order || !order.items) return;

      const updatedItems = order.items.map((it, idx) =>
        idx === itemIndex ? { ...it, status } : it
      );

      let newStatus = order.status;
      const allDelivered =
        updatedItems.length > 0 && updatedItems.every((it) => it.status === 'Delivered');
      const allReady =
        updatedItems.length > 0 &&
        updatedItems.every((it) => it.status === 'Ready' || it.status === 'Delivered');
      const anyPreparing = updatedItems.some((it) => it.status === 'Preparing');

      if (allDelivered) {
        newStatus = 'Delivered';
      } else if (allReady) {
        newStatus = 'Ready';
      } else if (anyPreparing && order.status === 'Pending') {
        newStatus = 'Preparing';
      }

      optimisticPatch('orders', orderId, { items: updatedItems, status: newStatus }, setOrders);
    },
    [orders, optimisticPatch]
  );

  const cancelOrder = useCallback(
    (orderId: string, reason: string, notes?: string): boolean => {
      const order = orders.find((o) => o.id === orderId);
      if (!order) return false;

      const cancellationRecord: OrderCancellation = {
        id: `canc-${Date.now()}`,
        orderId,
        orderNumber: order.orderNumber,
        tableId: order.tableId,
        tableName: order.tableName,
        items: order.items,
        totalAmount: order.total ?? order.totalAmount ?? 0,
        reason,
        notes,
        type: 'full_order',
        cancelledAt: new Date().toISOString(),
        cancelledBy: currentUser?.name || 'Staff',
      };

      optimisticCreate('cancellations', cancellationRecord, setCancellations);
      optimisticPatch('orders', orderId, { status: 'Cancelled' }, setOrders);
      return true;
    },
    [orders, currentUser, optimisticCreate, optimisticPatch]
  );

  const cancelOrderItem = useCallback(
    (orderId: string, itemIndex: number, cancelQuantity: number): boolean => {
      const order = orders.find((o) => o.id === orderId);
      if (!order || !order.items) return false;

      const updatedItems = [...order.items];
      const targetItem = updatedItems[itemIndex];
      if (!targetItem) return false;

      if (targetItem.quantity <= cancelQuantity) {
        updatedItems.splice(itemIndex, 1);
      } else {
        targetItem.quantity -= cancelQuantity;
      }

      const newTotal = updatedItems.reduce((sum, it) => sum + it.price * it.quantity, 0);
      optimisticPatch('orders', orderId, { items: updatedItems, total: newTotal, totalAmount: newTotal }, setOrders);
      return true;
    },
    [orders, optimisticPatch]
  );

  // ============================================================================
  // BILLING & PAYMENTS (Strictly 0% tax calculated server-side)
  // ============================================================================

  const payBill = useCallback(
    (billIdOrBill: string | Bill, paymentMode: PaymentMode, details?: any): Payment | null => {
      let targetBill: Bill | undefined;
      let isNewBill = false;

      if (typeof billIdOrBill === 'object' && billIdOrBill !== null) {
        targetBill = billIdOrBill;
        isNewBill = !bills.some((b) => b.id === targetBill!.id);
      } else {
        targetBill = bills.find((b) => b.id === billIdOrBill);
      }

      if (!targetBill) {
        console.warn('[payBill] No bill found or provided');
        return null;
      }

      const billNumber = targetBill.billNumber || `BILL-${Date.now().toString().slice(-5)}`;
      const paidAt = new Date().toISOString();
      const updatedBill: Bill = {
        ...targetBill,
        billNumber,
        status: 'Paid',
        paymentMode,
        paidAt,
      };

      if (isNewBill) {
        optimisticCreate('bills', updatedBill, setBills);
      } else {
        optimisticPatch(
          'bills',
          targetBill.id,
          { status: 'Paid', paymentMode, paidAt, billNumber },
          setBills
        );
      }

      const paymentRecord: Payment = {
        id: `pay-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        billId: targetBill.id,
        billNumber,
        tableId: targetBill.tableId,
        tableName: targetBill.tableName,
        amount: targetBill.total ?? 0,
        paymentMode,
        timestamp: paidAt,
        cashReceived: details?.cashReceived,
        cashChange: details?.cashChange,
        upiTxnId: details?.upiTxnId,
        splitCashAmount: details?.splitCashAmount,
        splitUpiAmount: details?.splitUpiAmount,
      };

      const createdPayment = optimisticCreate('payments', paymentRecord, setPayments);
      if (targetBill.tableId && targetBill.tableId !== 'direct') {
        freeTable(targetBill.tableId);
      }

      if (targetBill.orderIds && targetBill.orderIds.length > 0) {
        targetBill.orderIds.forEach((ordId) => {
          optimisticPatch('orders', ordId, { billId: targetBill!.id, billed: true }, setOrders);
        });
      }

      logActivity({
        type: 'payment_received',
        title: `Bill ${billNumber} Settled`,
        description: `₹${targetBill.total ?? 0} settled via ${paymentMode}`,
        iconType: 'payment',
      });

      return createdPayment;
    },
    [bills, optimisticCreate, optimisticPatch, freeTable, setOrders, logActivity]
  );

  const applyDiscount = useCallback(
    (billId: string, type: 'flat' | 'percentage', value: number, customerName?: string, authorizedBy?: string, reason?: string) => {
      const bill = bills.find((b) => b.id === billId);
      if (!bill) return;

      const subtotal = bill.subtotal;
      let discountAmount = 0;
      if (type === 'percentage') {
        discountAmount = Math.round((subtotal * value) / 100);
      } else if (type === 'flat') {
        discountAmount = Math.min(subtotal, Math.round(value));
      }

      const total = Math.max(0, subtotal - discountAmount); // Tax strictly 0

      optimisticPatch(
        'bills',
        billId,
        {
          discountAmount,
          discountType: type,
          discountValue: value,
          discountReason: reason,
          discountAuthorizedBy: authorizedBy,
          total,
          taxPercent: 0,
          taxAmount: 0,
        },
        setBills
      );
    },
    [bills, optimisticPatch]
  );

  const markBillWhatsAppSent = useCallback(
    (billId: string) => {
      optimisticPatch('bills', billId, { whatsAppSent: true, whatsappSent: true }, setBills);
    },
    [optimisticPatch]
  );

  const createDirectBill = useCallback(
    (customerName: string, customerPhone: string, items: any[], notes?: string, discountDetails?: any): Bill | null => {
      const subtotal = items.reduce((sum, it) => sum + (it.price * it.quantity), 0);
      const discountAmount = discountDetails?.amount || 0;
      const total = Math.max(0, subtotal - discountAmount); // Tax strictly 0

      const newBill: Bill = {
        id: `bill-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        billNumber: `BILL-${Date.now().toString().slice(-5)}`,
        tableId: 'direct',
        tableName: 'Takeaway / Direct',
        items,
        subtotal,
        taxPercent: 0,
        taxAmount: 0,
        discountAmount,
        total,
        status: 'Open',
        createdAt: new Date().toISOString(),
        customerName,
        customerPhone,
        notes,
      };

      return optimisticCreate('bills', newBill, setBills);
    },
    [optimisticCreate]
  );

  // ============================================================================
  // STOCK ACTIONS
  // ============================================================================

  const addStockItem = useCallback(
    (itemData: Omit<StockItem, 'id' | 'lastUpdated'>): StockItem => {
      const newItem: StockItem = {
        ...itemData,
        id: `stk-${Date.now()}`,
        lastUpdated: new Date().toISOString(),
      };
      return optimisticCreate('stock', newItem, setStock);
    },
    [optimisticCreate]
  );

  const updateStockItem = useCallback(
    (id: string, updates: Partial<StockItem>) => {
      optimisticPatch('stock', id, { ...updates, lastUpdated: new Date().toISOString() }, setStock);
    },
    [optimisticPatch]
  );

  const updateStockQuantity = useCallback(
    (id: string, newQuantity: number) => {
      optimisticPatch('stock', id, { quantity: newQuantity, lastUpdated: new Date().toISOString() }, setStock);
    },
    [optimisticPatch]
  );

  const restockStockItem = useCallback(
    (id: string, addedQuantity: number, unitCost?: number, supplier?: string): boolean => {
      const target = stock.find((s) => s.id === id);
      if (!target) return false;

      const newQuantity = (target.quantity || 0) + addedQuantity;
      const record: RestockRecord = {
        id: `rstk-${Date.now()}`,
        stockItemId: id,
        stockItemName: target.name,
        quantityAdded: addedQuantity,
        unit: target.unit,
        unitPrice: unitCost || target.unitPrice || 0,
        unitCost: unitCost || target.unitPrice,
        totalCost: (unitCost || target.unitPrice || 0) * addedQuantity,
        supplier,
        timestamp: new Date().toISOString(),
        performedBy: currentUser?.name || 'Staff',
        loggedBy: currentUser?.name || 'Staff',
      };

      optimisticCreate('restockRecords', record, setRestockRecords);
      optimisticPatch('stock', id, { quantity: newQuantity, lastUpdated: new Date().toISOString() }, setStock);
      return true;
    },
    [stock, currentUser, optimisticCreate, optimisticPatch]
  );

  const deleteStockItem = useCallback(
    (id: string) => {
      optimisticDelete('stock', id, setStock);
    },
    [optimisticDelete]
  );

  const useStockItem = useCallback(
    (id: string, amountUsed: number): boolean => {
      const target = stock.find((s) => s.id === id);
      if (!target) return false;
      const newQty = Math.max(0, target.quantity - amountUsed);
      optimisticPatch('stock', id, { quantity: newQty, lastUpdated: new Date().toISOString() }, setStock);
      return true;
    },
    [stock, optimisticPatch]
  );

  const recordStockConsumption = useCallback(
    (stockItemId: string, quantityUsed: number, reason: ConsumptionReason, notes?: string): boolean => {
      const target = stock.find((s) => s.id === stockItemId);
      if (!target) return false;

      const consumptionRecord: StockConsumption = {
        id: `cns-${Date.now()}`,
        stockItemId,
        stockItemName: target.name,
        quantityUsed,
        unit: target.unit,
        reason,
        notes,
        timestamp: new Date().toISOString(),
        recordedBy: currentUser?.name || 'Staff',
      };

      optimisticCreate('consumptions', consumptionRecord, setConsumptions);
      useStockItem(stockItemId, quantityUsed);
      return true;
    },
    [stock, currentUser, optimisticCreate, useStockItem]
  );

  const loadStarterStock = useCallback(async () => {
    try {
      const res = await authFetch('/api/seed', { method: 'POST' });
      if (res.ok) {
        addToast({ title: 'Starter Stock Loaded', message: 'Standard restaurant inventory items seeded successfully.', type: 'success' });
        await refreshServerSync();
      } else {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to seed stock');
      }
    } catch (err: any) {
      addToast({ title: 'Load Failed', message: err.message, type: 'error' });
    }
  }, [authFetch, addToast, refreshServerSync]);

  // ============================================================================
  // EXPENSES
  // ============================================================================

  const addExpense = useCallback(
    (expenseData: Omit<Expense, 'id'>): Expense => {
      const newExp: Expense = {
        ...expenseData,
        id: `exp-${Date.now()}`,
      };
      return optimisticCreate('expenses', newExp, setExpenses);
    },
    [optimisticCreate]
  );

  const deleteExpense = useCallback(
    (id: string) => {
      optimisticDelete('expenses', id, setExpenses);
    },
    [optimisticDelete]
  );

  // ============================================================================
  // MENU ACTIONS
  // ============================================================================

  const addMenuItem = useCallback(
    (itemData: Omit<MenuItem, 'id'>): MenuItem => {
      const newItem: MenuItem = {
        ...itemData,
        id: `menu-${Date.now()}`,
      };
      return optimisticCreate('menu', newItem, setMenu);
    },
    [optimisticCreate]
  );

  const updateMenuItem = useCallback(
    (id: string, updates: Partial<MenuItem>) => {
      optimisticPatch('menu', id, updates, setMenu);
    },
    [optimisticPatch]
  );

  const deleteMenuItem = useCallback(
    (id: string) => {
      optimisticDelete('menu', id, setMenu);
    },
    [optimisticDelete]
  );

  const loadStarterMenu = useCallback(async () => {
    try {
      const res = await authFetch('/api/seed', { method: 'POST' });
      if (res.ok) {
        addToast({ title: 'Starter Menu Loaded', message: 'Full restaurant menu items seeded successfully.', type: 'success' });
        await refreshServerSync();
      } else {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to seed menu');
      }
    } catch (err: any) {
      addToast({ title: 'Load Failed', message: err.message, type: 'error' });
    }
  }, [authFetch, addToast, refreshServerSync]);

  // ============================================================================
  // STAFF ACTIONS
  // ============================================================================

  const addStaff = useCallback(
    (userData: Omit<User, 'id'>): User => {
      const newStaff: User = {
        ...userData,
        id: `user-${Date.now()}`,
      };
      return optimisticCreate('staff', newStaff, setStaff);
    },
    [optimisticCreate]
  );

  const updateStaff = useCallback(
    (id: string, updates: Partial<User>) => {
      optimisticPatch('staff', id, updates, setStaff);
    },
    [optimisticPatch]
  );

  const deleteStaff = useCallback(
    (id: string) => {
      optimisticDelete('staff', id, setStaff);
    },
    [optimisticDelete]
  );

  const toggleStaffAuthorization = useCallback(
    (id: string, authorized: boolean) => {
      const now = new Date().toISOString();
      optimisticPatch('staff', id, { authorized, authorizedAt: authorized ? now : undefined }, setStaff);
      addToast({
        title: authorized ? 'Staff Authorized' : 'Authorization Revoked',
        message: authorized ? 'Staff member can now log in' : 'Staff login disabled',
        type: authorized ? 'success' : 'info',
      });
    },
    [optimisticPatch, addToast]
  );

  const authorizeAllStaff = useCallback(() => {
    const now = new Date().toISOString();
    for (const s of staff) {
      if (!s.authorized) {
        optimisticPatch('staff', s.id, { authorized: true, authorizedAt: now }, setStaff);
      }
    }
    addToast({ title: 'All Staff Authorized', message: 'Morning shift active for all staff', type: 'success' });
  }, [staff, optimisticPatch, addToast]);

  const deauthorizeAllStaff = useCallback(() => {
    for (const s of staff) {
      if (s.role !== 'admin' && s.authorized) {
        optimisticPatch('staff', s.id, { authorized: false }, setStaff);
      }
    }
    addToast({ title: 'Staff Deauthorized', message: 'Night shift ended; logins disabled', type: 'info' });
  }, [staff, optimisticPatch, addToast]);

  // ============================================================================
  // SETTINGS
  // ============================================================================

  const updateSettings = useCallback(
    (updates: Partial<RestaurantSettings>) => {
      const cleanUpdates = {
        ...updates,
        taxEnabled: false,
        taxPercent: 0,
        gstPercent: 0,
        isGstEnabled: false,
      };

      setSettings((prev) => ({ ...prev, ...cleanUpdates }));

      authFetch('/api/settings/main', {
        method: 'PATCH',
        body: JSON.stringify({ version: (settings as any).version || 1, ...cleanUpdates }),
      }).catch((err) => {
        addToast({ title: 'Settings Error', message: err.message, type: 'error' });
      });
    },
    [settings, authFetch, addToast]
  );

  const resetDemoData = useCallback(() => {
    addToast({ title: 'Action Locked', message: 'Demo reset is locked. Contact Admin or run seed in terminal.', type: 'warning' });
  }, [addToast]);

  const wipeAllSystemData = useCallback(async () => {
    addToast({ title: 'Action Locked', message: 'Bulk wipe is disabled in production to protect real restaurant data.', type: 'error' });
  }, [addToast]);

  // ============================================================================
  // EPHEMERAL WAITER CARTS
  // ============================================================================

  const getCartKey = useCallback((tableId: string, partyId?: string) => (partyId ? `${tableId}_${partyId}` : tableId), []);

  const addToCart = useCallback((tableId: string, item: MenuItem, quantity = 1, partyId?: string) => {
    const key = getCartKey(tableId, partyId);
    setCarts((prev) => {
      const currentList = prev[key] || [];
      const existingIdx = currentList.findIndex((i) => i.menuItemId === item.id);
      if (existingIdx !== -1) {
        const next = [...currentList];
        next[existingIdx] = { ...next[existingIdx], quantity: next[existingIdx].quantity + quantity };
        return { ...prev, [key]: next };
      }
      return {
        ...prev,
        [key]: [...currentList, { menuItemId: item.id, name: item.name, price: item.price, quantity, image: item.image || '', variant: item.variants?.[0] }],
      };
    });
  }, [getCartKey]);

  const updateCartQuantity = useCallback((tableId: string, menuItemId: string, delta: number, partyId?: string) => {
    const key = getCartKey(tableId, partyId);
    setCarts((prev) => {
      const currentList = prev[key] || [];
      const next = currentList
        .map((it) => (it.menuItemId === menuItemId ? { ...it, quantity: it.quantity + delta } : it))
        .filter((it) => it.quantity > 0);
      return { ...prev, [key]: next };
    });
  }, [getCartKey]);

  const removeFromCart = useCallback((tableId: string, menuItemId: string, partyId?: string) => {
    const key = getCartKey(tableId, partyId);
    setCarts((prev) => ({ ...prev, [key]: (prev[key] || []).filter((it) => it.menuItemId !== menuItemId) }));
  }, [getCartKey]);

  const clearCart = useCallback((tableId: string, partyId?: string) => {
    const key = getCartKey(tableId, partyId);
    setCarts((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setCartInstructions((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }, [getCartKey]);

  const setCartInstruction = useCallback((tableId: string, note: string, partyId?: string) => {
    const key = getCartKey(tableId, partyId);
    setCartInstructions((prev) => ({ ...prev, [key]: note }));
  }, [getCartKey]);

  return (
    <RestaurantContext.Provider
      value={{
        currentUser,
        setCurrentUser,
        login,
        logout,
        switchRole,
        lastLoginError,
        tables,
        menu,
        orders,
        bills,
        stock,
        staff,
        payments,
        expenses,
        restockRecords,
        consumptions,
        cancellations,
        activities,
        settings,
        firestoreStatus: sseConnected ? 'connected' : dbError ? 'error' : 'connecting',
        isCloudConnected: sseConnected && !dbError,
        dbError,
        isInitialLoading,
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
        cancelOrder,
        cancelOrderItem,
        payBill,
        applyDiscount,
        markBillWhatsAppSent,
        createDirectBill,
        addStockItem,
        updateStockItem,
        updateStockQuantity,
        restockStockItem,
        deleteStockItem,
        useStockItem,
        loadStarterStock,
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
        logActivity,
        toasts,
        addToast,
        removeToast,
      }}
    >
      {/* Top Banner when Database is unavailable or waking up */}
      {dbError && (
        <div className="fixed top-0 left-0 right-0 z-50 bg-amber-600 text-white text-xs font-bold py-2 px-4 text-center shadow-md flex items-center justify-center gap-2">
          <span className="w-2 h-2 rounded-full bg-white animate-ping" />
          <span>{dbError} - Your local screens remain open while connection is re-established.</span>
        </div>
      )}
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
