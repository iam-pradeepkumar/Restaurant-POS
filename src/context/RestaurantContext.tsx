import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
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
} from '../data/initialData';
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

  // Waiter cart
  carts: { [tableId: string]: CartItem[] };
  cartInstructions: { [tableId: string]: string };
  selectedTableId: string | null;
  setSelectedTableId: (tableId: string | null) => void;
  addToCart: (tableId: string, item: MenuItem, quantity?: number) => void;
  updateCartQuantity: (tableId: string, menuItemId: string, delta: number) => void;
  removeFromCart: (tableId: string, menuItemId: string) => void;
  clearCart: (tableId: string) => void;
  setCartInstruction: (tableId: string, note: string) => void;

  // Table Actions
  addTable: (table: Omit<Table, 'id' | 'currentGuests' | 'status'> & { id?: string }) => Table;
  updateTable: (id: string, updates: Partial<Table>) => void;
  deleteTable: (id: string) => void;
  markCustomerFinished: (tableId: string) => void;
  seatGuests: (tableId: string, guests: number, customerName?: string, customerPhone?: string) => void;
  updateTableCustomer: (tableId: string, customerName: string, customerPhone: string) => void;
  freeTable: (tableId: string) => void;
  updateTableStatus: (tableId: string, status: TableStatus) => void;
  sendOrderToKitchen: (tableId: string, customerDetails?: { name?: string; phone?: string }) => Order | null;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  payBill: (billId: string, paymentMode: PaymentMode, details?: { cashReceived?: number; cashChange?: number; upiTxnId?: string }) => Payment | null;
  applyDiscount: (billId: string, type: 'flat' | 'percentage', value: number) => void;
  markBillWhatsAppSent: (billId: string) => void;

  // Stock Actions
  addStockItem: (item: Omit<StockItem, 'id' | 'lastUpdated'>) => StockItem;
  updateStockItem: (id: string, updates: Partial<StockItem>) => void;
  updateStockQuantity: (id: string, newQuantity: number) => void;
  restockStockItem: (id: string, addedQuantity: number, unitCost?: number, supplier?: string) => boolean;
  deleteStockItem: (id: string) => void;
  useStockItem: (id: string, amountUsed: number, reason?: string) => boolean;
  loadStarterStock: () => void;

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

  // Settings & Reset
  updateSettings: (updates: Partial<RestaurantSettings>) => void;
  resetDemoData: () => void;

  // Notifications
  toasts: ToastMessage[];
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  removeToast: (id: string) => void;
}

// Version 4 storage keys to automatically discard old cached dummy orders/tables
const STORAGE_KEYS = {
  USER: 'gl_pos_v4_user',
  TABLES: 'gl_pos_v4_tables',
  MENU: 'gl_pos_v4_menu',
  ORDERS: 'gl_pos_v4_orders',
  BILLS: 'gl_pos_v4_bills',
  STOCK: 'gl_pos_v4_stock',
  STAFF: 'gl_pos_v4_staff',
  PAYMENTS: 'gl_pos_v4_payments',
  EXPENSES: 'gl_pos_v4_expenses',
  RESTOCK: 'gl_pos_v4_restock',
  ACTIVITIES: 'gl_pos_v4_activities',
  SETTINGS: 'gl_pos_v4_settings',
  CARTS: 'gl_pos_v4_carts',
  CART_INSTRUCTIONS: 'gl_pos_v4_cart_instructions',
};

const RestaurantContext = createContext<RestaurantContextType | undefined>(undefined);

export const RestaurantProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUserState] = useState<User | null>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.USER);
      if (stored) return JSON.parse(stored);
    } catch {
      // ignore
    }
    return INITIAL_STAFF[0];
  });

  const [tables, setTables] = useState<Table[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.TABLES);
      if (stored) return JSON.parse(stored);
    } catch {
      // ignore
    }
    return INITIAL_TABLES;
  });

  const [menu, setMenu] = useState<MenuItem[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.MENU);
      if (stored) return JSON.parse(stored);
    } catch {
      // ignore
    }
    return INITIAL_MENU;
  });

  const [orders, setOrders] = useState<Order[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.ORDERS);
      if (stored) return JSON.parse(stored);
    } catch {
      // ignore
    }
    return INITIAL_ORDERS;
  });

  const [bills, setBills] = useState<Bill[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.BILLS);
      if (stored) return JSON.parse(stored);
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
      if (stored) return JSON.parse(stored);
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
      if (stored) return JSON.parse(stored);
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
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Toast helper
  const addToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Broadcast channel for multi-tab sync
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let channel: BroadcastChannel | null = null;
    if ('BroadcastChannel' in window) {
      channel = new BroadcastChannel('green_leaf_pos_channel_v4');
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
        activities?: ActivityLog[];
        settings?: RestaurantSettings;
        staff?: User[];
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
          activities: customPayload?.activities ?? activities,
          settings: customPayload?.settings ?? settings,
          staff: customPayload?.staff ?? staff,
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
        if (customPayload?.activities) localStorage.setItem(STORAGE_KEYS.ACTIVITIES, JSON.stringify(customPayload.activities));
        if (customPayload?.settings) localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(customPayload.settings));
        if (customPayload?.staff) localStorage.setItem(STORAGE_KEYS.STAFF, JSON.stringify(customPayload.staff));

        if ('BroadcastChannel' in window) {
          const channel = new BroadcastChannel('green_leaf_pos_channel_v4');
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
        setCurrentUser(found);
        const newAct: ActivityLog = {
          id: `act-${Date.now()}`,
          type: 'staff_login',
          title: 'Staff login',
          description: `${found.name} (${found.role.toUpperCase()})`,
          timestamp: new Date().toISOString(),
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
        return found;
      }
      return null;
    },
    [staff, setCurrentUser, activities, broadcastSync, addToast]
  );

  const logout = useCallback(() => {
    setCurrentUser(null);
    addToast({
      title: 'Logged Out',
      message: 'You have been logged out successfully.',
      type: 'info',
    });
  }, [setCurrentUser, addToast]);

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
      addToast({
        title: 'Table Created',
        message: `${newTable.name} (${newTable.shape}, max ${newTable.capacity} guests) added.`,
        type: 'success',
      });
      return newTable;
    },
    [tables, broadcastSync, addToast]
  );

  const updateTable = useCallback(
    (id: string, updates: Partial<Table>) => {
      const updatedTables = tables.map((t) => {
        if (t.id === id) {
          const cap = updates.capacity !== undefined ? updates.capacity : t.capacity;
          return {
            ...t,
            ...updates,
            capacity: cap,
            maxCapacity: updates.maxCapacity !== undefined ? updates.maxCapacity : cap,
          };
        }
        return t;
      });
      setTables(updatedTables);
      broadcastSync({ tables: updatedTables });
      addToast({
        title: 'Table Updated',
        message: 'Table configuration saved.',
        type: 'success',
      });
    },
    [tables, broadcastSync, addToast]
  );

  const deleteTable = useCallback(
    (id: string) => {
      const target = tables.find((t) => t.id === id);
      if (target && target.status !== 'Empty') {
        addToast({
          title: 'Cannot Delete Table',
          message: `${target.name} has active guests or pending orders. Clear it first.`,
          type: 'error',
        });
        return;
      }
      const updatedTables = tables.filter((t) => t.id !== id);
      setTables(updatedTables);
      broadcastSync({ tables: updatedTables });
      addToast({
        title: 'Table Removed',
        message: `${target?.name || 'Table'} has been deleted.`,
        type: 'info',
      });
    },
    [tables, broadcastSync, addToast]
  );

  const markCustomerFinished = useCallback(
    (tableId: string) => {
      const target = tables.find((t) => t.id === tableId);
      if (!target) return;

      const updatedTables = tables.map((t) =>
        t.id === tableId ? { ...t, status: 'Pending' as const } : t
      );
      setTables(updatedTables);

      const newAct: ActivityLog = {
        id: `act-${Date.now()}`,
        type: 'table_finished',
        title: `${target.name} Finished Dining`,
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

      addToast({
        title: `${target.name} Finished`,
        message: 'Table marked finished. Sent to Cashier for final bill settlement.',
        type: 'info',
      });
    },
    [tables, activities, broadcastSync, addToast]
  );

  // Seating and table actions - Only asks for guests as per user request
  const seatGuests = useCallback(
    (tableId: string, guests: number, customerName?: string, customerPhone?: string) => {
      const updatedTables = tables.map((t) => {
        if (t.id === tableId) {
          return {
            ...t,
            status: 'Active' as const,
            currentGuests: guests,
            customerName: customerName || t.customerName || '',
            customerPhone: customerPhone || t.customerPhone || '',
          };
        }
        return t;
      });

      setTables(updatedTables);

      const targetTable = tables.find((t) => t.id === tableId);
      const tableName = targetTable ? targetTable.name : `Table`;

      const newAct: ActivityLog = {
        id: `act-${Date.now()}`,
        type: 'table_seated',
        title: 'Guests seated',
        description: `${tableName} • ${guests} People`,
        timestamp: new Date().toISOString(),
        iconType: 'table',
      };
      const updatedActivities = [newAct, ...activities];
      setActivities(updatedActivities);

      broadcastSync({
        tables: updatedTables,
        activities: updatedActivities,
      });
    },
    [tables, activities, broadcastSync]
  );

  const updateTableCustomer = useCallback(
    (tableId: string, customerName: string, customerPhone: string) => {
      const updatedTables = tables.map((t) =>
        t.id === tableId ? { ...t, customerName, customerPhone } : t
      );
      const updatedBills = bills.map((b) =>
        b.tableId === tableId && b.status === 'Open'
          ? { ...b, customerName, customerPhone }
          : b
      );

      setTables(updatedTables);
      setBills(updatedBills);

      broadcastSync({
        tables: updatedTables,
        bills: updatedBills,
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
          };
        }
        return t;
      });

      setTables(updatedTables);

      // Clear cart for this table
      setCarts((prev) => {
        const next = { ...prev };
        delete next[tableId];
        localStorage.setItem(STORAGE_KEYS.CARTS, JSON.stringify(next));
        return next;
      });
      setCartInstructions((prev) => {
        const next = { ...prev };
        delete next[tableId];
        localStorage.setItem(STORAGE_KEYS.CART_INSTRUCTIONS, JSON.stringify(next));
        return next;
      });

      broadcastSync({
        tables: updatedTables,
      });
    },
    [tables, broadcastSync]
  );

  const updateTableStatus = useCallback(
    (tableId: string, status: TableStatus) => {
      const updatedTables = tables.map((t) => (t.id === tableId ? { ...t, status } : t));
      setTables(updatedTables);
      broadcastSync({ tables: updatedTables });
    },
    [tables, broadcastSync]
  );

  // Cart actions
  const addToCart = useCallback((tableId: string, item: MenuItem, quantity: number = 1) => {
    setCarts((prev) => {
      const currentList = prev[tableId] || [];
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
      const next = { ...prev, [tableId]: updated };
      localStorage.setItem(STORAGE_KEYS.CARTS, JSON.stringify(next));
      return next;
    });
  }, []);

  const updateCartQuantity = useCallback((tableId: string, menuItemId: string, delta: number) => {
    setCarts((prev) => {
      const currentList = prev[tableId] || [];
      const updated = currentList
        .map((item) => {
          if (item.menuItemId === menuItemId) {
            const nextQty = item.quantity + delta;
            return nextQty > 0 ? { ...item, quantity: nextQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[];
      const next = { ...prev, [tableId]: updated };
      localStorage.setItem(STORAGE_KEYS.CARTS, JSON.stringify(next));
      return next;
    });
  }, []);

  const removeFromCart = useCallback((tableId: string, menuItemId: string) => {
    setCarts((prev) => {
      const currentList = prev[tableId] || [];
      const next = {
        ...prev,
        [tableId]: currentList.filter((item) => item.menuItemId !== menuItemId),
      };
      localStorage.setItem(STORAGE_KEYS.CARTS, JSON.stringify(next));
      return next;
    });
  }, []);

  const clearCart = useCallback((tableId: string) => {
    setCarts((prev) => {
      const next = { ...prev };
      delete next[tableId];
      localStorage.setItem(STORAGE_KEYS.CARTS, JSON.stringify(next));
      return next;
    });
  }, []);

  const setCartInstruction = useCallback((tableId: string, note: string) => {
    setCartInstructions((prev) => {
      const next = { ...prev, [tableId]: note };
      localStorage.setItem(STORAGE_KEYS.CART_INSTRUCTIONS, JSON.stringify(next));
      return next;
    });
  }, []);

  // Send Order to Kitchen - Robust execution with immediate state & broadcast
  const sendOrderToKitchen = useCallback(
    (tableId: string, customerDetails?: { name?: string; phone?: string }): Order | null => {
      const tableCart = carts[tableId] || [];
      if (tableCart.length === 0) return null;

      const table = tables.find((t) => t.id === tableId);
      const tableName = table ? table.name : `Table`;
      const instructions = cartInstructions[tableId] || '';

      const custName = customerDetails?.name?.trim() || table?.customerName || '';
      const custPhone = customerDetails?.phone?.trim() || table?.customerPhone || '';

      // Calculate maximum order number
      const maxOrderNum = orders.reduce((max, o) => Math.max(max, o.orderNumber || 1000), 1000);
      const orderNumber = maxOrderNum + 1;

      // Find or create bill for this table
      const existingBill = bills.find((b) => b.tableId === tableId && b.status === 'Open');
      const billId = existingBill ? existingBill.id : `bill-${Date.now()}`;

      const orderId = `ord-${orderNumber}`;
      const newOrder: Order = {
        id: orderId,
        orderNumber,
        billId,
        tableId,
        tableName,
        customerName: custName,
        customerPhone: custPhone,
        items: tableCart.map((c) => ({
          menuItemId: c.menuItemId,
          name: c.name,
          price: c.price,
          quantity: c.quantity,
          image: c.image,
          variant: c.variant,
        })),
        instructions,
        status: 'Pending',
        createdBy: currentUser?.name || 'Waiter',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const orderSubtotal = tableCart.reduce((sum, item) => sum + item.price * item.quantity, 0);

      let updatedBills: Bill[];
      if (existingBill) {
        const updatedOrderIds = [...existingBill.orderIds, orderId];
        const newSubtotal = existingBill.subtotal + orderSubtotal;
        const discountAmt =
          existingBill.discountType === 'percentage'
            ? (newSubtotal * existingBill.discountValue) / 100
            : existingBill.discountValue;
        const taxable = Math.max(0, newSubtotal - discountAmt);
        const taxAmt = Math.round((taxable * existingBill.taxPercent) / 100);
        const newTotal = taxable + taxAmt;

        const updatedBill: Bill = {
          ...existingBill,
          customerName: custName || existingBill.customerName,
          customerPhone: custPhone || existingBill.customerPhone,
          orderIds: updatedOrderIds,
          subtotal: newSubtotal,
          discountAmount: discountAmt,
          taxAmount: taxAmt,
          total: newTotal,
          notes: instructions || existingBill.notes,
        };

        updatedBills = bills.map((b) => (b.id === existingBill.id ? updatedBill : b));
      } else {
        const taxAmt = Math.round((orderSubtotal * settings.gstPercent) / 100);
        const createdBill: Bill = {
          id: billId,
          tableId,
          tableName,
          customerName: custName,
          customerPhone: custPhone,
          orderIds: [orderId],
          subtotal: orderSubtotal,
          discountType: 'flat',
          discountValue: 0,
          discountAmount: 0,
          taxPercent: settings.gstPercent,
          taxAmount: taxAmt,
          total: orderSubtotal + taxAmt,
          status: 'Open',
          notes: instructions,
        };
        updatedBills = [createdBill, ...bills];
      }

      // Update table status to Active and save customer details
      const updatedTables = tables.map((t) =>
        t.id === tableId
          ? {
              ...t,
              status: 'Active' as const,
              currentBillId: billId,
              currentGuests: t.currentGuests || 2,
              customerName: custName || t.customerName,
              customerPhone: custPhone || t.customerPhone,
            }
          : t
      );

      const updatedOrders = [newOrder, ...orders];

      // Update React state
      setBills(updatedBills);
      setTables(updatedTables);
      setOrders(updatedOrders);

      // Clear draft cart for this table
      setCarts((prev) => {
        const next = { ...prev };
        delete next[tableId];
        localStorage.setItem(STORAGE_KEYS.CARTS, JSON.stringify(next));
        return next;
      });
      setCartInstructions((prev) => {
        const next = { ...prev };
        delete next[tableId];
        localStorage.setItem(STORAGE_KEYS.CART_INSTRUCTIONS, JSON.stringify(next));
        return next;
      });

      // Auto deduct recipe stock if configured
      let updatedStock = stock;
      if (settings.autoDeductStock && stock.length > 0) {
        updatedStock = stock.map((s) => {
          let deduction = 0;
          newOrder.items.forEach((item) => {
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
        title: `Order #${orderNumber} placed`,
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
            orderId,
            orderNumber,
            tableName,
            items: newOrder.items,
          },
        }
      );

      addToast({
        title: `Order #${orderNumber} Sent`,
        message: `${tableName} order sent to kitchen successfully.`,
        type: 'success',
      });

      return newOrder;
    },
    [carts, tables, cartInstructions, orders, bills, currentUser?.name, settings, stock, menu, activities, broadcastSync, addToast]
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus) => {
      let targetOrder: Order | undefined;
      const updatedOrders = orders.map((o) => {
        if (o.id === orderId) {
          targetOrder = { ...o, status, updatedAt: new Date().toISOString() };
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

      addToast({
        title: `Order #${targetOrder?.orderNumber || ''} Updated`,
        message: `Status set to ${status}`,
        type: status === 'Ready' ? 'success' : 'info',
      });
    },
    [orders, activities, settings.soundAlerts, broadcastSync, addToast]
  );

  const payBill = useCallback(
    (
      billId: string,
      paymentMode: PaymentMode,
      details?: { cashReceived?: number; cashChange?: number; upiTxnId?: string }
    ): Payment | null => {
      const bill = bills.find((b) => b.id === billId);
      if (!bill) return null;

      const paymentId = `pay-${Date.now()}`;
      const newPayment: Payment = {
        id: paymentId,
        billId,
        tableId: bill.tableId,
        tableName: bill.tableName,
        customerName: bill.customerName,
        customerPhone: bill.customerPhone,
        amount: bill.total,
        paymentMode,
        cashReceived: details?.cashReceived,
        cashChange: details?.cashChange,
        upiTxnId: details?.upiTxnId,
        timestamp: new Date().toISOString(),
        cashierName: currentUser?.name || 'Cashier',
      };

      const updatedPayments = [newPayment, ...payments];
      setPayments(updatedPayments);

      const updatedBills = bills.map((b) => {
        if (b.id === billId) {
          return {
            ...b,
            status: 'Paid' as const,
            paymentMode,
            paymentId,
            paidAt: new Date().toISOString(),
            cashierName: currentUser?.name || 'Cashier',
          };
        }
        return b;
      });
      setBills(updatedBills);

      // Free the table
      const updatedTables = tables.map((t) => {
        if (t.id === bill.tableId) {
          return {
            ...t,
            status: 'Empty' as const,
            currentGuests: 0,
            customerName: '',
            customerPhone: '',
            currentBillId: undefined,
          };
        }
        return t;
      });
      setTables(updatedTables);

      // Clear table cart
      setCarts((prev) => {
        const next = { ...prev };
        delete next[bill.tableId];
        return next;
      });

      const newAct: ActivityLog = {
        id: `act-${Date.now()}`,
        type: 'payment_received',
        title: `Bill Paid (${paymentMode})`,
        description: `${bill.tableName} • ₹ ${bill.total}`,
        timestamp: new Date().toISOString(),
        iconType: 'payment',
      };
      const updatedActivities = [newAct, ...activities];
      setActivities(updatedActivities);

      if (settings.soundAlerts) {
        soundService.playSuccess();
      }

      broadcastSync({
        bills: updatedBills,
        tables: updatedTables,
        payments: updatedPayments,
        activities: updatedActivities,
      });

      addToast({
        title: 'Payment Successful',
        message: `${bill.tableName} bill of ₹ ${bill.total} settled via ${paymentMode}`,
        type: 'success',
      });

      return newPayment;
    },
    [bills, tables, payments, currentUser?.name, activities, settings.soundAlerts, broadcastSync, addToast]
  );

  const applyDiscount = useCallback(
    (billId: string, type: 'flat' | 'percentage', value: number) => {
      const updatedBills = bills.map((b) => {
        if (b.id === billId) {
          const discountAmt =
            type === 'percentage' ? (b.subtotal * value) / 100 : value;
          const taxable = Math.max(0, b.subtotal - discountAmt);
          const taxAmt = Math.round((taxable * b.taxPercent) / 100);
          const total = taxable + taxAmt;

          return {
            ...b,
            discountType: type,
            discountValue: value,
            discountAmount: discountAmt,
            taxAmount: taxAmt,
            total,
          };
        }
        return b;
      });

      setBills(updatedBills);
      broadcastSync({ bills: updatedBills });
    },
    [bills, broadcastSync]
  );

  const markBillWhatsAppSent = useCallback(
    (billId: string) => {
      const updatedBills = bills.map((b) =>
        b.id === billId ? { ...b, whatsappSent: true } : b
      );
      setBills(updatedBills);
      broadcastSync({ bills: updatedBills });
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
      return newItem;
    },
    [stock, broadcastSync]
  );

  const updateStockItem = useCallback(
    (id: string, updates: Partial<StockItem>) => {
      const updatedStock = stock.map((s) =>
        s.id === id
          ? {
              ...s,
              ...updates,
              lastUpdated: new Date().toISOString(),
            }
          : s
      );
      setStock(updatedStock);
      broadcastSync({ stock: updatedStock });
    },
    [stock, broadcastSync]
  );

  const updateStockQuantity = useCallback(
    (id: string, newQuantity: number) => {
      const updatedStock = stock.map((s) =>
        s.id === id
          ? {
              ...s,
              quantity: Math.max(0, newQuantity),
              lastUpdated: new Date().toISOString(),
            }
          : s
      );
      setStock(updatedStock);
      broadcastSync({ stock: updatedStock });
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

      const updatedStock = stock.map((s) =>
        s.id === id
          ? {
              ...s,
              quantity: newQuantity,
              unitPrice: effectiveUnitPrice > 0 ? effectiveUnitPrice : s.unitPrice,
              lastUpdated: new Date().toISOString(),
            }
          : s
      );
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
      if (totalCost > 0) {
        const newExpense: Expense = {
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
      const updatedStock = stock.map((s) =>
        s.id === id ? { ...s, quantity: remaining, lastUpdated: new Date().toISOString() } : s
      );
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

  const loadStarterStock = useCallback(() => {
    setStock(STARTER_STOCK_ITEMS);
    broadcastSync({ stock: STARTER_STOCK_ITEMS });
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
      const updatedMenu = [...menu, newItem];
      setMenu(updatedMenu);
      broadcastSync({ menu: updatedMenu });
      return newItem;
    },
    [menu, broadcastSync]
  );

  const updateMenuItem = useCallback(
    (id: string, updates: Partial<MenuItem>) => {
      const updatedMenu = menu.map((m) => (m.id === id ? { ...m, ...updates } : m));
      setMenu(updatedMenu);
      broadcastSync({ menu: updatedMenu });
    },
    [menu, broadcastSync]
  );

  const deleteMenuItem = useCallback(
    (id: string) => {
      const updatedMenu = menu.filter((m) => m.id !== id);
      setMenu(updatedMenu);
      broadcastSync({ menu: updatedMenu });
    },
    [menu, broadcastSync]
  );

  const loadStarterMenu = useCallback(() => {
    setMenu(STARTER_MENU_ITEMS);
    broadcastSync({ menu: STARTER_MENU_ITEMS });
    addToast({
      title: 'Starter Menu Loaded',
      message: '9 popular dishes loaded into menu.',
      type: 'success',
    });
  }, [broadcastSync, addToast]);

  // Staff Actions
  const addStaff = useCallback(
    (user: Omit<User, 'id'>): User => {
      const newUser: User = {
        ...user,
        id: `user-${Date.now()}`,
      };
      const updatedStaff = [...staff, newUser];
      setStaff(updatedStaff);
      broadcastSync({ staff: updatedStaff });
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
      const updatedStaff = staff.map((s) => (s.id === id ? { ...s, ...updates } : s));
      setStaff(updatedStaff);
      broadcastSync({ staff: updatedStaff });
    },
    [staff, broadcastSync]
  );

  const deleteStaff = useCallback(
    (id: string) => {
      const updatedStaff = staff.filter((s) => s.id !== id);
      setStaff(updatedStaff);
      broadcastSync({ staff: updatedStaff });
    },
    [staff, broadcastSync]
  );

  // Settings & Reset
  const updateSettings = useCallback(
    (updates: Partial<RestaurantSettings>) => {
      setSettings((prev) => {
        const next = { ...prev, ...updates };
        broadcastSync({ settings: next });
        return next;
      });
    },
    [broadcastSync]
  );

  const resetDemoData = useCallback(() => {
    setOrders([]);
    setBills([]);
    setPayments([]);
    setExpenses([]);
    setRestockRecords([]);
    setStock([]);
    setMenu([]);
    setTables(INITIAL_TABLES);
    setActivities([
      {
        id: `act-reset-${Date.now()}`,
        type: 'staff_login',
        title: 'System Reset',
        description: 'Clean slate: all orders, stocks, and menu cleared',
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

    broadcastSync({
      orders: [],
      bills: [],
      payments: [],
      expenses: [],
      restockRecords: [],
      stock: [],
      menu: [],
      tables: INITIAL_TABLES,
    });

    addToast({
      title: 'Reset Complete',
      message: 'All dummy orders, stocks, and menu items have been removed.',
      type: 'info',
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
        payBill,
        applyDiscount,
        markBillWhatsAppSent,
        addStockItem,
        updateStockItem,
        updateStockQuantity,
        restockStockItem,
        deleteStockItem,
        useStockItem,
        loadStarterStock,
        addExpense,
        deleteExpense,
        addMenuItem,
        updateMenuItem,
        deleteMenuItem,
        loadStarterMenu,
        addStaff,
        updateStaff,
        deleteStaff,
        updateSettings,
        resetDemoData,
        toasts,
        addToast,
        removeToast,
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
