import React, { useState, useEffect } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { useRestaurant } from '../../context/RestaurantContext';
import { User, UserRole } from '../../types';
import {
  LayoutDashboard,
  UtensilsCrossed,
  ClipboardList,
  Grid,
  Boxes,
  Users2,
  BarChart3,
  Settings as SettingsIcon,
  Sprout,
  Bell,
  Search,
  Plus,
  Trash2,
  Edit2,
  Edit,
  CheckCircle2,
  AlertTriangle,
  Clock,
  TrendingUp,
  Download,
  ChevronRight,
  ExternalLink,
  ChevronDown,
  LogOut,
  Menu,
  X,
  CreditCard,
  Banknote,
  QrCode,
  DollarSign,
  Package,
  MessageCircle,
  ChefHat,
  Sparkle,
  Camera,
  Minus,
  Upload,
  Receipt,
  FileText,
  Wallet,
  RefreshCw,
  SlidersHorizontal,
  Calendar,
  IndianRupee,
  Percent,
  Ban,
  Shield,
  ShieldCheck,
  ShieldAlert,
  Lock,
  Unlock,
  Sun,
  Moon,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { formatINR, formatDate, formatTime, formatTimeFromIso } from '../../lib/formatters';
import { processImageUpload } from '../../lib/imageUtils';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { StatCard } from '../../components/common/StatCard';
import { BrandLogo } from '../../components/common/BrandLogo';
import {
  MenuItem,
  MenuCategory,
  StockItem,
  StockCategory,
  OrderStatus,
  Order,
  Table,
  TableShape,
  Expense,
  RestockRecord,
  Bill,
  StockConsumption,
  ConsumptionReason,
} from '../../types';

type AdminTab =
  | 'dashboard'
  | 'menu'
  | 'orders'
  | 'food-reports'
  | 'tables'
  | 'stock'
  | 'staff'
  | 'reports'
  | 'settings';

export const AdminView: React.FC = () => {
  const {
    currentUser,
    logout,
    tables,
    menu,
    orders,
    bills,
    stock,
    staff,
    payments,
    cancellations,
    expenses,
    restockRecords,
    activities,
    settings,
    updateSettings,
    resetDemoData,
    addTable,
    updateTable,
    deleteTable,
    addMenuItem,
    updateMenuItem,
    deleteMenuItem,
    loadStarterMenu,
    addStockItem,
    updateStockItem,
    updateStockQuantity,
    restockStockItem,
    deleteStockItem,
    loadStarterStock,
    consumptions,
    recordStockConsumption,
    addExpense,
    deleteExpense,
    addStaff,
    updateStaff,
    deleteStaff,
    toggleStaffAuthorization,
    authorizeAllStaff,
    deauthorizeAllStaff,
    seatGuests,
    freeTable,
    addToast,
    firestoreStatus,
    isCloudConnected,
    refreshServerSync,
    wipeAllSystemData,
    deleteOrder,
    clearAllOrders,
  } = useRestaurant();

  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [salesTimeframe, setSalesTimeframe] = useState<'7days' | '30days'>('7days');
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  // Table Management State
  const [showTableModal, setShowTableModal] = useState(false);
  const [editingTable, setEditingTable] = useState<Table | null>(null);
  const [tableNumberInput, setTableNumberInput] = useState<number>(1);
  const [tableNameInput, setTableNameInput] = useState<string>('');
  const [tableShapeInput, setTableShapeInput] = useState<TableShape>('rectangle');
  const [tableCapacityInput, setTableCapacityInput] = useState<number>(4);
  const [tableSectionInput, setTableSectionInput] = useState<string>('Main Hall');
  const [tableSectionFilter, setTableSectionFilter] = useState<string>('All');

  // Live clock
  const [currentTime, setCurrentTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Compute live KPIs strictly from real activity
  const totalSales = payments.reduce((sum, p) => sum + p.amount, 0);
  const totalOrdersCount = orders.length;

  const getLocalDateStr = (date: Date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };
  const todayStr = getLocalDateStr(new Date());

  const isToday = (dateStr?: string) => {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return false;
    return getLocalDateStr(d) === todayStr;
  };
  const todaySales = orders.filter((o) => isToday(o.createdAt)).length === 0 ? 0 : payments
    .filter((p) => {
      if (!isToday(p.timestamp)) return false;
      const bill = bills.find((b) => b.id === p.billId);
      if (!bill) return false;
      const billOrders = orders.filter((o) => bill.orderIds?.includes(o.id) && isToday(o.createdAt));
      return billOrders.length > 0;
    })
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const todayOrdersCount = orders.filter((o) => isToday(o.createdAt)).length;
  const occupiedTablesCount = tables.filter((t) => t.status === 'Active' || t.status === 'Pending').length;
  const lowStockCount = stock.filter((s) => s.quantity <= s.alertLevel).length;

  // Dynamic Sales Overview Data based on salesTimeframe (7 days with Mon, Tue... vs 30 days)
  const salesChartData = React.useMemo(() => {
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const now = new Date();

    if (salesTimeframe === '7days') {
      const days = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().slice(0, 10);
        const dayLabel = i === 0 ? 'Today' : dayNames[d.getDay()];

        const daySales = payments
          .filter((p) => {
            if (!p.timestamp) return false;
            const pDate = new Date(p.timestamp);
            return (
              pDate.getFullYear() === d.getFullYear() &&
              pDate.getMonth() === d.getMonth() &&
              pDate.getDate() === d.getDate()
            );
          })
          .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

        days.push({
          day: dayLabel,
          date: dateStr,
          sales: daySales,
        });
      }
      return days;
    } else {
      const days = [];
      for (let i = 29; i >= 0; i -= 2) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().slice(0, 10);
        const dayLabel = `${d.getDate()} ${d.toLocaleString('default', { month: 'short' })}`;

        const daySales = payments
          .filter((p) => {
            if (!p.timestamp) return false;
            const pDate = new Date(p.timestamp);
            return (
              pDate.getFullYear() === d.getFullYear() &&
              pDate.getMonth() === d.getMonth() &&
              pDate.getDate() === d.getDate()
            );
          })
          .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

        days.push({
          day: dayLabel,
          date: dateStr,
          sales: daySales,
        });
      }
      return days;
    }
  }, [salesTimeframe, payments]);

  // Category sales breakdown computed from actual orders
  const categoryCounts: { [cat: string]: number } = {};
  orders.forEach((o) => {
    o.items.forEach((item) => {
      const foundMenu = menu.find((m) => m.id === item.menuItemId);
      const cat = foundMenu?.category || 'Main Course';
      categoryCounts[cat] = (categoryCounts[cat] || 0) + item.quantity;
    });
  });
  const totalCatItems = Object.values(categoryCounts).reduce((a, b) => a + b, 0);
  const categoryPalette = [
    '#16A34A', // Emerald
    '#3B82F6', // Blue
    '#F59E0B', // Amber
    '#EC4899', // Pink
    '#8B5CF6', // Purple
    '#EA580C', // Orange
    '#06B6D4', // Cyan
    '#10B981', // Teal
    '#E11D48', // Rose
    '#6366F1', // Indigo
    '#84CC16', // Lime
    '#D97706', // Yellow
  ];
  const staticCategoryColors: Record<string, string> = {
    'Main Course': '#16A34A',
    Starters: '#3B82F6',
    Beverages: '#F59E0B',
    Desserts: '#EC4899',
    Breads: '#8B5CF6',
    Biryani: '#EA580C',
    Snacks: '#06B6D4',
    Soups: '#10B981',
  };
  const categoryDonutData =
    orders.length > 0 && totalCatItems > 0
      ? Object.entries(categoryCounts).map(([name, count], idx) => ({
          name,
          value: totalCatItems > 0 ? Math.round((count / totalCatItems) * 100) : 0,
          color: staticCategoryColors[name] || categoryPalette[idx % categoryPalette.length],
        }))
      : [
          { name: 'No Orders Yet', value: 100, color: '#E2E8F0' },
        ];

  // Top Selling Items computed from real orders
  const foodItemMap: { [name: string]: { name: string; quantity: number; revenue: number; category: string; isVeg: boolean } } = {};
  orders.forEach((o) => {
    o.items.forEach((item) => {
      if (!foodItemMap[item.name]) {
        const found = menu.find((m) => m.id === item.menuItemId);
        foodItemMap[item.name] = {
          name: item.name,
          quantity: 0,
          revenue: 0,
          category: found?.category || 'Main Course',
          isVeg: found?.isVeg ?? true,
        };
      }
      foodItemMap[item.name].quantity += item.quantity;
      foodItemMap[item.name].revenue += item.price * item.quantity;
    });
  });

  const sortedFoodItems = Object.values(foodItemMap).sort((a, b) => b.quantity - a.quantity);
  const totalFoodPortionsSold = sortedFoodItems.reduce((acc, it) => acc + it.quantity, 0);
  const totalFoodRevenue = sortedFoodItems.reduce((acc, it) => acc + it.revenue, 0);
  const vegPortions = sortedFoodItems.filter((i) => i.isVeg).reduce((acc, it) => acc + it.quantity, 0);
  const nonVegPortions = totalFoodPortionsSold - vegPortions;
  const maxSoldFood = sortedFoodItems[0]?.quantity || 1;
  const topSellingDishes = sortedFoodItems.slice(0, 5).map((f, idx) => ({
    rank: idx + 1,
    name: f.name,
    sold: f.quantity,
    revenue: f.revenue,
    pct: Math.round((f.quantity / maxSoldFood) * 100),
    image: menu.find((m) => m.name === f.name)?.image,
  }));

  // ================= MODAL STATES FOR CRUD =================
  // Menu Item Modal
  const [showAddMenuModal, setShowAddMenuModal] = useState(false);
  const [newMenuName, setNewMenuName] = useState('');
  const [newMenuCat, setNewMenuCat] = useState<MenuCategory>('Main Course');
  const [newMenuPrice, setNewMenuPrice] = useState<number>(180);
  const [newMenuVeg, setNewMenuVeg] = useState<boolean>(true);
  const [newMenuImage, setNewMenuImage] = useState(
    'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=400&q=80'
  );

  // Photo handlers for menu dish
  const handleMenuPhotoCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewMenuImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Edit Menu Item Modal State
  const [editingMenuItem, setEditingMenuItem] = useState<MenuItem | null>(null);
  const [editMenuName, setEditMenuName] = useState('');
  const [editMenuCat, setEditMenuCat] = useState<MenuCategory>('Main Course');
  const [editMenuPrice, setEditMenuPrice] = useState<number>(0);
  const [editMenuVeg, setEditMenuVeg] = useState<boolean>(true);
  const [editMenuAvailable, setEditMenuAvailable] = useState<boolean>(true);
  const [editMenuDesc, setEditMenuDesc] = useState<string>('');
  const [editMenuVariant, setEditMenuVariant] = useState<string>('Regular');
  const [editMenuImage, setEditMenuImage] = useState<string>('');

  const handleOpenEditMenu = (item: MenuItem) => {
    setEditingMenuItem(item);
    setEditMenuName(item.name);
    setEditMenuCat(item.category);
    setEditMenuPrice(item.price);
    setEditMenuVeg(Boolean(item.isVeg));
    setEditMenuAvailable(item.available);
    setEditMenuDesc(item.description || '');
    setEditMenuVariant(item.variant || 'Regular');
    setEditMenuImage(item.image || '');
  };

  const handleEditMenuPhotoCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditMenuImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Staff Modals
  const [showAddStaffModal, setShowAddStaffModal] = useState(false);
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<UserRole>('waiter');
  const [newStaffId, setNewStaffId] = useState('EMP-104');
  const [newStaffPassword, setNewStaffPassword] = useState('password123');
  const [newStaffPhone, setNewStaffPhone] = useState('');
  const [newStaffAvatar, setNewStaffAvatar] = useState('');

  const [staffToEdit, setStaffToEdit] = useState<User | null>(null);
  const [editStaffName, setEditStaffName] = useState('');
  const [editStaffRole, setEditStaffRole] = useState<UserRole>('waiter');
  const [editStaffId, setEditStaffId] = useState('');
  const [editStaffPassword, setEditStaffPassword] = useState('password123');
  const [editStaffPhone, setEditStaffPhone] = useState('');
  const [editStaffAvatar, setEditStaffAvatar] = useState('');
  const [staffToDelete, setStaffToDelete] = useState<User | null>(null);
  const [itemToDelete, setItemToDelete] = useState<MenuItem | null>(null);
  const [tableToDelete, setTableToDelete] = useState<Table | null>(null);
  const [categoryToDelete, setCategoryToDelete] = useState<{ name: string; count: number } | null>(null);

  const handleNewStaffPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewStaffAvatar(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleEditStaffPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditStaffAvatar(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Stock Modals & Filters
  const [stockSearchQuery, setStockSearchQuery] = useState('');
  const [stockCategoryFilter, setStockCategoryFilter] = useState('All');
  const [showAddStockModal, setShowAddStockModal] = useState(false);
  const [newStockName, setNewStockName] = useState('');
  const [newStockCat, setNewStockCat] = useState<StockCategory>('Vegetables');
  const [newStockQty, setNewStockQty] = useState<number>(10);
  const [newStockUnit, setNewStockUnit] = useState<string>('kg');
  const [newStockCustomUnit, setNewStockCustomUnit] = useState<string>('');
  const [newStockAlert, setNewStockAlert] = useState<number>(5);
  const [newStockUnitPrice, setNewStockUnitPrice] = useState<number>(50);
  const [newStockPhoto, setNewStockPhoto] = useState<string>('');

  const [stockToRestock, setStockToRestock] = useState<StockItem | null>(null);
  const [restockAmount, setRestockAmount] = useState<number>(10);
  const [restockUnitCost, setRestockUnitCost] = useState<number>(0);
  const [restockSupplier, setRestockSupplier] = useState<string>('Direct Market');

  const [stockToEdit, setStockToEdit] = useState<StockItem | null>(null);
  const [editStockName, setEditStockName] = useState('');

  const [settingsForm, setSettingsForm] = useState(settings);
  useEffect(() => {
    setSettingsForm(settings);
  }, [settings]);
  const [editStockCat, setEditStockCat] = useState<StockCategory>('Vegetables');
  const [editStockQty, setEditStockQty] = useState<number>(0);
  const [editStockUnit, setEditStockUnit] = useState<string>('kg');
  const [editStockAlert, setEditStockAlert] = useState<number>(5);
  const [editStockUnitPrice, setEditStockUnitPrice] = useState<number>(0);
  const [editStockPhoto, setEditStockPhoto] = useState<string>('');
  const [stockToDelete, setStockToDelete] = useState<StockItem | null>(null);

  // Stock Sub-tab: 'inventory' | 'consumption'
  const [stockSubTab, setStockSubTab] = useState<'inventory' | 'consumption'>('inventory');
  const [showConsumeModal, setShowConsumeModal] = useState(false);
  const [consumeStockItemId, setConsumeStockItemId] = useState<string>('');
  const [consumeQty, setConsumeQty] = useState<number>(1);
  const [consumeReason, setConsumeReason] = useState<ConsumptionReason>('Kitchen Cooking');
  const [consumeNotes, setConsumeNotes] = useState<string>('');
  const [consumptionSearchQuery, setConsumptionSearchQuery] = useState<string>('');
  const [consumptionReasonFilter, setConsumptionReasonFilter] = useState<string>('All');

  const handleOpenConsumeModal = (item?: StockItem) => {
    if (item) {
      setConsumeStockItemId(item.id);
    } else if (stock.length > 0) {
      setConsumeStockItemId(stock[0].id);
    }
    setConsumeQty(1);
    setConsumeReason('Kitchen Cooking');
    setConsumeNotes('');
    setShowConsumeModal(true);
  };

  // Expense Modals
  const [showAddExpenseModal, setShowAddExpenseModal] = useState(false);
  const [newExpenseTitle, setNewExpenseTitle] = useState('');
  const [newExpenseCat, setNewExpenseCat] = useState<Expense['category']>('Kitchen Gas & Fuel');
  const [newExpenseAmount, setNewExpenseAmount] = useState<number>(1200);
  const [newExpenseMode, setNewExpenseMode] = useState<'Cash' | 'UPI' | 'Bank Transfer'>('Cash');
  const [newExpenseNotes, setNewExpenseNotes] = useState('');
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);

  // Bill Receipt Inspector Modal in Reports
  const [viewingBill, setViewingBill] = useState<Bill | null>(null);
  const [showResetConfirmModal, setShowResetConfirmModal] = useState(false);

  // Reports Filters & Advanced Date Range Selection
  const [reportsTimeframe, setReportsTimeframe] = useState<
    'today' | 'yesterday' | '7days' | 'month' | 'lastMonth' | 'customRange' | 'specificDate' | 'monthly' | 'all'
  >('today');
  const [customStartDate, setCustomStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [customEndDate, setCustomEndDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [specificDate, setSpecificDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [selectedMonth, setSelectedMonth] = useState(() => new Date().toISOString().slice(0, 7)); // YYYY-MM
  const [monthEndDate, setMonthEndDate] = useState(''); // Optional: limit within month
  const [showMonthlyDownloadModal, setShowMonthlyDownloadModal] = useState(false);
  const [modalMonth, setModalMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [modalRangeType, setModalRangeType] = useState<'fullMonth' | 'upToDate'>('fullMonth');
  const [modalMonthEndDate, setModalMonthEndDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [modalReportType, setModalReportType] = useState<string>('summary');
  const [reportsSubTab, setReportsSubTab] = useState<'summary' | 'orders' | 'discounts' | 'cancellations' | 'expenses'>('summary');
  const [reportsFilterPayment, setReportsFilterPayment] = useState<'All' | 'Cash' | 'UPI'>('All');
  const [reportsSearch, setReportsSearch] = useState('');
  const [newAuthorizerName, setNewAuthorizerName] = useState('');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingCategoryIndex, setEditingCategoryIndex] = useState<number | null>(null);
  const [editingCategoryValue, setEditingCategoryValue] = useState('');
  const [menuCategoryFilter, setMenuCategoryFilter] = useState('All');

  const configuredCategories = React.useMemo(() => {
    const fromSettings =
      settings.menuCategories && settings.menuCategories.length > 0
        ? settings.menuCategories
        : ['Main Course', 'Starters', 'Beverages', 'Desserts', 'Breads', 'Biryani', 'Snacks', 'Soups'];
    const fromMenu = menu.map((m) => m.category).filter(Boolean);
    return Array.from(new Set([...fromSettings, ...fromMenu]));
  }, [settings.menuCategories, menu]);

  const handleAddCategory = (rawName: string) => {
    const trimmed = rawName.trim();
    if (!trimmed) return;
    const exists = configuredCategories.some((c) => c.toLowerCase() === trimmed.toLowerCase());
    if (exists) {
      addToast({
        title: 'Category Exists',
        message: `"${trimmed}" is already in the category list.`,
        type: 'warning',
      });
      return;
    }
    const updated = [...configuredCategories, trimmed];
    updateSettings({ menuCategories: updated });
    setNewCategoryName('');
    addToast({
      title: 'Category Added',
      message: `"${trimmed}" added to menu categories.`,
      type: 'success',
    });
  };

  const handleUpdateCategory = (oldName: string, newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed || trimmed === oldName) {
      setEditingCategoryIndex(null);
      return;
    }
    const updated = configuredCategories.map((c) => (c === oldName ? trimmed : c));
    updateSettings({ menuCategories: updated });
    menu.forEach((m) => {
      if (m.category === oldName) {
        updateMenuItem(m.id, { category: trimmed });
      }
    });
    setEditingCategoryIndex(null);
    setEditingCategoryValue('');
    addToast({
      title: 'Category Renamed',
      message: `Renamed "${oldName}" to "${trimmed}" and updated menu items.`,
      type: 'success',
    });
  };

  const handleDeleteCategory = (catToDelete: string) => {
    if (configuredCategories.length <= 1) {
      addToast({
        title: 'Cannot Delete',
        message: 'You must maintain at least one menu category.',
        type: 'warning',
      });
      return;
    }
    const updated = configuredCategories.filter((c) => c !== catToDelete);
    updateSettings({ menuCategories: updated });
    const fallbackCat = updated[0] || 'Main Course';
    menu.forEach((m) => {
      if (m.category === catToDelete) {
        updateMenuItem(m.id, { category: fallbackCat });
      }
    });
    addToast({
      title: 'Category Removed',
      message: `"${catToDelete}" removed. Any existing dishes moved to "${fallbackCat}".`,
      type: 'info',
    });
  };

  const handleOpenAddMenu = () => {
    setNewMenuName('');
    setNewMenuCat((configuredCategories[0] as MenuCategory) || 'Main Course');
    setNewMenuPrice(180);
    setNewMenuVeg(true);
    setNewMenuImage(
      'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=400&q=80'
    );
    setShowAddMenuModal(true);
  };

  const handleStockPhotoCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewStockPhoto(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleEditStockPhotoCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditStockPhoto(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Search filters
  const [menuSearch, setMenuSearch] = useState('');
  const [ordersSearch, setOrdersSearch] = useState('');
  const [ordersStatusFilter, setOrdersStatusFilter] = useState<string>('All');

  // Selected Order for Drawer
  const [inspectOrder, setInspectOrder] = useState<typeof orders[0] | null>(null);

  const handleOpenAddStaff = (defaultRole: UserRole = 'waiter') => {
    setNewStaffRole(defaultRole);
    const countInRole = staff.filter((s) => s.role === defaultRole).length + 1;
    const prefix =
      defaultRole === 'waiter'
        ? 'EMP-10'
        : defaultRole === 'kitchen'
        ? 'EMP-20'
        : defaultRole === 'cashier'
        ? 'EMP-30'
        : 'EMP-40';
    let candidateNum = countInRole;
    let candidateId = `${prefix}${candidateNum}`;
    while (staff.some((s) => s.employeeId?.toUpperCase() === candidateId.toUpperCase())) {
      candidateNum++;
      candidateId = `${prefix}${candidateNum}`;
    }
    setNewStaffId(candidateId);
    setNewStaffName('');
    setNewStaffPassword('password123');
    setNewStaffPhone('');
    setNewStaffAvatar('');
    setShowAddStaffModal(true);
  };

  const handleOpenEditStaff = (member: User) => {
    setStaffToEdit(member);
    setEditStaffName(member.name);
    setEditStaffRole(member.role);
    setEditStaffId(member.employeeId);
    setEditStaffPassword(member.password || 'password123');
    setEditStaffPhone(member.phone || '+91 ');
    setEditStaffAvatar(member.avatar || '');
  };

  const handleOpenRestockModal = (stk: StockItem) => {
    setStockToRestock(stk);
    setRestockAmount(10);
    setRestockUnitCost(stk.unitPrice || 0);
    setRestockSupplier('Local Mandi / Vendor');
  };

  const handleOpenEditStock = (stk: StockItem) => {
    setStockToEdit(stk);
    setEditStockName(stk.name);
    setEditStockCat(stk.category);
    setEditStockQty(stk.quantity);
    setEditStockUnit(stk.unit);
    setEditStockAlert(stk.alertLevel);
    setEditStockUnitPrice(stk.unitPrice || 0);
    setEditStockPhoto(stk.image || '');
  };

  // Flexible Timeframe filtering predicate generator for specific dates, ranges, and months
  const getFilterPredicate = (
    tf: 'today' | 'yesterday' | '7days' | 'month' | 'lastMonth' | 'customRange' | 'specificDate' | 'monthly' | 'all' = reportsTimeframe,
    cStart: string = customStartDate,
    cEnd: string = customEndDate,
    sDate: string = specificDate,
    sMonth: string = selectedMonth,
    mEnd: string = monthEndDate
  ) => {
    return (dateStr?: string): boolean => {
      if (!dateStr) return false;
      if (tf === 'all') return true;
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return false;

      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const itemDateStr = `${year}-${month}-${day}`;

      const currNow = new Date();
      const todayStr = `${currNow.getFullYear()}-${String(currNow.getMonth() + 1).padStart(2, '0')}-${String(currNow.getDate()).padStart(2, '0')}`;

      if (tf === 'today') {
        return itemDateStr === todayStr;
      }
      if (tf === 'yesterday') {
        const yDate = new Date(currNow);
        yDate.setDate(yDate.getDate() - 1);
        const yStr = `${yDate.getFullYear()}-${String(yDate.getMonth() + 1).padStart(2, '0')}-${String(yDate.getDate()).padStart(2, '0')}`;
        return itemDateStr === yStr;
      }
      if (tf === '7days') {
        const diffMs = currNow.getTime() - d.getTime();
        return diffMs >= 0 && diffMs <= 7 * 24 * 60 * 60 * 1000;
      }
      if (tf === 'month') {
        return d.getMonth() === currNow.getMonth() && d.getFullYear() === currNow.getFullYear();
      }
      if (tf === 'lastMonth') {
        const lastM = new Date(currNow.getFullYear(), currNow.getMonth() - 1, 1);
        return d.getMonth() === lastM.getMonth() && d.getFullYear() === lastM.getFullYear();
      }
      if (tf === 'specificDate') {
        return sDate ? itemDateStr === sDate : true;
      }
      if (tf === 'customRange') {
        if (cStart && cEnd) {
          return itemDateStr >= cStart && itemDateStr <= cEnd;
        } else if (cStart) {
          return itemDateStr >= cStart;
        } else if (cEnd) {
          return itemDateStr <= cEnd;
        }
        return true;
      }
      if (tf === 'monthly') {
        if (!sMonth) return true;
        const itemMonth = `${year}-${month}`;
        if (itemMonth !== sMonth) return false;
        if (mEnd) {
          return itemDateStr <= mEnd;
        }
        return true;
      }
      return true;
    };
  };

  // Export to PDF engine with Vaa Nanba branding & dedicated sub-report schemas
  const handleExportPDF = (
    overrideType?: string,
    customMeta?: {
      timeframe?: 'today' | 'yesterday' | '7days' | 'month' | 'lastMonth' | 'customRange' | 'specificDate' | 'monthly' | 'all';
      startDate?: string;
      endDate?: string;
      specificDate?: string;
      month?: string;
      monthEndDate?: string;
    }
  ) => {
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const todayStr = new Date().toISOString().slice(0, 10);
      const restaurantTitle = (settings.restaurantName || 'Vaa Nanba Restaurant').trim();
      const currentRole = currentUser?.role?.toUpperCase() || 'ADMIN';
      const currentUserTitle = currentUser?.name || 'Administrator';

      const effTf = customMeta?.timeframe || reportsTimeframe;
      const effStart = customMeta?.startDate || customStartDate;
      const effEnd = customMeta?.endDate || customEndDate;
      const effSpecific = customMeta?.specificDate || specificDate;
      const effMonth = customMeta?.month || selectedMonth;
      const effMonthEnd = customMeta?.monthEndDate !== undefined ? customMeta.monthEndDate : monthEndDate;

      let timeframeLabel = 'All-Time Records';
      let exportDateSuffix = todayStr;

      if (effTf === 'today') {
        timeframeLabel = `Today (${todayStr})`;
        exportDateSuffix = todayStr;
      } else if (effTf === 'yesterday') {
        const yDate = new Date();
        yDate.setDate(yDate.getDate() - 1);
        const yStr = yDate.toISOString().slice(0, 10);
        timeframeLabel = `Yesterday (${yStr})`;
        exportDateSuffix = yStr;
      } else if (effTf === '7days') {
        timeframeLabel = 'Last 7 Days';
        exportDateSuffix = `Last_7_Days_${todayStr}`;
      } else if (effTf === 'month') {
        const mTitle = new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' });
        timeframeLabel = `This Month (${mTitle})`;
        exportDateSuffix = `This_Month_${todayStr.slice(0, 7)}`;
      } else if (effTf === 'lastMonth') {
        const lmDate = new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1);
        const lmTitle = lmDate.toLocaleString('en-US', { month: 'long', year: 'numeric' });
        timeframeLabel = `Last Month (${lmTitle})`;
        exportDateSuffix = `Last_Month_${lmDate.toISOString().slice(0, 7)}`;
      } else if (effTf === 'specificDate') {
        timeframeLabel = `Specific Date: ${effSpecific}`;
        exportDateSuffix = `Date_${effSpecific}`;
      } else if (effTf === 'customRange') {
        timeframeLabel = `Date Range: ${effStart} to ${effEnd}`;
        exportDateSuffix = `${effStart}_to_${effEnd}`;
      } else if (effTf === 'monthly') {
        const [y, m] = (effMonth || todayStr.slice(0, 7)).split('-');
        const monthDate = new Date(Number(y), Number(m) - 1, 1);
        const monthName = monthDate.toLocaleString('en-US', { month: 'long', year: 'numeric' });
        if (effMonthEnd) {
          timeframeLabel = `Monthly: ${monthName} (Up to ${effMonthEnd})`;
          exportDateSuffix = `Monthly_${effMonth}_up_to_${effMonthEnd}`;
        } else {
          timeframeLabel = `Monthly Audit: ${monthName}`;
          exportDateSuffix = `Monthly_${effMonth}`;
        }
      }

      // Compute filtered records specifically for this PDF export
      const predicate = getFilterPredicate(effTf, effStart, effEnd, effSpecific, effMonth, effMonthEnd);
      const pdfPayments = payments.filter((p) => predicate(p.timestamp));
      const pdfPaidBills = bills.filter((b) => b.status === 'Paid' && predicate(b.paidAt));
      const pdfExpenses = expenses.filter((e) => predicate(e.date));
      const pdfRestocks = restockRecords.filter((r) => predicate(r.timestamp));
      const pdfCancellations = (cancellations || []).filter((c) => predicate(c.cancelledAt));
      const pdfDiscountedPayments = pdfPayments.filter((p) => (Number(p.discountAmount) || 0) > 0);
      const pdfOrders = orders.filter((o) => predicate(o.createdAt));

      const pdfGrossRevenue = pdfPayments.reduce((sum, p) => sum + p.amount, 0);
      const pdfTotalDiscounts = pdfDiscountedPayments.reduce((s, p) => s + (Number(p.discountAmount) || 0), 0);
      const pdfTotalVoided = pdfCancellations.reduce((s, c) => s + (Number(c.totalAmount) || 0), 0);
      const pdfStockExpenses = pdfExpenses
        .filter((e) => e.category === 'Stock / Ingredients')
        .reduce((s, e) => s + e.amount, 0) + pdfRestocks.reduce((s, r) => s + r.totalCost, 0);
      const pdfOperatingExpenses = pdfExpenses
        .filter((e) => e.category !== 'Stock / Ingredients')
        .reduce((s, e) => s + e.amount, 0);
      const pdfTotalAllExpenses = pdfStockExpenses + pdfOperatingExpenses;

      // Decide report type
      let rType = overrideType;
      if (!rType) {
        if (activeTab === 'reports') {
          rType = reportsSubTab; // 'summary' | 'orders' | 'discounts' | 'cancellations' | 'expenses'
        } else if (activeTab === 'food-reports') {
          rType = 'food';
        } else if (activeTab === 'stock') {
          rType = 'stock';
        } else if (activeTab === 'staff') {
          rType = 'staff';
        } else {
          rType = 'summary';
        }
      }

      // Formatting helpers for crisp PDF typography without Unicode encoding errors
      const formatPDFCurrency = (amt: number) => {
        const rounded = Math.round(amt || 0);
        return `Rs. ${rounded.toLocaleString('en-IN')}`;
      };

      const formatPDFDateTime = (iso?: string) => {
        if (!iso) return '-';
        try {
          const d = new Date(iso);
          const day = String(d.getDate()).padStart(2, '0');
          const month = d.toLocaleString('en-US', { month: 'short' });
          const hours = String(d.getHours()).padStart(2, '0');
          const mins = String(d.getMinutes()).padStart(2, '0');
          return `${day} ${month} ${hours}:${mins}`;
        } catch {
          return '-';
        }
      };

      let repName = 'Executive Financial & Sales Audit Report';
      let fileName = `Vaa_Nanba_Financial_Summary_Report_${exportDateSuffix}.pdf`;

      if (rType === 'summary') {
        repName = 'Executive Financial & Sales Audit Report';
        fileName = `Vaa_Nanba_Financial_Summary_Report_${exportDateSuffix}.pdf`;

        // Executive KPI summary (Sales is NOT reduced by expenses)
        autoTable(doc, {
          startY: 36,
          margin: { left: 12, right: 12, top: 36, bottom: 20 },
          theme: 'grid',
          head: [
            [
              'Total Sales Revenue',
              'Tax Collected',
              'Discounts Granted',
              'Expenses Logged (Mark)',
              'Settled Bills',
            ],
          ],
          body: [
            [
              formatPDFCurrency(pdfGrossRevenue),
              formatPDFCurrency(pdfPaidBills.reduce((s, b) => s + (b.taxAmount || 0), 0)),
              formatPDFCurrency(pdfTotalDiscounts),
              formatPDFCurrency(pdfTotalAllExpenses),
              `${pdfPaidBills.length} Bills`,
            ],
          ],
          headStyles: {
            fillColor: [16, 185, 129],
            textColor: [255, 255, 255],
            fontStyle: 'bold',
            fontSize: 7.5,
            halign: 'center',
          },
          bodyStyles: {
            fontStyle: 'bold',
            fontSize: 8.5,
            halign: 'center',
            textColor: [15, 23, 42],
          },
          columnStyles: {
            0: { cellWidth: 38 },
            1: { cellWidth: 36 },
            2: { cellWidth: 36 },
            3: { cellWidth: 42 },
            4: { cellWidth: 34 },
          },
        });

        // Itemized settled bills with proportional column widths (Sum = 186mm)
        const tableRows = pdfPaidBills.map((b) => {
          const bOrders = pdfOrders.filter((o) => (b.orderIds || []).includes(o.id) || o.billId === b.id);
          const itemsSummary =
            bOrders
              .flatMap((o) => (o.items || []).map((i) => `${i.quantity}x ${i.name}`))
              .join(', ') || 'Dine-in Order';

          return [
            `#${b.id.slice(-6).toUpperCase()}`,
            b.tableName || 'Counter',
            b.customerName || 'Guest',
            itemsSummary.length > 35 ? itemsSummary.slice(0, 33) + '...' : itemsSummary,
            b.paymentMode || 'Cash',
            formatPDFCurrency(b.subtotal),
            b.discountAmount ? `- ${formatPDFCurrency(b.discountAmount)}` : '0',
            formatPDFCurrency(b.total),
            formatPDFDateTime(b.paidAt),
          ];
        });

        autoTable(doc, {
          startY: (doc as any).lastAutoTable.finalY + 6,
          margin: { left: 12, right: 12, top: 36, bottom: 20 },
          theme: 'striped',
          head: [
            ['Bill #', 'Table', 'Customer', 'Items Summary', 'Mode', 'Subtotal', 'Discount', 'Total Paid', 'Paid At'],
          ],
          body:
            tableRows.length > 0
              ? tableRows
              : [['-', '-', 'No settled bills found for this timeframe', '-', '-', '-', '-', '-', '-']],
          headStyles: {
            fillColor: [11, 59, 36],
            textColor: [255, 255, 255],
            fontStyle: 'bold',
            fontSize: 7.2,
          },
          bodyStyles: { fontSize: 7, textColor: [30, 41, 59] },
          alternateRowStyles: { fillColor: [248, 250, 252] },
          columnStyles: {
            0: { cellWidth: 20, halign: 'center' },
            1: { cellWidth: 18, halign: 'center' },
            2: { cellWidth: 22 },
            3: { cellWidth: 46 },
            4: { cellWidth: 18, halign: 'center' },
            5: { cellWidth: 18, halign: 'right' },
            6: { cellWidth: 16, halign: 'right' },
            7: { cellWidth: 18, halign: 'right', fontStyle: 'bold' },
            8: { cellWidth: 20, halign: 'center' },
          },
        });
      } else if (rType === 'orders') {
        repName = 'Orders & Kitchen Tickets Report';
        fileName = `Vaa_Nanba_Orders_Report_${exportDateSuffix}.pdf`;

        const activeOrderList = pdfOrders;
        const pendingCount = activeOrderList.filter((o) => o.status === 'Pending').length;
        const prepCount = activeOrderList.filter((o) => o.status === 'Preparing').length;
        const readyCount = activeOrderList.filter((o) => o.status === 'Ready').length;
        const delivCount = activeOrderList.filter((o) => o.status === 'Delivered').length;
        const cancCount = activeOrderList.filter((o) => o.status === 'Cancelled').length;

        autoTable(doc, {
          startY: 36,
          margin: { left: 12, right: 12, top: 36, bottom: 20 },
          theme: 'grid',
          head: [['Total Orders Placed', 'Pending', 'Preparing', 'Ready to Serve', 'Delivered', 'Cancelled']],
          body: [
            [
              `${activeOrderList.length} Orders`,
              `${pendingCount}`,
              `${prepCount}`,
              `${readyCount}`,
              `${delivCount}`,
              `${cancCount}`,
            ],
          ],
          headStyles: {
            fillColor: [16, 185, 129],
            textColor: [255, 255, 255],
            fontStyle: 'bold',
            fontSize: 7.5,
            halign: 'center',
          },
          bodyStyles: {
            fontStyle: 'bold',
            fontSize: 8.5,
            halign: 'center',
            textColor: [15, 23, 42],
          },
          columnStyles: {
            0: { cellWidth: 36 },
            1: { cellWidth: 30 },
            2: { cellWidth: 30 },
            3: { cellWidth: 30 },
            4: { cellWidth: 30 },
            5: { cellWidth: 30 },
          },
        });

        const orderRows = activeOrderList.map((o) => {
          const tName = tables.find((t) => t.id === o.tableId)?.name || o.tableName || 'Table';
          const itemsStr = (o.items || []).map((i) => `${i.quantity}x ${i.name}`).join(', ');
          const totalVal = (o.items || []).reduce((s, i) => s + i.price * i.quantity, 0);

          return [
            `#${o.orderNumber}`,
            tName,
            itemsStr.length > 50 ? itemsStr.slice(0, 48) + '...' : itemsStr,
            formatPDFCurrency(totalVal),
            o.status,
            o.customerName || 'Guest',
            formatPDFDateTime(o.createdAt),
          ];
        });

        autoTable(doc, {
          startY: (doc as any).lastAutoTable.finalY + 6,
          margin: { left: 12, right: 12, top: 36, bottom: 20 },
          theme: 'striped',
          head: [['Order #', 'Table', 'Dishes Ordered', 'Amount', 'Status', 'Customer', 'Placed At']],
          body:
            orderRows.length > 0
              ? orderRows
              : [['-', '-', 'No orders logged in this timeframe', '-', '-', '-', '-']],
          headStyles: {
            fillColor: [11, 59, 36],
            textColor: [255, 255, 255],
            fontStyle: 'bold',
            fontSize: 7.2,
          },
          bodyStyles: { fontSize: 7, textColor: [30, 41, 59] },
          alternateRowStyles: { fillColor: [248, 250, 252] },
          columnStyles: {
            0: { cellWidth: 18, halign: 'center' },
            1: { cellWidth: 18, halign: 'center' },
            2: { cellWidth: 56 },
            3: { cellWidth: 22, halign: 'right', fontStyle: 'bold' },
            4: { cellWidth: 22, halign: 'center' },
            5: { cellWidth: 26 },
            6: { cellWidth: 24, halign: 'center' },
          },
        });
      } else if (rType === 'discounts') {
        repName = 'Customer Discounts & Authorizations Audit Report';
        fileName = `Vaa_Nanba_Discounts_Audit_Report_${exportDateSuffix}.pdf`;

        autoTable(doc, {
          startY: 36,
          margin: { left: 12, right: 12, top: 36, bottom: 20 },
          theme: 'grid',
          head: [
            ['Total Discounts Given', 'Discounted Bills Count', 'Average Discount / Bill', 'Timeframe Filter'],
          ],
          body: [
            [
              formatPDFCurrency(pdfTotalDiscounts),
              `${pdfDiscountedPayments.length} Bills`,
              formatPDFCurrency(
                pdfDiscountedPayments.length > 0
                  ? Math.round(pdfTotalDiscounts / pdfDiscountedPayments.length)
                  : 0
              ),
              timeframeLabel,
            ],
          ],
          headStyles: {
            fillColor: [217, 119, 6],
            textColor: [255, 255, 255],
            fontStyle: 'bold',
            fontSize: 7.5,
            halign: 'center',
          },
          bodyStyles: {
            fontStyle: 'bold',
            fontSize: 8.5,
            halign: 'center',
            textColor: [15, 23, 42],
          },
          columnStyles: {
            0: { cellWidth: 46 },
            1: { cellWidth: 44 },
            2: { cellWidth: 46 },
            3: { cellWidth: 50 },
          },
        });

        const discountRows = pdfDiscountedPayments.map((p) => {
          const matchingBill = bills.find((b) => b.id === p.billId || b.id === p.id);

          return [
            `#${(p.billId || p.id).slice(-6).toUpperCase()}`,
            matchingBill?.tableName || 'Table / Counter',
            p.customerName || matchingBill?.customerName || 'Valued Guest',
            formatPDFCurrency(p.amount),
            `- ${formatPDFCurrency(p.discountAmount || 0)}`,
            p.discountAuthorizedBy || 'Admin / Owner',
            p.discountReason || 'Authorized Discount',
            formatPDFDateTime(p.timestamp),
          ];
        });

        autoTable(doc, {
          startY: (doc as any).lastAutoTable.finalY + 6,
          margin: { left: 12, right: 12, top: 36, bottom: 20 },
          theme: 'striped',
          head: [
            ['Bill #', 'Table', 'Customer', 'Final Paid', 'Discount Given', 'Authorized By', 'Approval Reason', 'Date & Time'],
          ],
          body:
            discountRows.length > 0
              ? discountRows
              : [['-', '-', 'No discounts recorded for this period', '-', '-', '-', '-', '-']],
          headStyles: {
            fillColor: [180, 83, 9],
            textColor: [255, 255, 255],
            fontStyle: 'bold',
            fontSize: 7.2,
          },
          bodyStyles: { fontSize: 7, textColor: [30, 41, 59] },
          alternateRowStyles: { fillColor: [254, 243, 199] },
          columnStyles: {
            0: { cellWidth: 20, halign: 'center' },
            1: { cellWidth: 18, halign: 'center' },
            2: { cellWidth: 24 },
            3: { cellWidth: 20, halign: 'right' },
            4: { cellWidth: 20, halign: 'right', fontStyle: 'bold' },
            5: { cellWidth: 26 },
            6: { cellWidth: 34 },
            7: { cellWidth: 24, halign: 'center' },
          },
        });
      } else if (rType === 'cancellations') {
        repName = 'Void Orders & Item Cancellations Audit Report';
        fileName = `Vaa_Nanba_Cancellations_Audit_Report_${exportDateSuffix}.pdf`;

        autoTable(doc, {
          startY: 36,
          margin: { left: 12, right: 12, top: 36, bottom: 20 },
          theme: 'grid',
          head: [['Total Void Incidents', 'Total Revenue Voided', 'Timeframe Filter', 'Security Policy']],
          body: [
            [
              `${pdfCancellations.length} Void Records`,
              formatPDFCurrency(pdfTotalVoided),
              timeframeLabel,
              'Cashier / Admin Authorized Only',
            ],
          ],
          headStyles: {
            fillColor: [225, 29, 72],
            textColor: [255, 255, 255],
            fontStyle: 'bold',
            fontSize: 7.5,
            halign: 'center',
          },
          bodyStyles: {
            fontStyle: 'bold',
            fontSize: 8.5,
            halign: 'center',
            textColor: [15, 23, 42],
          },
          columnStyles: {
            0: { cellWidth: 46 },
            1: { cellWidth: 46 },
            2: { cellWidth: 44 },
            3: { cellWidth: 50 },
          },
        });

        const cancelRows = pdfCancellations.map((c) => {
          const itemDesc =
            c.type === 'full_order'
              ? `Full Order #${c.orderNumber} (${(c.items || []).length} items)`
              : (c.items || []).map((it) => `${it.quantity}x ${it.name}`).join(', ') || 'Voided Dish';

          return [
            `#${c.id.slice(-6).toUpperCase()}`,
            `#${c.orderNumber}`,
            c.type === 'full_order' ? 'Full Order' : 'Specific Dish',
            itemDesc,
            formatPDFCurrency(c.totalAmount),
            c.reason,
            c.cancelledBy || 'Cashier',
            formatPDFDateTime(c.cancelledAt),
          ];
        });

        autoTable(doc, {
          startY: (doc as any).lastAutoTable.finalY + 6,
          margin: { left: 12, right: 12, top: 36, bottom: 20 },
          theme: 'striped',
          head: [
            ['Void ID', 'Order #', 'Void Type', 'Items Voided', 'Amount Lost', 'Cancellation Reason', 'Cancelled By', 'Time'],
          ],
          body:
            cancelRows.length > 0
              ? cancelRows
              : [['-', '-', 'No cancellations or voids recorded in this timeframe', '-', '-', '-', '-', '-']],
          headStyles: {
            fillColor: [159, 18, 57],
            textColor: [255, 255, 255],
            fontStyle: 'bold',
            fontSize: 7.2,
          },
          bodyStyles: { fontSize: 7, textColor: [30, 41, 59] },
          alternateRowStyles: { fillColor: [255, 241, 242] },
          columnStyles: {
            0: { cellWidth: 20, halign: 'center' },
            1: { cellWidth: 18, halign: 'center' },
            2: { cellWidth: 22, halign: 'center' },
            3: { cellWidth: 44 },
            4: { cellWidth: 22, halign: 'right', fontStyle: 'bold' },
            5: { cellWidth: 38 },
            6: { cellWidth: 22 },
          },
        });
      } else if (rType === 'expenses') {
        repName = 'Itemized Operating Expenses Report';
        fileName = `Vaa_Nanba_Expenses_Report_${exportDateSuffix}.pdf`;

        // Expenses header card highlighting: Sales is NOT reduced by expenses
        autoTable(doc, {
          startY: 36,
          margin: { left: 12, right: 12, top: 36, bottom: 20 },
          theme: 'grid',
          head: [['Total Expenses Logged', 'Expense Entries', 'Timeframe Filter', 'Sales Treatment']],
          body: [
            [
              formatPDFCurrency(pdfTotalAllExpenses),
              `${pdfExpenses.length} Records`,
              timeframeLabel,
              'Marks Only (Sales Untouched)',
            ],
          ],
          headStyles: {
            fillColor: [234, 88, 12],
            textColor: [255, 255, 255],
            fontStyle: 'bold',
            fontSize: 7.5,
            halign: 'center',
          },
          bodyStyles: {
            fontStyle: 'bold',
            fontSize: 8.5,
            halign: 'center',
            textColor: [15, 23, 42],
          },
          columnStyles: {
            0: { cellWidth: 48 },
            1: { cellWidth: 42 },
            2: { cellWidth: 46 },
            3: { cellWidth: 50 },
          },
        });

        const expenseRows = pdfExpenses.map((e) => {
          const dateStr = e.date ? new Date(e.date).toLocaleDateString('en-IN') : '-';
          return [
            dateStr,
            e.category,
            e.title + (e.notes ? ` (${e.notes})` : ''),
            e.paymentMode,
            e.recordedBy || 'Admin',
            formatPDFCurrency(e.amount),
          ];
        });

        autoTable(doc, {
          startY: (doc as any).lastAutoTable.finalY + 6,
          margin: { left: 12, right: 12, top: 36, bottom: 20 },
          theme: 'striped',
          head: [['Date', 'Category', 'Description / Title', 'Payment Mode', 'Logged By', 'Amount']],
          body:
            expenseRows.length > 0
              ? expenseRows
              : [['-', 'No expenses logged for this timeframe', '-', '-', '-', '-']],
          headStyles: {
            fillColor: [154, 52, 18],
            textColor: [255, 255, 255],
            fontStyle: 'bold',
            fontSize: 7.2,
          },
          bodyStyles: { fontSize: 7, textColor: [30, 41, 59] },
          alternateRowStyles: { fillColor: [255, 247, 237] },
          columnStyles: {
            0: { cellWidth: 24, halign: 'center' },
            1: { cellWidth: 32 },
            2: { cellWidth: 58 },
            3: { cellWidth: 22, halign: 'center' },
            4: { cellWidth: 24 },
            5: { cellWidth: 26, halign: 'right', fontStyle: 'bold' },
          },
        });
      } else if (rType === 'food') {
        repName = 'Food Menu & Kitchen Analytics Report';
        fileName = `Vaa_Nanba_Food_Analytics_Report_${todayStr}.pdf`;

        autoTable(doc, {
          startY: 36,
          margin: { left: 12, right: 12, top: 36, bottom: 20 },
          theme: 'grid',
          head: [['Total Portions Prepared', 'Dishes in Catalog', 'Top Selling Dish', 'Timeframe Filter']],
          body: [
            [
              `${totalFoodPortionsSold} Portions`,
              `${menu.length} Dishes`,
              topSellingDishes[0]?.name || 'N/A',
              timeframeLabel,
            ],
          ],
          headStyles: {
            fillColor: [16, 185, 129],
            textColor: [255, 255, 255],
            fontStyle: 'bold',
            fontSize: 7.5,
            halign: 'center',
          },
          bodyStyles: {
            fontStyle: 'bold',
            fontSize: 8.5,
            halign: 'center',
            textColor: [15, 23, 42],
          },
          columnStyles: {
            0: { cellWidth: 46 },
            1: { cellWidth: 44 },
            2: { cellWidth: 48 },
            3: { cellWidth: 48 },
          },
        });

        const foodRows = sortedFoodItems.map((f) => {
          const mItem = menu.find((m) => m.name === f.name);
          return [
            f.name,
            f.category,
            formatPDFCurrency(mItem?.price || 0),
            `${f.quantity} portions`,
            formatPDFCurrency(f.revenue),
            f.isVeg ? 'Vegetarian' : 'Non-Vegetarian',
          ];
        });

        autoTable(doc, {
          startY: (doc as any).lastAutoTable.finalY + 6,
          margin: { left: 12, right: 12, top: 36, bottom: 20 },
          theme: 'striped',
          head: [['Dish Name', 'Category', 'Menu Price', 'Portions Sold', 'Total Revenue Generated', 'Diet Type']],
          body:
            foodRows.length > 0
              ? foodRows
              : [['-', 'No food portions sold yet', '-', '-', '-', '-']],
          headStyles: {
            fillColor: [11, 59, 36],
            textColor: [255, 255, 255],
            fontStyle: 'bold',
            fontSize: 7.2,
          },
          bodyStyles: { fontSize: 7, textColor: [30, 41, 59] },
          alternateRowStyles: { fillColor: [248, 250, 252] },
          columnStyles: {
            0: { cellWidth: 46 },
            1: { cellWidth: 30 },
            2: { cellWidth: 24, halign: 'right' },
            3: { cellWidth: 26, halign: 'center' },
            4: { cellWidth: 32, halign: 'right', fontStyle: 'bold' },
            5: { cellWidth: 28, halign: 'center' },
          },
        });
      } else if (rType === 'stock') {
        repName = 'Stock & Kitchen Inventory Report';
        fileName = `Vaa_Nanba_Inventory_Report_${todayStr}.pdf`;

        const totalValue = stock.reduce((s, i) => s + i.quantity * (i.unitPrice || 0), 0);
        const lowCount = stock.filter((i) => i.quantity <= i.alertLevel).length;

        autoTable(doc, {
          startY: 36,
          margin: { left: 12, right: 12, top: 36, bottom: 20 },
          theme: 'grid',
          head: [['Total Ingredients', 'Low Stock Alerts', 'Total Inventory Value', 'Stock Auto-Deduct']],
          body: [
            [
              `${stock.length} Items`,
              `${lowCount} Items Alerting`,
              formatPDFCurrency(totalValue),
              settings.autoDeductStock ? 'Enabled' : 'Disabled',
            ],
          ],
          headStyles: {
            fillColor: [2, 132, 199],
            textColor: [255, 255, 255],
            fontStyle: 'bold',
            fontSize: 7.5,
            halign: 'center',
          },
          bodyStyles: {
            fontStyle: 'bold',
            fontSize: 8.5,
            halign: 'center',
            textColor: [15, 23, 42],
          },
          columnStyles: {
            0: { cellWidth: 46 },
            1: { cellWidth: 44 },
            2: { cellWidth: 48 },
            3: { cellWidth: 48 },
          },
        });

        const stockRows = stock.map((s) => {
          const isLow = s.quantity <= s.alertLevel;
          const val = s.quantity * (s.unitPrice || 0);
          return [
            s.name,
            s.category,
            `${s.quantity} ${s.unit}`,
            `${s.alertLevel} ${s.unit}`,
            formatPDFCurrency(s.unitPrice || 0),
            formatPDFCurrency(val),
            isLow ? 'LOW STOCK ALERT' : 'Normal',
          ];
        });

        autoTable(doc, {
          startY: (doc as any).lastAutoTable.finalY + 6,
          margin: { left: 12, right: 12, top: 36, bottom: 20 },
          theme: 'striped',
          head: [['Ingredient Name', 'Category', 'Current Quantity', 'Min Alert Level', 'Unit Price', 'Total Value', 'Status']],
          body:
            stockRows.length > 0
              ? stockRows
              : [['-', 'No stock items loaded', '-', '-', '-', '-', '-']],
          headStyles: {
            fillColor: [3, 105, 161],
            textColor: [255, 255, 255],
            fontStyle: 'bold',
            fontSize: 7.2,
          },
          bodyStyles: { fontSize: 7, textColor: [30, 41, 59] },
          alternateRowStyles: { fillColor: [240, 249, 255] },
          columnStyles: {
            0: { cellWidth: 38 },
            1: { cellWidth: 26 },
            2: { cellWidth: 22, halign: 'center' },
            3: { cellWidth: 22, halign: 'center' },
            4: { cellWidth: 24, halign: 'right' },
            5: { cellWidth: 28, halign: 'right', fontStyle: 'bold' },
            6: { cellWidth: 26, halign: 'center' },
          },
        });
      }

      // Single pass application of pristine headers and footers to every page
      const totalPages = (doc as any).internal.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);

        // Header Background Banner
        doc.setFillColor(11, 59, 36); // #0B3B24 dark emerald
        doc.rect(0, 0, 210, 24, 'F');

        // Restaurant Brand Header
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(13);
        doc.setTextColor(255, 255, 255);
        doc.text(restaurantTitle.toUpperCase() + ' POS', 12, 10);

        // Subtitle / Report Title
        doc.setFontSize(8.5);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(167, 243, 208); // emerald-200
        doc.text(repName.toUpperCase(), 12, 18);

        // Right side metadata
        doc.setFontSize(7);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(255, 255, 255);
        doc.text(`Timeframe: ${timeframeLabel}`, 198, 9, { align: 'right' });
        doc.text(
          `Generated: ${new Date().toLocaleDateString('en-IN')} ${new Date().toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
          })}`,
          198,
          15,
          { align: 'right' }
        );
        doc.text(`User: ${currentUserTitle} (${currentRole})`, 198, 21, { align: 'right' });

        // Accent divider
        doc.setFillColor(16, 185, 129); // emerald-500
        doc.rect(0, 24, 210, 1.2, 'F');

        // Sub-bar with Restaurant Contact & GST
        doc.setFillColor(248, 250, 252); // slate-50
        doc.rect(0, 25.2, 210, 7.5, 'F');
        doc.setFontSize(6.8);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(71, 85, 105);
        const contactInfo = [
          settings.phone ? `Phone: ${settings.phone}` : '',
          settings.address ? `Address: ${settings.address}` : '',
        ]
          .filter(Boolean)
          .join('   |   ');
        doc.text(contactInfo || 'Official Restaurant Management Ledger', 12, 30.2);

        // Bottom Footer Bar
        doc.setFillColor(241, 245, 249); // slate-100
        doc.rect(0, 287, 210, 10, 'F');
        doc.setFontSize(6.8);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(100, 116, 139); // slate-500
        doc.text(
          `${restaurantTitle} POS  •  Confidential Ledger  •  Expenses are recorded as tracking marks & do not reduce sales`,
          12,
          293.5
        );
        doc.text(`Page ${i} of ${totalPages}`, 198, 293.5, { align: 'right' });
      }

      doc.save(fileName);

      addToast({
        title: 'PDF Report Exported',
        message: `${fileName} downloaded successfully with Vaa Nanba branding.`,
        type: 'success',
      });
    } catch (err: any) {
      console.error('PDF generation error:', err);
      addToast({
        title: 'PDF Export Error',
        message: 'Could not generate PDF: ' + (err?.message || 'Unknown error'),
        type: 'error',
      });
    }
  };

  // Download single Order / Table Bill receipt PDF with clean restaurant invoice layout
  const handleDownloadSingleOrderBill = (order: Order) => {
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a5',
      });

      const restaurantTitle = (settings.restaurantName || 'Vaa Nanba Restaurant').trim();
      const associatedBill = bills.find((b) => (b.orderIds || []).includes(order.id) || b.id === order.billId);
      const isPaid = associatedBill?.status === 'Paid';
      const items = order.items || [];
      const subtotal = items.reduce((sum: number, it: any) => sum + (Number(it.price) || 0) * (Number(it.quantity) || 1), 0);
      const discount = Number(associatedBill?.discountAmount) || 0;
      const effectiveGstPercent = Number(settings.gstPercent) || 5;
      const taxable = Math.max(0, subtotal - discount);
      const gstAmount = Math.round((taxable * effectiveGstPercent) / 100);
      const cgst = Math.round(gstAmount / 2);
      const sgst = gstAmount - cgst;
      const grandTotal = taxable + gstAmount;

      // Header Banner (Dark Emerald)
      doc.setFillColor(11, 59, 36); // #0B3B24 dark emerald
      doc.rect(0, 0, 148, 22, 'F');

      // Restaurant Brand
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.setTextColor(255, 255, 255);
      doc.text(restaurantTitle.toUpperCase(), 10, 9.5);

      // Subtitle
      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(167, 243, 208); // emerald-200
      doc.text('TAX INVOICE / GUEST BILL RECEIPT', 10, 16);

      // Status pill on right
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      if (isPaid) {
        doc.setTextColor(52, 211, 153); // emerald-400
        doc.text('STATUS: PAID', 138, 12, { align: 'right' });
      } else {
        doc.setTextColor(251, 191, 36); // amber-400
        doc.text(`STATUS: ${order.status.toUpperCase()}`, 138, 12, { align: 'right' });
      }

      // Accent divider line
      doc.setFillColor(16, 185, 129); // emerald-500
      doc.rect(0, 22, 148, 1, 'F');

      // Restaurant metadata (Phone, Address, GSTIN)
      doc.setFillColor(248, 250, 252); // slate-50
      doc.rect(0, 23, 148, 7, 'F');
      doc.setFontSize(6.8);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(71, 85, 105);
      const contactInfo = [
        settings.phone ? `Phone: ${settings.phone}` : '',
        settings.address ? `Address: ${settings.address}` : '',
      ].filter(Boolean).join('   |   ');
      doc.text(contactInfo || 'Official Restaurant Management Receipt', 10, 27.5);

      // Bill & Customer details box
      doc.setDrawColor(226, 232, 240); // slate-200
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(10, 33, 128, 25, 2, 2, 'FD');

      doc.setFontSize(7.8);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42); // slate-900
      doc.text(`Order #: ${order.orderNumber}`, 14, 38.5);
      doc.text(`Table: ${order.tableName}`, 74, 38.5);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(71, 85, 105); // slate-600
      doc.text(`Date & Time: ${formatDate(new Date(order.createdAt))} ${formatTimeFromIso(order.createdAt)}`, 14, 44);
      doc.text(`Server / Waiter: ${order.createdBy || 'Counter Staff'}`, 74, 44);

      doc.text(`Customer: ${order.customerName || 'Walk-in Customer'}`, 14, 49.5);
      doc.text(`Phone: ${order.customerPhone || associatedBill?.customerPhone || '-'}`, 74, 49.5);

      if (associatedBill?.paymentMode) {
        doc.text(`Payment Mode: ${associatedBill.paymentMode}`, 14, 55);
      }

      // Items Table
      const itemRows = items.map((it: any, idx: number) => [
        String(idx + 1),
        it.variant && it.variant !== 'Regular' ? `${it.name} (${it.variant})` : it.name,
        String(it.quantity),
        `Rs. ${Math.round(it.price)}`,
        `Rs. ${Math.round(it.price * it.quantity)}`,
      ]);

      autoTable(doc, {
        startY: 61,
        head: [['#', 'Item Description', 'Qty', 'Rate', 'Amount']],
        body: itemRows,
        theme: 'striped',
        margin: { left: 10, right: 10 },
        headStyles: {
          fillColor: [11, 59, 36],
          textColor: [255, 255, 255],
          fontStyle: 'bold',
          fontSize: 7.5,
          halign: 'left',
        },
        bodyStyles: {
          fontSize: 7.5,
          textColor: [30, 41, 59],
        },
        columnStyles: {
          0: { cellWidth: 8, halign: 'center' },
          1: { cellWidth: 'auto' },
          2: { cellWidth: 14, halign: 'center', fontStyle: 'bold' },
          3: { cellWidth: 20, halign: 'right' },
          4: { cellWidth: 22, halign: 'right', fontStyle: 'bold' },
        },
      });

      const finalY = (doc as any).lastAutoTable.finalY + 3;

      // Summary Box
      doc.setDrawColor(226, 232, 240);
      doc.setFillColor(248, 250, 252);
      doc.roundedRect(68, finalY, 70, discount > 0 ? 32 : 27, 2, 2, 'FD');

      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(71, 85, 105);
      doc.text('Subtotal:', 72, finalY + 4.5);
      doc.text(`Rs. ${subtotal}`, 134, finalY + 4.5, { align: 'right' });

      let currentOffset = 4.5;
      if (discount > 0) {
        currentOffset += 4.5;
        doc.setTextColor(225, 29, 72); // rose-600
        doc.text('Discount:', 72, finalY + currentOffset);
        doc.text(`- Rs. ${discount}`, 134, finalY + currentOffset, { align: 'right' });
      }

      currentOffset += 4.5;
      doc.setTextColor(71, 85, 105);
      doc.text(`Tax 1 (${effectiveGstPercent / 2}%):`, 72, finalY + currentOffset);
      doc.text(`Rs. ${cgst}`, 134, finalY + currentOffset, { align: 'right' });

      currentOffset += 4.5;
      doc.text(`Tax 2 (${effectiveGstPercent / 2}%):`, 72, finalY + currentOffset);
      doc.text(`Rs. ${sgst}`, 134, finalY + currentOffset, { align: 'right' });

      currentOffset += 5;
      doc.setDrawColor(203, 213, 225);
      doc.line(72, finalY + currentOffset - 1.5, 134, finalY + currentOffset - 1.5);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(11, 59, 36);
      doc.text('Grand Total:', 72, finalY + currentOffset + 1.5);
      doc.text(`Rs. ${grandTotal}`, 134, finalY + currentOffset + 1.5, { align: 'right' });

      // Special instructions note if any
      if (order.instructions) {
        doc.setFontSize(7);
        doc.setFont('helvetica', 'italic');
        doc.setTextColor(146, 64, 14); // amber-800
        doc.text(`Chef Instructions: ${order.instructions}`, 10, finalY + 5);
      }

      // Footer
      const pageHeight = doc.internal.pageSize.height;
      doc.setFillColor(241, 245, 249);
      doc.rect(0, pageHeight - 10, 148, 10, 'F');
      doc.setFontSize(7);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(11, 59, 36);
      doc.text('Thank you for dining with us! Please visit again.', 74, pageHeight - 4, { align: 'center' });

      const fileName = `Bill_Order_${order.orderNumber}_${(order.tableName || 'Table').replace(/\s+/g, '_')}.pdf`;
      doc.save(fileName);

      addToast({
        title: 'Bill Downloaded',
        message: `${fileName} downloaded successfully.`,
        type: 'success',
      });
    } catch (err: any) {
      console.error('Error generating order bill:', err);
      addToast({
        title: 'Bill Download Error',
        message: 'Could not generate bill PDF: ' + (err?.message || 'Unknown error'),
        type: 'error',
      });
    }
  };

  // Export to CSV spreadsheet engine
  const handleExportCSV = (
    overrideType?: string,
    customMeta?: {
      timeframe?: 'today' | 'yesterday' | '7days' | 'month' | 'lastMonth' | 'customRange' | 'specificDate' | 'monthly' | 'all';
      startDate?: string;
      endDate?: string;
      specificDate?: string;
      month?: string;
      monthEndDate?: string;
    }
  ) => {
    try {
      const todayStr = new Date().toISOString().slice(0, 10);
      const restaurantTitle = (settings.restaurantName || 'Vaa Nanba Restaurant').trim();

      const effTf = customMeta?.timeframe || reportsTimeframe;
      const effStart = customMeta?.startDate || customStartDate;
      const effEnd = customMeta?.endDate || customEndDate;
      const effSpecific = customMeta?.specificDate || specificDate;
      const effMonth = customMeta?.month || selectedMonth;
      const effMonthEnd = customMeta?.monthEndDate !== undefined ? customMeta.monthEndDate : monthEndDate;

      let exportDateSuffix = todayStr;
      if (effTf === 'specificDate') {
        exportDateSuffix = `Date_${effSpecific}`;
      } else if (effTf === 'customRange') {
        exportDateSuffix = `${effStart}_to_${effEnd}`;
      } else if (effTf === 'monthly') {
        exportDateSuffix = effMonthEnd ? `Monthly_${effMonth}_up_to_${effMonthEnd}` : `Monthly_${effMonth}`;
      } else if (effTf === 'month') {
        exportDateSuffix = `This_Month_${todayStr.slice(0, 7)}`;
      } else if (effTf === 'lastMonth') {
        const lmDate = new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1);
        exportDateSuffix = `Last_Month_${lmDate.toISOString().slice(0, 7)}`;
      }

      const predicate = getFilterPredicate(effTf, effStart, effEnd, effSpecific, effMonth, effMonthEnd);
      const csvPayments = payments.filter((p) => predicate(p.timestamp));
      const csvPaidBills = bills.filter((b) => b.status === 'Paid' && predicate(b.paidAt));
      const csvExpenses = expenses.filter((e) => predicate(e.date));
      const csvCancellations = (cancellations || []).filter((c) => predicate(c.cancelledAt));

      let rType = overrideType || (activeTab === 'reports' ? reportsSubTab : 'summary');

      let csvRows: string[][] = [];
      let filename = `Vaa_Nanba_Financial_Ledger_${exportDateSuffix}.csv`;

      // Helper to sanitize CSV field
      const esc = (val: any) => {
        if (val === undefined || val === null) return '""';
        const str = String(val).replace(/"/g, '""');
        return `"${str}"`;
      };

      if (rType === 'summary' || rType === 'all') {
        csvRows.push([
          'Restaurant Name',
          'Export Date',
          'Timeframe Filter',
          'Total Gross Sales',
          'Total Discounts',
          'Total Expenses Logged (Mark)',
          'Paid Bills Count',
        ]);
        csvRows.push([
          restaurantTitle,
          todayStr,
          effTf,
          String(csvPayments.reduce((s, p) => s + p.amount, 0)),
          String(csvPayments.reduce((s, p) => s + (Number(p.discountAmount) || 0), 0)),
          String(csvExpenses.reduce((s, e) => s + e.amount, 0)),
          String(csvPaidBills.length),
        ]);
        csvRows.push([]); // blank line

        csvRows.push([
          'Record Type',
          'Date & Time',
          'Bill / Ref #',
          'Table',
          'Customer Name',
          'Items Summary',
          'Payment Mode',
          'Subtotal (INR)',
          'Discount (INR)',
          'Tax (INR)',
          'Final Paid (INR)',
          'Authorized By',
          'Notes / Category',
        ]);

        // Add Paid Bills
        csvPaidBills.forEach((b) => {
          const bOrders = orders.filter((o) => (b.orderIds || []).includes(o.id) || o.billId === b.id);
          const itemsStr = bOrders.flatMap((o) => (o.items || []).map((i) => `${i.quantity}x ${i.name}`)).join('; ');
          csvRows.push([
            'Sales Bill',
            b.paidAt || '',
            `#${b.id.slice(-6).toUpperCase()}`,
            b.tableName || 'Counter',
            b.customerName || 'Guest',
            itemsStr || 'Dine-in Order',
            b.paymentMode || 'Cash',
            String(b.subtotal || 0),
            String(b.discountAmount || 0),
            String(b.taxAmount || 0),
            String(b.total || 0),
            b.discountAuthorizedBy || '-',
            b.discountReason || 'Settled Order',
          ]);
        });

        // Add Expenses (marking only)
        csvExpenses.forEach((e) => {
          csvRows.push([
            'Expense (Mark Only)',
            e.date || '',
            `#${e.id.slice(-6).toUpperCase()}`,
            '-',
            '-',
            e.title || 'Expense Item',
            e.paymentMode || 'Cash',
            '0',
            '0',
            '0',
            '0',
            e.recordedBy || 'Admin',
            `Category: ${e.category} | Amount: Rs. ${e.amount}`,
          ]);
        });
      } else if (rType === 'orders') {
        filename = `Vaa_Nanba_Orders_Ledger_${exportDateSuffix}.csv`;
        csvRows.push(['Order #', 'Date & Time', 'Table', 'Customer', 'Items Ordered', 'Total Amount', 'Status', 'Bill ID']);
        const csvOrders = orders.filter((o) => predicate(o.createdAt));
        csvOrders.forEach((o) => {
          const itemsStr = (o.items || []).map((i) => `${i.quantity}x ${i.name} (Rs.${i.price})`).join('; ');
          const totalVal = (o.items || []).reduce((s, i) => s + i.price * i.quantity, 0);
          csvRows.push([
            `#${o.orderNumber}`,
            o.createdAt || '',
            o.tableName || 'Table',
            o.customerName || 'Guest',
            itemsStr,
            String(totalVal),
            o.status,
            o.billId ? `#${o.billId.slice(-6).toUpperCase()}` : '-',
          ]);
        });
      } else if (rType === 'discounts') {
        filename = `Vaa_Nanba_Discounts_Ledger_${exportDateSuffix}.csv`;
        csvRows.push(['Bill #', 'Date & Time', 'Table', 'Customer', 'Original Amount', 'Discount Given', 'Final Paid', 'Authorized By', 'Reason']);
        const discPayments = csvPayments.filter((p) => (Number(p.discountAmount) || 0) > 0);
        discPayments.forEach((p) => {
          const matchingBill = bills.find((b) => b.id === p.billId || b.id === p.id);
          csvRows.push([
            `#${(p.billId || p.id).slice(-6).toUpperCase()}`,
            p.timestamp || '',
            matchingBill?.tableName || 'Counter',
            p.customerName || matchingBill?.customerName || 'Guest',
            String((p.amount || 0) + (p.discountAmount || 0)),
            String(p.discountAmount || 0),
            String(p.amount || 0),
            p.discountAuthorizedBy || 'Admin',
            p.discountReason || 'Authorized Discount',
          ]);
        });
      } else if (rType === 'cancellations') {
        filename = `Vaa_Nanba_Cancellations_Ledger_${exportDateSuffix}.csv`;
        csvRows.push(['Void ID', 'Date & Time', 'Order #', 'Type', 'Items Voided', 'Voided Amount', 'Cancelled By', 'Reason']);
        csvCancellations.forEach((c) => {
          const itemDesc = c.type === 'full_order' ? `Full Order #${c.orderNumber}` : (c.items || []).map((it) => `${it.quantity}x ${it.name}`).join('; ');
          csvRows.push([
            `#${c.id.slice(-6).toUpperCase()}`,
            c.cancelledAt || '',
            `#${c.orderNumber}`,
            c.type || 'item',
            itemDesc,
            String(c.totalAmount || 0),
            c.cancelledBy || 'Cashier',
            c.reason || 'Voided Item',
          ]);
        });
      } else if (rType === 'expenses') {
        filename = `Vaa_Nanba_Expenses_Ledger_${exportDateSuffix}.csv`;
        csvRows.push(['Expense ID', 'Date', 'Title', 'Category', 'Amount (INR)', 'Payment Mode', 'Logged By', 'Sales Treatment']);
        csvExpenses.forEach((e) => {
          csvRows.push([
            `#${e.id.slice(-6).toUpperCase()}`,
            e.date || '',
            e.title || '',
            e.category || '',
            String(e.amount || 0),
            e.paymentMode || 'Cash',
            e.recordedBy || 'Admin',
            'Mark Only (Sales Untouched)',
          ]);
        });
      }

      const csvContent = '\uFEFF' + csvRows.map((r) => r.map(esc).join(',')).join('\r\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      addToast({
        title: 'CSV Data Exported',
        message: `${filename} downloaded successfully.`,
        type: 'success',
      });
    } catch (err: any) {
      console.error('CSV generation error:', err);
      addToast({
        title: 'CSV Export Error',
        message: 'Could not generate CSV: ' + (err?.message || 'Unknown error'),
        type: 'error',
      });
    }
  };

  // Timeframe filtering helper for live reports dashboard
  const filterByTimeframe = getFilterPredicate();

  const filteredPayments = payments.filter((p) => filterByTimeframe(p.timestamp));
  const filteredPaidBills = bills.filter((b) => b.status === 'Paid' && filterByTimeframe(b.paidAt));
  const filteredExpenses = expenses.filter((e) => filterByTimeframe(e.date));
  const filteredRestocks = restockRecords.filter((r) => filterByTimeframe(r.timestamp));
  const filteredCancellations = (cancellations || []).filter((c) => filterByTimeframe(c.cancelledAt));
  const filteredDiscountedPayments = filteredPayments.filter((p) => (Number(p.discountAmount) || 0) > 0);

  // Financial KPIs
  const grossRevenue = filteredPayments.reduce((sum, p) => sum + p.amount, 0);
  const totalDiscountsGiven = filteredDiscountedPayments.reduce((s, p) => s + (Number(p.discountAmount) || 0), 0);
  const totalVoidedAmount = filteredCancellations.reduce((s, c) => s + (Number(c.totalAmount) || 0), 0);
  const cashTotal = filteredPayments.filter((p) => p.paymentMode === 'Cash').reduce((s, p) => s + p.amount, 0);
  const cashCount = filteredPayments.filter((p) => p.paymentMode === 'Cash').length;
  const upiTotal = filteredPayments.filter((p) => p.paymentMode === 'UPI').reduce((s, p) => s + p.amount, 0);
  const upiCount = filteredPayments.filter((p) => p.paymentMode === 'UPI').length;
  const splitTotal = filteredPayments.filter((p) => p.paymentMode === 'Cash & UPI' || p.paymentMode === 'Split').reduce((s, p) => s + p.amount, 0);
  const splitCount = filteredPayments.filter((p) => p.paymentMode === 'Cash & UPI' || p.paymentMode === 'Split').length;
  const cardTotal = filteredPayments.filter((p) => p.paymentMode === 'Card').reduce((s, p) => s + p.amount, 0);
  const cardCount = filteredPayments.filter((p) => p.paymentMode === 'Card').length;

  const totalStockExpenses = filteredExpenses
    .filter((e) => e.category === 'Stock / Ingredients')
    .reduce((s, e) => s + e.amount, 0) +
    filteredRestocks.reduce((s, r) => s + r.totalCost, 0);

  const totalOperatingExpenses = filteredExpenses
    .filter((e) => e.category !== 'Stock / Ingredients')
    .reduce((s, e) => s + e.amount, 0);

  const totalAllExpenses = totalStockExpenses + totalOperatingExpenses;
  const netProfit = grossRevenue - totalAllExpenses;
  const profitMargin = grossRevenue > 0 ? ((netProfit / grossRevenue) * 100) : 0;
  const ordersCount = filteredPaidBills.length || filteredPayments.length;
  const avgOrderValue = ordersCount > 0 ? Math.round(grossRevenue / ordersCount) : 0;

  // Total In-Hand Live Inventory Value (current in-stock assets)
  const totalInventoryValue = stock.reduce((sum, item) => sum + (item.quantity * (item.unitPrice || 0)), 0);
  const totalRestockExpense = restockRecords.reduce((s, r) => s + r.totalCost, 0);

  const handleOpenCreateTable = () => {
    setEditingTable(null);
    const nextNum = tables.length > 0 ? Math.max(...tables.map((t) => t.number || 0)) + 1 : 1;
    setTableNumberInput(nextNum);
    setTableNameInput(`Table ${nextNum}`);
    setTableShapeInput('rectangle');
    setTableCapacityInput(4);
    setTableSectionInput('Main Hall');
    setShowTableModal(true);
  };

  const handleOpenEditTable = (t: Table) => {
    setEditingTable(t);
    setTableNumberInput(t.number);
    setTableNameInput(t.name);
    setTableShapeInput(t.shape || 'square');
    setTableCapacityInput(t.maxCapacity || t.capacity);
    setTableSectionInput(t.section || 'Main Hall');
    setShowTableModal(true);
  };

  const handleSaveTable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tableNameInput.trim()) return;

    if (editingTable) {
      updateTable(editingTable.id, {
        number: Number(tableNumberInput),
        name: tableNameInput.trim(),
        shape: tableShapeInput,
        capacity: Number(tableCapacityInput),
        maxCapacity: Number(tableCapacityInput),
        section: tableSectionInput.trim() || 'Main Hall',
      });
    } else {
      addTable({
        number: Number(tableNumberInput),
        name: tableNameInput.trim(),
        shape: tableShapeInput,
        capacity: Number(tableCapacityInput),
        maxCapacity: Number(tableCapacityInput),
        section: tableSectionInput.trim() || 'Main Hall',
      });
    }
    setShowTableModal(false);
  };

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'menu', label: 'Menu Management', icon: <UtensilsCrossed className="w-4 h-4" /> },
    { id: 'orders', label: 'Orders', icon: <ClipboardList className="w-4 h-4" /> },
    { id: 'food-reports', label: 'Food Reports', icon: <ChefHat className="w-4 h-4" /> },
    { id: 'tables', label: 'Tables', icon: <Grid className="w-4 h-4" /> },
    { id: 'stock', label: 'Stock Management', icon: <Boxes className="w-4 h-4" /> },
    { id: 'staff', label: 'Staff Management', icon: <Users2 className="w-4 h-4" /> },
    { id: 'reports', label: 'Financial Reports', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'settings', label: 'Settings', icon: <SettingsIcon className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#F3FAF6] flex text-slate-800 font-sans selection:bg-emerald-100">
      {/* ================= LEFT SIDEBAR (as designed) ================= */}
      {/* Desktop Sidebar */}
      <aside className="w-72 bg-white border-r border-slate-200/90 hidden lg:flex flex-col justify-between p-6 shrink-0 sticky top-0 h-screen min-h-screen overflow-y-auto select-none">
        <div className="space-y-6 flex-1 flex flex-col">
          {/* Logo & Brand */}
          <div className="flex items-center gap-3 px-2 py-3">
            <BrandLogo
              logoUrl={settings.logoUrl}
              alt={settings.restaurantName || 'Logo'}
              className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shadow-2xs overflow-hidden shrink-0"
              fallbackIcon={<Sprout className="w-7 h-7 text-emerald-600" />}
            />
            <div className="min-w-0">
              <h1 className="text-base font-black text-slate-900 leading-tight truncate">
                {settings.restaurantName}
              </h1>
              <p className="text-xs font-medium text-emerald-600 truncate">{settings.tagline}</p>
            </div>
          </div>

          {/* Navigation Links (Enhanced height and touch target) */}
          <nav className="space-y-3 flex-1">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-4 py-3.5 rounded-2xl text-[14px] font-bold transition-all cursor-pointer select-none outline-none focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 active:outline-none active:ring-0 ring-0 border ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-800 shadow-2xs font-black border-emerald-200/90'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border-transparent'
                  }`}
                  style={{
                    WebkitTapHighlightColor: 'transparent',
                    outline: 'none',
                    boxShadow: 'none',
                  }}
                >
                  <div className="flex items-center gap-3.5">
                    <span className={isActive ? 'text-emerald-600' : 'text-slate-400'}>
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </div>
                  {item.id !== 'dashboard' && item.id !== 'settings' && (
                    <ChevronRight className={`w-4 h-4 ${isActive ? 'text-emerald-500' : 'text-slate-300'}`} />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer (Sole dedicated Sign Out in bottom left) */}
        <div className="pt-4 border-t border-slate-100 space-y-2">
          <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80 flex items-center justify-between">
            <div className="min-w-0 pr-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Logged In As</span>
              <span className="text-xs font-bold text-slate-900 truncate block">{currentUser?.name || 'Administrator'}</span>
            </div>
            <button
              onClick={logout}
              title="Sign Out"
              className="px-2.5 py-1.5 text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl transition-colors cursor-pointer outline-none focus:outline-none focus:ring-0 flex items-center gap-1.5 shrink-0"
              style={{ WebkitTapHighlightColor: 'transparent', outline: 'none', boxShadow: 'none' }}
            >
              <LogOut className="w-4 h-4 text-rose-600" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden bg-slate-900/50 backdrop-blur-xs select-none">
          <div className="w-64 bg-white p-5 flex flex-col justify-between h-full animate-in slide-in-from-left duration-200">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <BrandLogo
                    logoUrl={settings.logoUrl}
                    alt={settings.restaurantName || 'Logo'}
                    className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 overflow-hidden shrink-0"
                    fallbackIcon={<Sprout className="w-5 h-5 text-emerald-600" />}
                  />
                  <span className="font-bold text-sm text-slate-900">{settings.restaurantName || 'Vaa Nanba'}</span>
                </div>
                <button
                  onClick={() => setMobileSidebarOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 outline-none focus:outline-none"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav className="space-y-1.5 mt-4">
                {navItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileSidebarOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer outline-none focus:outline-none focus:ring-0 select-none ${
                      activeTab === item.id
                        ? 'bg-emerald-50 text-emerald-800 font-black'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                    style={{ WebkitTapHighlightColor: 'transparent', outline: 'none' }}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                ))}
              </nav>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={logout}
              leftIcon={<LogOut className="w-4 h-4" />}
              className="outline-none focus:outline-none"
            >
              Sign Out
            </Button>
          </div>
        </div>
      )}

      {/* ================= RIGHT MAIN VIEW ================= */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header Bar */}
        <header className="bg-white border-b border-slate-200/80 px-6 py-4 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-2 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h2 className="text-lg font-bold text-slate-900 capitalize">
                {activeTab === 'dashboard'
                  ? 'Admin Dashboard'
                  : activeTab === 'menu'
                  ? 'Menu Management'
                  : activeTab === 'orders'
                  ? 'Order Central'
                  : activeTab === 'tables'
                  ? 'Table Map & Operations'
                  : activeTab === 'stock'
                  ? 'Inventory & Stock'
                  : activeTab === 'staff'
                  ? 'Staff Management'
                  : activeTab === 'reports'
                  ? 'Reports & Analytics'
                  : 'System Settings'}
              </h2>
              <p className="text-xs text-slate-500">
                Manage your restaurant, monitor operations and get insights
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Live Clock */}
            <div className="hidden sm:block text-right pr-2">
              <p className="text-xs text-slate-500 font-medium">{formatDate(currentTime)}</p>
              <p className="text-sm font-bold text-slate-900">{formatTime(currentTime)}</p>
            </div>

            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() =>
                  addToast({
                    title: 'Live Alerts',
                    message: `${lowStockCount} items low in stock. ${orders.filter((o) => o.status === 'Pending').length} pending tickets.`,
                    type: 'info',
                  })
                }
                className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 transition-colors relative cursor-pointer"
              >
                <Bell className="w-5 h-5" />
                {lowStockCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-rose-500 rounded-full ring-2 ring-white" />
                )}
              </button>
            </div>

            {/* Admin Profile Badge (Logout is solely in bottom-left sidebar) */}
            <div
              onClick={() => setActiveTab('settings')}
              title="Click to view Settings"
              className="flex items-center gap-2.5 bg-slate-50 hover:bg-slate-100 px-3.5 py-1.5 rounded-xl border border-slate-200 transition-colors cursor-pointer select-none"
            >
              <div className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold shadow-2xs">
                {currentUser?.name?.[0] || 'A'}
              </div>
              <div className="text-left hidden md:block">
                <p className="text-xs font-bold text-slate-900 leading-tight">
                  {currentUser?.name || 'Admin Manager'}
                </p>
                <p className="text-[10px] text-slate-400 font-medium capitalize">
                  {currentUser?.role || 'Administrator'}
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Content Body */}
        <main className="flex-1 p-6 overflow-y-auto [scrollbar-gutter:stable]">
          {/* ================= TAB 1: DASHBOARD OVERVIEW ================= */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* 4 KPI Cards (as designed) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
                  title="Today's Sales"
                  value={formatINR(todaySales)}
                  trend={{ text: "Today's gross revenue", isPositive: true }}
                  icon={<DollarSign className="w-6 h-6 text-emerald-600" />}
                  iconBgColor="bg-emerald-50 text-emerald-600"
                />

                <StatCard
                  title="Today's Orders"
                  value={todayOrdersCount}
                  trend={{ text: "Today's order count", isPositive: true }}
                  icon={<ClipboardList className="w-6 h-6 text-blue-600" />}
                  iconBgColor="bg-blue-50 text-blue-600"
                  onClick={() => setActiveTab('orders')}
                />

                <StatCard
                  title="Active Tables"
                  value={`${occupiedTablesCount} / ${tables.length}`}
                  subtitle={`${Math.max(0, tables.length - occupiedTablesCount)} available of ${tables.length} total`}
                  icon={<Users2 className="w-6 h-6 text-amber-600" />}
                  iconBgColor="bg-amber-50 text-amber-600"
                  onClick={() => setActiveTab('tables')}
                />

                <StatCard
                  title="Total Stock Items"
                  value={stock.length}
                  trend={{
                    text: `⚠ Low stock: ${lowStockCount}`,
                    isWarning: true,
                  }}
                  icon={<Package className="w-6 h-6 text-purple-600" />}
                  iconBgColor="bg-purple-50 text-purple-600"
                  onClick={() => setActiveTab('stock')}
                />
              </div>

              {/* Middle Section: Sales Overview Chart + Order Distribution + Quick Access */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Sales Overview Area Chart (6 Cols) */}
                <div className="lg:col-span-6 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between">
                  <div className="flex items-center justify-between pb-4">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Sales Overview</h3>
                      <p className="text-xs text-slate-400">Daily sales for the last 7 days</p>
                    </div>

                    <select
                      value={salesTimeframe}
                      onChange={(e) => setSalesTimeframe(e.target.value as '7days' | '30days')}
                      className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-slate-700 font-medium focus:outline-none"
                    >
                      <option value="7days">Last 7 Days</option>
                      <option value="30days">Last 30 Days</option>
                    </select>
                  </div>

                  <div className="h-60 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={salesChartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <defs>
                          <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#16A34A" stopOpacity={0.25} />
                            <stop offset="95%" stopColor="#16A34A" stopOpacity={0.0} />
                          </linearGradient>
                        </defs>
                        <XAxis dataKey="day" stroke="#94A3B8" fontSize={11} tickLine={false} />
                        <YAxis
                          stroke="#94A3B8"
                          fontSize={11}
                          tickLine={false}
                          tickFormatter={(val) => `${val / 1000}k`}
                        />
                        <Tooltip
                          formatter={(val) => [formatINR(Number(val)), 'Sales']}
                          contentStyle={{
                            backgroundColor: '#FFFFFF',
                            borderRadius: '12px',
                            border: '1px solid #E2E8F0',
                            fontSize: '12px',
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="sales"
                          stroke="#16A34A"
                          strokeWidth={2.5}
                          fillOpacity={1}
                          fill="url(#salesGrad)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Order Distribution Donut Chart (3 Cols) */}
                <div className="lg:col-span-3 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Order Distribution</h3>
                    <p className="text-xs text-slate-400">By category</p>
                  </div>

                  <div className="relative h-44 my-2 flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categoryDonutData}
                          innerRadius={50}
                          outerRadius={70}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {categoryDonutData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-xl font-black text-slate-900">{orders.length}</span>
                      <span className="text-[10px] text-slate-400 font-semibold">Total Orders</span>
                    </div>
                  </div>

                  {/* Legend */}
                  <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs">
                    {categoryDonutData.map((cat) => (
                      <div key={cat.name} className="flex items-center justify-between text-[11px]">
                        <span className="flex items-center gap-1.5 text-slate-600">
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: cat.color }}
                          />
                          {cat.name}
                        </span>
                        <span className="font-semibold text-slate-900">{cat.value}%</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Quick Access Buttons (3 Cols) */}
                <div className="lg:col-span-3 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Quick Access</h3>
                    <p className="text-xs text-slate-400">Shortcuts to operations</p>
                  </div>

                  <div className="space-y-2.5 my-auto">
                    <button
                      onClick={() => setActiveTab('orders')}
                      className="w-full bg-emerald-50/70 hover:bg-emerald-100 text-emerald-900 p-3 rounded-xl border border-emerald-200/80 flex items-center justify-between text-xs font-bold transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <ClipboardList className="w-4 h-4 text-emerald-600" />
                        <span>View All Orders</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-emerald-600" />
                    </button>

                    <button
                      onClick={() => setActiveTab('menu')}
                      className="w-full bg-slate-50 hover:bg-slate-100 text-slate-800 p-3 rounded-xl border border-slate-200/80 flex items-center justify-between text-xs font-bold transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <UtensilsCrossed className="w-4 h-4 text-slate-600" />
                        <span>Manage Menu</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </button>

                    <button
                      onClick={() => setActiveTab('stock')}
                      className="w-full bg-blue-50/70 hover:bg-blue-100 text-blue-900 p-3 rounded-xl border border-blue-200/80 flex items-center justify-between text-xs font-bold transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <Boxes className="w-4 h-4 text-blue-600" />
                        <span>Check Stock</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-blue-600" />
                    </button>

                    <button
                      onClick={() => setActiveTab('staff')}
                      className="w-full bg-purple-50/70 hover:bg-purple-100 text-purple-900 p-3 rounded-xl border border-purple-200/80 flex items-center justify-between text-xs font-bold transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <Users2 className="w-4 h-4 text-purple-600" />
                        <span>Staff Management</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-purple-600" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Bottom Section: 4 Equal Grid Blocks (as in screenshot) */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* 1. Recent Orders Table */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-start min-h-[350px]">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 className="text-sm font-bold text-slate-900">Recent Orders</h3>
                    {orders.length > 0 && (
                      <button
                        onClick={() => setActiveTab('orders')}
                        className="text-xs text-emerald-600 font-semibold hover:underline cursor-pointer"
                      >
                        View All
                      </button>
                    )}
                  </div>

                  {orders.length === 0 ? (
                    <div className="mt-4 pt-2 flex flex-col items-center justify-center text-center text-slate-400">
                      <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center mb-2.5 text-slate-400">
                        <ClipboardList className="w-5 h-5" />
                      </div>
                      <p className="text-xs font-bold text-slate-700">No Recent Orders</p>
                      <p className="text-[11px] text-slate-400 mt-1 max-w-[200px] leading-relaxed">
                        No orders placed yet. Orders taken by waiters or billed directly will appear here immediately.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 mt-2 text-xs">
                      {orders.slice(0, 5).map((ord) => {
                        const total = ord.items.reduce((s, i) => s + i.price * i.quantity, 0);
                        const statusStyles: Record<string, string> = {
                          Pending: 'bg-amber-100 text-amber-800',
                          Preparing: 'bg-amber-100 text-amber-800',
                          Ready: 'bg-emerald-100 text-emerald-800',
                          Delivered: 'bg-blue-100 text-blue-800',
                        };

                        return (
                          <div
                            key={ord.id}
                            onClick={() => setInspectOrder(ord)}
                            className="py-2.5 flex items-center justify-between hover:bg-slate-50 cursor-pointer rounded-lg px-1 transition-colors"
                          >
                            <div>
                              <p className="font-bold text-slate-900">#{ord.orderNumber}</p>
                              <p className="text-[11px] text-slate-400">
                                {ord.tableName} • {ord.items.length} items
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="font-bold text-slate-900">{formatINR(total)}</p>
                              <span
                                className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                                  statusStyles[ord.status] || 'bg-slate-100 text-slate-700'
                                }`}
                              >
                                {ord.status}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <Button
                    variant="primary"
                    size="sm"
                    className="w-full text-xs font-semibold mt-auto pt-2"
                    onClick={() => setActiveTab('orders')}
                    rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
                  >
                    View All Orders
                  </Button>
                </div>

                {/* 2. Top Selling Items */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-start min-h-[350px]">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 className="text-sm font-bold text-slate-900">Top Selling Items</h3>
                    <span className="text-[11px] text-slate-400">This month</span>
                  </div>

                  {topSellingDishes.length === 0 ? (
                    <div className="mt-4 pt-2 flex flex-col items-center justify-center text-center text-slate-400">
                      <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center mb-2.5 text-slate-400">
                        <UtensilsCrossed className="w-5 h-5" />
                      </div>
                      <p className="text-xs font-bold text-slate-700">No Top Selling Items</p>
                      <p className="text-[11px] text-slate-400 mt-1 max-w-[200px] leading-relaxed">
                        No sales recorded yet. Popular dishes will be automatically ranked as orders are completed and billed.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3 mt-2">
                      {topSellingDishes.map((dish) => (
                        <div key={dish.rank} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center text-[10px] font-bold">
                                {dish.rank}
                              </span>
                              <span className="font-bold text-slate-800 truncate max-w-[110px]">
                                {dish.name}
                              </span>
                            </div>
                            <span className="font-bold text-slate-900">{formatINR(dish.revenue)}</span>
                          </div>
                          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                            <div
                              className="bg-emerald-500 h-full rounded-full"
                              style={{ width: `${dish.pct}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <p className="text-[10px] text-slate-400 text-center mt-auto pt-2 border-t border-slate-100">
                    Rankings update automatically based on bill totals
                  </p>
                </div>

                {/* 3. Low Stock Alert Table */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-start min-h-[350px]">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 className="text-sm font-bold text-slate-900">Low Stock Alert</h3>
                    <button
                      onClick={() => setActiveTab('stock')}
                      className="text-xs text-emerald-600 font-semibold hover:underline cursor-pointer"
                    >
                      View All
                    </button>
                  </div>

                  {stock.length === 0 ? (
                    <div className="mt-4 pt-2 flex flex-col items-center justify-center text-center text-slate-400">
                      <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center mb-2.5 text-slate-400">
                        <Boxes className="w-5 h-5" />
                      </div>
                      <p className="text-xs font-bold text-slate-700">No Inventory Items</p>
                      <p className="text-[11px] text-slate-400 mt-1 max-w-[200px] leading-relaxed">
                        Add ingredients and stock items in Stock Management to monitor alert levels.
                      </p>
                    </div>
                  ) : lowStockCount === 0 ? (
                    <div className="mt-4 pt-2 flex flex-col items-center justify-center text-center text-slate-400">
                      <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center mb-2.5 text-emerald-600">
                        <CheckCircle2 className="w-5 h-5" />
                      </div>
                      <p className="text-xs font-bold text-slate-800">No Low Stock Alerts</p>
                      <p className="text-[11px] text-slate-400 mt-1 max-w-[200px] leading-relaxed">
                        All {stock.length} inventory items are healthy and well above minimum alert levels.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 mt-2 text-xs">
                      {stock
                        .filter((stk) => stk.quantity <= stk.alertLevel)
                        .slice(0, 5)
                        .map((stk) => {
                          const isLow = stk.quantity <= stk.alertLevel;
                          return (
                            <div key={stk.id} className="py-2.5 flex items-center justify-between">
                              <div className="flex items-center gap-2.5">
                                <img
                                  src={stk.image || 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=200&q=80'}
                                  alt={stk.name}
                                  className="w-8 h-8 rounded-lg object-cover border border-slate-100"
                                />
                                <div>
                                  <p className="font-bold text-slate-900">{stk.name}</p>
                                  <p className="text-[10px] text-slate-400">{stk.category}</p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="font-bold text-slate-900">
                                  {stk.quantity} {stk.unit}
                                </p>
                                <span
                                  className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                                    isLow
                                      ? 'bg-rose-100 text-rose-700'
                                      : 'bg-emerald-100 text-emerald-700'
                                  }`}
                                >
                                  {isLow ? 'Low Stock' : 'In Stock'}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  )}

                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full text-xs font-semibold mt-auto pt-2"
                    onClick={() => setActiveTab('stock')}
                  >
                    Restock Inventory
                  </Button>
                </div>

                {/* 4. Recent Activities Feed (as in screenshot) */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-start min-h-[350px]">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 className="text-sm font-bold text-slate-900">Recent Activities</h3>
                    <span className="text-[10px] text-slate-400">Live feed</span>
                  </div>

                  {activities.length === 0 ? (
                    <div className="mt-4 pt-2 flex flex-col items-center justify-center text-center text-slate-400">
                      <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center mb-2.5 text-slate-400">
                        <Clock className="w-5 h-5" />
                      </div>
                      <p className="text-xs font-bold text-slate-700">No Recent Activities</p>
                      <p className="text-[11px] text-slate-400 mt-1 max-w-[200px] leading-relaxed">
                        Real-time operational events will be logged and displayed here.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3.5 my-2">
                      {activities.slice(0, 6).map((act) => {
                        const nodeIcons = {
                          order: <ClipboardList className="w-3.5 h-3.5 text-emerald-600" />,
                          stock: <Boxes className="w-3.5 h-3.5 text-blue-600" />,
                          menu: <UtensilsCrossed className="w-3.5 h-3.5 text-amber-600" />,
                          staff: <Users2 className="w-3.5 h-3.5 text-purple-600" />,
                          payment: <DollarSign className="w-3.5 h-3.5 text-emerald-600" />,
                          table: <Grid className="w-3.5 h-3.5 text-slate-600" />,
                          whatsapp: <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />,
                        };

                        return (
                          <div key={act.id} className="flex items-start gap-2.5 text-xs">
                            <div className="w-6 h-6 rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0 mt-0.5">
                              {nodeIcons[act.iconType] || <Clock className="w-3.5 h-3.5 text-slate-500" />}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-1">
                                <p className="font-bold text-slate-900 truncate">{act.title}</p>
                                <span className="text-[10px] text-slate-400 font-mono shrink-0">
                                  {formatTimeFromIso(act.timestamp)}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500 leading-tight">{act.description}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <p className="text-[10px] text-slate-400 text-center mt-auto pt-2 border-t border-slate-100">
                    Synced in realtime via BroadcastChannel
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 2: MENU MANAGEMENT ================= */}
          {activeTab === 'menu' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs">
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                  <input
                    type="text"
                    value={menuSearch}
                    onChange={(e) => setMenuSearch(e.target.value)}
                    placeholder="Search dishes..."
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleOpenAddMenu}
                  leftIcon={<Plus className="w-4 h-4" />}
                >
                  Add New Dish
                </Button>
              </div>

              {/* Category Filter Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                {['All', ...configuredCategories].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setMenuCategoryFilter(cat)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                      menuCategoryFilter === cat
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                    }`}
                  >
                    {cat}
                    {cat === 'All'
                      ? ` (${menu.length})`
                      : ` (${menu.filter((m) => m.category === cat).length})`}
                  </button>
                ))}
              </div>

              {/* Menu Grid or Empty State */}
              {menu.length === 0 ? (
                <div className="bg-white rounded-3xl p-8 border border-slate-200/90 text-center space-y-4 shadow-xs">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 mx-auto">
                    <UtensilsCrossed className="w-7 h-7" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Menu is Empty</h3>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                      No dishes in the menu yet. Click below to add your restaurant dishes with prices, categories, and descriptions.
                    </p>
                  </div>
                  <div className="flex justify-center pt-2">
                    <Button variant="primary" size="sm" onClick={handleOpenAddMenu} leftIcon={<Plus className="w-4 h-4" />}>
                      Add New Dish
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {menu
                    .filter((m) => (menuCategoryFilter === 'All' ? true : m.category === menuCategoryFilter))
                    .filter((m) => m.name.toLowerCase().includes(menuSearch.toLowerCase()))
                    .map((item) => (
                      <div
                        key={item.id}
                        className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs flex flex-col justify-between"
                      >
                        <div className="flex items-start gap-3">
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-16 h-16 rounded-xl object-cover border border-slate-100 shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`w-2.5 h-2.5 rounded-xs border flex items-center justify-center p-0.5 ${
                                  item.isVeg ? 'border-emerald-600' : 'border-rose-600'
                                }`}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    item.isVeg ? 'bg-emerald-600' : 'bg-rose-600'
                                  }`}
                                />
                              </span>
                              <h4 className="font-bold text-slate-900 text-sm truncate">{item.name}</h4>
                            </div>
                            <p className="text-xs text-slate-400 mt-0.5">{item.category}</p>
                            <p className="text-sm font-bold text-slate-900 mt-1">
                              {formatINR(item.price)}
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={item.available}
                              onChange={(e) =>
                                updateMenuItem(item.id, { available: e.target.checked })
                              }
                              className="w-4 h-4 accent-emerald-600 rounded"
                            />
                            <span className="text-slate-600 font-medium">Available</span>
                          </label>

                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleOpenEditMenu(item)}
                              className="p-1.5 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                              title={`Edit ${item.name} details & price`}
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setItemToDelete(item)}
                              className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              title={`Delete ${item.name}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}

          {/* ================= TAB 3: ORDERS CENTRAL ================= */}
          {activeTab === 'orders' && (
            <div className="space-y-4">
              {/* Header with Timeframe selector, Status Filters & Export */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <ClipboardList className="w-4 h-4 text-emerald-600" />
                      <span>Order Central & Kitchen Performance</span>
                    </h3>
                    <p className="text-xs text-slate-500">
                      Track real-time cooking & delivery times, direct counter bills, and settled orders
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (window.confirm('Are you sure you want to clear all orders from the ledger?')) {
                          clearAllOrders();
                        }
                      }}
                      leftIcon={<Trash2 className="w-4 h-4 text-rose-600" />}
                      className="border-rose-200 text-rose-700 hover:bg-rose-50"
                    >
                      Clear All Orders
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleExportPDF('orders')}
                      leftIcon={<Download className="w-4 h-4 text-emerald-600" />}
                    >
                      Export Orders Report (PDF)
                    </Button>
                  </div>
                </div>

                {/* Date & Timeframe Filter Buttons */}
                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 bg-slate-50/70 p-2 rounded-xl">
                  <span className="text-xs font-bold text-slate-700 mr-1 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                    Timeframe:
                  </span>
                  {[
                    { id: 'today', label: 'Today' },
                    { id: 'yesterday', label: 'Yesterday' },
                    { id: '7days', label: 'Last 7 Days' },
                    { id: 'month', label: 'This Month' },
                    { id: 'monthly', label: 'Monthly' },
                    { id: 'specificDate', label: 'Specific Date' },
                    { id: 'customRange', label: 'Custom Range' },
                    { id: 'all', label: 'All Time' },
                  ].map((tf) => (
                    <button
                      key={tf.id}
                      onClick={() => setReportsTimeframe(tf.id as any)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        reportsTimeframe === tf.id
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                      }`}
                    >
                      {tf.label}
                    </button>
                  ))}
                </div>

                {/* Specific Date Picker Panel */}
                {reportsTimeframe === 'specificDate' && (
                  <div className="p-3 bg-emerald-50/50 border border-emerald-200/80 rounded-xl flex items-center gap-3 animate-in fade-in">
                    <span className="text-xs font-bold text-slate-700">Select Date:</span>
                    <input
                      type="date"
                      value={specificDate}
                      onChange={(e) => setSpecificDate(e.target.value)}
                      className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-900 focus:outline-emerald-600 shadow-2xs"
                    />
                  </div>
                )}

                {/* Custom Date Range Picker Panel */}
                {reportsTimeframe === 'customRange' && (
                  <div className="p-3 bg-emerald-50/50 border border-emerald-200/80 rounded-xl flex flex-wrap items-center gap-3 animate-in fade-in">
                    <span className="text-xs font-bold text-slate-700">From:</span>
                    <input
                      type="date"
                      value={customStartDate}
                      onChange={(e) => setCustomStartDate(e.target.value)}
                      className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-900 focus:outline-emerald-600 shadow-2xs"
                    />
                    <span className="text-xs font-bold text-slate-700">To:</span>
                    <input
                      type="date"
                      value={customEndDate}
                      onChange={(e) => setCustomEndDate(e.target.value)}
                      className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-900 focus:outline-emerald-600 shadow-2xs"
                    />
                  </div>
                )}

                {/* Status Filter Buttons & Search */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto">
                    {(['All', 'Paid', 'Direct Bills', 'Pending', 'Preparing', 'Ready', 'Delivered', 'Cancelled'] as const).map(
                      (status) => (
                        <button
                          key={status}
                          onClick={() => setOrdersStatusFilter(status as any)}
                          className={`px-3 py-1 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                            ordersStatusFilter === status
                              ? 'bg-slate-900 text-white border-slate-900 shadow-2xs'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {status}
                        </button>
                      )
                    )}
                  </div>

                  <div className="relative w-full sm:w-60">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="text"
                      value={ordersSearch}
                      onChange={(e) => setOrdersSearch(e.target.value)}
                      placeholder="Search order #, table, waiter..."
                      className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 placeholder-slate-400 focus:outline-emerald-600"
                    />
                  </div>
                </div>
              </div>

              {/* Orders Table */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                    <tr>
                      <th className="py-3.5 px-4">Order #</th>
                      <th className="py-3.5 px-4">Table / Source</th>
                      <th className="py-3.5 px-4">Server & Customer</th>
                      <th className="py-3.5 px-4">Items Summary</th>
                      <th className="py-3.5 px-4">Placed Time</th>
                      <th className="py-3.5 px-4">Cooking Time</th>
                      <th className="py-3.5 px-4">Delivery Time</th>
                      <th className="py-3.5 px-4 text-right">Total</th>
                      <th className="py-3.5 px-4 text-center">Status</th>
                      <th className="py-3.5 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {orders
                      .filter((o) => {
                        const dateFilter = getFilterPredicate();
                        if (!dateFilter(o.createdAt)) return false;

                        if (ordersStatusFilter === 'All') {
                          // All
                        } else if (ordersStatusFilter === 'Paid') {
                          const bill = bills.find((b) => (b.orderIds || []).includes(o.id) || b.id === o.billId);
                          if (!bill || bill.status !== 'Paid') return false;
                        } else if (ordersStatusFilter === 'Direct Bills') {
                          const isDirect = o.tableName?.toLowerCase().includes('counter') || o.tableName?.toLowerCase().includes('direct') || o.billId?.startsWith('dir-');
                          if (!isDirect) return false;
                        } else if (ordersStatusFilter === 'Cancelled') {
                          if (o.status !== 'Cancelled') return false;
                        } else {
                          if (o.status !== ordersStatusFilter) return false;
                        }

                        if (ordersSearch.trim()) {
                          const q = ordersSearch.toLowerCase();
                          const matchOrd = String(o.orderNumber).includes(q);
                          const matchTable = (o.tableName || '').toLowerCase().includes(q);
                          const matchWaiter = (o.createdBy || '').toLowerCase().includes(q);
                          const matchCust = (o.customerName || '').toLowerCase().includes(q);
                          const matchItems = (o.items || []).some((i) => i.name.toLowerCase().includes(q));
                          return matchOrd || matchTable || matchWaiter || matchCust || matchItems;
                        }
                        return true;
                      })
                      .map((ord) => {
                        const total = ord.items.reduce((s, i) => s + i.price * i.quantity, 0);
                        const isDirect = ord.tableName?.toLowerCase().includes('counter') || ord.tableName?.toLowerCase().includes('direct') || ord.billId?.startsWith('dir-');
                        const associatedBill = bills.find((b) => (b.orderIds || []).includes(ord.id) || b.id === ord.billId);
                        const isPaid = associatedBill?.status === 'Paid';

                        // Cooking duration calculation
                        let cookingTimeStr = 'In Queue';
                        if (ord.readyAt && ord.createdAt) {
                          const diff = Math.max(1, Math.round((new Date(ord.readyAt).getTime() - new Date(ord.createdAt).getTime()) / 60000));
                          cookingTimeStr = diff >= 60 ? `${Math.floor(diff/60)}h ${diff%60}m` : `${diff} mins`;
                        } else if (ord.status === 'Preparing' && ord.createdAt) {
                          const diff = Math.max(1, Math.round((Date.now() - new Date(ord.createdAt).getTime()) / 60000));
                          cookingTimeStr = `${diff}m (Cooking)`;
                        } else if (ord.status === 'Ready' || ord.status === 'Delivered') {
                          const est = Math.min(25, Math.max(8, (ord.items || []).length * 4));
                          cookingTimeStr = `${est} mins`;
                        }

                        // Delivery duration calculation
                        let deliveryTimeStr = '-';
                        if (ord.deliveredAt && ord.readyAt) {
                          const diff = Math.max(1, Math.round((new Date(ord.deliveredAt).getTime() - new Date(ord.readyAt).getTime()) / 60000));
                          deliveryTimeStr = `${diff} mins`;
                        } else if (ord.status === 'Delivered') {
                          deliveryTimeStr = '3 mins';
                        } else if (ord.status === 'Ready') {
                          deliveryTimeStr = 'Ready for Pickup';
                        }

                        const statusColors: Record<string, string> = {
                          Pending: 'bg-amber-100 text-amber-900 border-amber-300',
                          Preparing: 'bg-blue-100 text-blue-900 border-blue-300',
                          Ready: 'bg-emerald-100 text-emerald-900 border-emerald-300',
                          Delivered: 'bg-slate-100 text-slate-700 border-slate-300',
                          Cancelled: 'bg-rose-100 text-rose-800 border-rose-300',
                        };

                        return (
                          <tr key={ord.id} className="hover:bg-slate-50/50 transition-colors">
                            <td className="py-3.5 px-4 font-bold text-slate-900 font-mono">
                              #{ord.orderNumber}
                            </td>
                            <td className="py-3.5 px-4 font-semibold text-slate-800">
                              <span className="font-bold text-slate-900">{ord.tableName}</span>
                              {isDirect && (
                                <span className="block text-[10px] font-bold text-emerald-700">Direct Bill</span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-slate-700">
                              <div className="font-semibold text-slate-900">{ord.createdBy || 'Server'}</div>
                              {ord.customerName ? (
                                <div className="text-[10px] text-slate-500">{ord.customerName} {ord.customerPhone ? `(${ord.customerPhone})` : ''}</div>
                              ) : (
                                <div className="text-[10px] text-slate-400">Walk-in</div>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-slate-600 max-w-xs truncate">
                              {ord.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                            </td>
                            <td className="py-3.5 px-4 text-slate-500 font-mono">
                              {formatTimeFromIso(ord.createdAt)}
                            </td>
                            <td className="py-3.5 px-4 text-slate-700 font-semibold font-mono">
                              <span className={ord.status === 'Preparing' ? 'text-blue-700' : 'text-slate-700'}>
                                {cookingTimeStr}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-slate-700 font-semibold font-mono">
                              <span className={ord.status === 'Ready' ? 'text-emerald-700 font-bold' : 'text-slate-700'}>
                                {deliveryTimeStr}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-right font-black text-slate-900">
                              {formatINR(total)}
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <div className="inline-flex flex-col items-center gap-0.5">
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                    statusColors[ord.status] || 'bg-slate-100 text-slate-700 border-slate-200'
                                  }`}
                                >
                                  {ord.status}
                                </span>
                                {isPaid && (
                                  <span className="text-[9px] font-black text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                                    PAID
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-right flex items-center justify-end gap-2">
                              <button
                                onClick={() => {
                                  if (window.confirm(`Are you sure you want to delete Order #${ord.orderNumber}?`)) {
                                    deleteOrder(ord.id);
                                  }
                                }}
                                className="p-1.5 text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                title="Delete Order"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setInspectOrder(ord)}
                                className="text-emerald-600 hover:text-emerald-700 font-bold cursor-pointer px-2 py-1"
                              >
                                Details &gt;
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= TAB: FOOD REPORTS & KITCHEN PERFORMANCE ================= */}
          {activeTab === 'food-reports' && (
            <div className="space-y-6">
              {/* Header with timeframe and export */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs space-y-3">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <ChefHat className="w-4 h-4 text-emerald-600" />
                      <span>Food Reports & Kitchen Analytics</span>
                    </h3>
                    <p className="text-xs text-slate-500">Dish popularity, category breakdown, and kitchen pipeline</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleExportPDF('food')}
                      leftIcon={<Download className="w-4 h-4 text-emerald-600" />}
                    >
                      Export Food Report (PDF)
                    </Button>
                  </div>
                </div>

                {/* Date & Timeframe Filter Buttons */}
                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 bg-slate-50/70 p-2 rounded-xl">
                  <span className="text-xs font-bold text-slate-700 mr-1 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                    Filter Period:
                  </span>
                  {[
                    { id: 'today', label: 'Today' },
                    { id: 'yesterday', label: 'Yesterday' },
                    { id: '7days', label: 'Last 7 Days' },
                    { id: 'month', label: 'This Month' },
                    { id: 'monthly', label: 'Monthly' },
                    { id: 'specificDate', label: 'Specific Date' },
                    { id: 'customRange', label: 'Custom Range' },
                    { id: 'all', label: 'All Time' },
                  ].map((tf) => (
                    <button
                      key={tf.id}
                      onClick={() => setReportsTimeframe(tf.id as any)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        reportsTimeframe === tf.id
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                      }`}
                    >
                      {tf.label}
                    </button>
                  ))}
                </div>

                {/* Specific Date Picker Panel */}
                {reportsTimeframe === 'specificDate' && (
                  <div className="p-3 bg-emerald-50/50 border border-emerald-200/80 rounded-xl flex items-center gap-3 animate-in fade-in">
                    <span className="text-xs font-bold text-slate-700">Select Date:</span>
                    <input
                      type="date"
                      value={specificDate}
                      onChange={(e) => setSpecificDate(e.target.value)}
                      className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-900 focus:outline-emerald-600 shadow-2xs"
                    />
                  </div>
                )}

                {/* Custom Date Range Picker Panel */}
                {reportsTimeframe === 'customRange' && (
                  <div className="p-3 bg-emerald-50/50 border border-emerald-200/80 rounded-xl flex flex-wrap items-center gap-3 animate-in fade-in">
                    <span className="text-xs font-bold text-slate-700">From:</span>
                    <input
                      type="date"
                      value={customStartDate}
                      onChange={(e) => setCustomStartDate(e.target.value)}
                      className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-900 focus:outline-emerald-600 shadow-2xs"
                    />
                    <span className="text-xs font-bold text-slate-700">To:</span>
                    <input
                      type="date"
                      value={customEndDate}
                      onChange={(e) => setCustomEndDate(e.target.value)}
                      className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-900 focus:outline-emerald-600 shadow-2xs"
                    />
                  </div>
                )}
              </div>

              {/* 4 Summary Stat Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
                  title="Food Portions Sold"
                  value={totalFoodPortionsSold}
                  subtitle="Total dishes prepared"
                  trend={{ text: `${orders.length} total orders placed`, isPositive: true }}
                  icon={<UtensilsCrossed className="w-5 h-5 text-emerald-600" />}
                  iconBgColor="bg-emerald-50"
                />
                <StatCard
                  title="Food Revenue"
                  value={formatINR(totalFoodRevenue)}
                  subtitle="Total ordered food value"
                  trend={{
                    text: `Avg ticket ₹ ${orders.length > 0 ? Math.round(totalFoodRevenue / orders.length) : 0}`,
                    isPositive: true,
                  }}
                  icon={<Banknote className="w-5 h-5 text-blue-600" />}
                  iconBgColor="bg-blue-50"
                />
                <StatCard
                  title="Veg vs Non-Veg"
                  value={`${vegPortions} / ${nonVegPortions}`}
                  subtitle="Portions distribution"
                  trend={{
                    text: `${vegPortions > 0 ? Math.round((vegPortions / (totalFoodPortionsSold || 1)) * 100) : 0}% Vegetarian`,
                    isPositive: true,
                  }}
                  icon={<Sprout className="w-5 h-5 text-emerald-600" />}
                  iconBgColor="bg-emerald-50"
                />
                <StatCard
                  title="Live Kitchen Pipeline"
                  value={orders.filter((o) => o.status !== 'Delivered').length}
                  subtitle="Active kitchen tickets"
                  trend={{
                    text: `${orders.filter((o) => o.status === 'Ready').length} ready for delivery`,
                    isWarning: true,
                  }}
                  icon={<Clock className="w-5 h-5 text-amber-600" />}
                  iconBgColor="bg-amber-50"
                />
              </div>

              {/* Top-Selling Dishes & Category Chart */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Top-Selling Dishes Leaderboard (7 Cols) */}
                <div className="lg:col-span-7 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Top-Selling Dishes</h3>
                      <p className="text-xs text-slate-400">Ranked by volume ordered</p>
                    </div>
                    <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                      {sortedFoodItems.length} Dishes Ordered
                    </span>
                  </div>

                  {sortedFoodItems.length === 0 ? (
                    <div className="py-12 text-center text-xs text-slate-400">
                      No food orders recorded yet. Place orders from the Waiter portal to see dish rankings here.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 my-2">
                      {sortedFoodItems.slice(0, 7).map((item, idx) => {
                        const pct = Math.round((item.quantity / (sortedFoodItems[0]?.quantity || 1)) * 100);
                        return (
                          <div key={item.name} className="py-2.5 space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <div className="flex items-center gap-2.5">
                                <span className="w-6 h-6 rounded-lg bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center">
                                  #{idx + 1}
                                </span>
                                <span
                                  className={`w-2 h-2 rounded-full ${
                                    item.isVeg ? 'bg-emerald-500' : 'bg-rose-500'
                                  }`}
                                />
                                <span className="font-bold text-slate-900">{item.name}</span>
                                <span className="text-[10px] text-slate-400">({item.category})</span>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="font-bold text-slate-700">{item.quantity} orders</span>
                                <span className="font-bold text-emerald-700">{formatINR(item.revenue)}</span>
                              </div>
                            </div>
                            <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                              <div
                                className="bg-emerald-500 h-full rounded-full transition-all"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <p className="text-[10px] text-slate-400 text-center pt-2 border-t border-slate-100">
                    Realtime ranking based on live waiter and kitchen orders
                  </p>
                </div>

                {/* Category Breakdown (5 Cols) */}
                <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Revenue by Category</h3>
                    <p className="text-xs text-slate-400">Sales share across categories</p>
                  </div>

                  <div className="h-48 my-2 flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categoryDonutData}
                          innerRadius={55}
                          outerRadius={75}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {categoryDonutData.map((entry, index) => (
                            <Cell key={`food-pie-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs">
                    {categoryDonutData.map((cat) => (
                      <div key={cat.name} className="flex items-center justify-between text-[11px]">
                        <span className="flex items-center gap-1.5 text-slate-600">
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: cat.color }} />
                          {cat.name}
                        </span>
                        <span className="font-semibold text-slate-900">{cat.value}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Kitchen Preparation Pipeline Status */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs space-y-4">
                <h3 className="text-sm font-bold text-slate-900">Kitchen Pipeline & Order Status</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                    <span className="text-xl font-bold text-amber-700 block">
                      {orders.filter((o) => o.status === 'Pending').length}
                    </span>
                    <span className="text-xs font-semibold text-amber-900">Pending in Kitchen</span>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-100/70 border border-amber-300">
                    <span className="text-xl font-bold text-amber-800 block">
                      {orders.filter((o) => o.status === 'Preparing').length}
                    </span>
                    <span className="text-xs font-semibold text-amber-950">Currently Cooking</span>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                    <span className="text-xl font-bold text-emerald-700 block">
                      {orders.filter((o) => o.status === 'Ready').length}
                    </span>
                    <span className="text-xs font-semibold text-emerald-900">Ready to Serve</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-xl font-bold text-slate-700 block">
                      {orders.filter((o) => o.status === 'Delivered').length}
                    </span>
                    <span className="text-xs font-semibold text-slate-800">Delivered / Completed</span>
                  </div>
                </div>
              </div>

              {/* Full Itemized Table */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Complete Dish Performance Breakdown
                  </h4>
                  <span className="text-xs text-slate-400">{sortedFoodItems.length} items sold</span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                      <tr>
                        <th className="py-3 px-4">Dish</th>
                        <th className="py-3 px-4">Category</th>
                        <th className="py-3 px-4 text-center">Type</th>
                        <th className="py-3 px-4 text-center">Portions Sold</th>
                        <th className="py-3 px-4 text-right">Revenue</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {sortedFoodItems.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-slate-400">
                            No food sales data available yet. Place an order to see live analytics.
                          </td>
                        </tr>
                      ) : (
                        sortedFoodItems.map((item) => (
                          <tr key={item.name} className="hover:bg-slate-50/50">
                            <td className="py-3 px-4 font-bold text-slate-900">{item.name}</td>
                            <td className="py-3 px-4 text-slate-600">{item.category}</td>
                            <td className="py-3 px-4 text-center">
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  item.isVeg
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                                }`}
                              >
                                {item.isVeg ? 'Veg' : 'Non-Veg'}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-center font-bold text-slate-900">
                              {item.quantity}
                            </td>
                            <td className="py-3 px-4 text-right font-bold text-emerald-700">
                              {formatINR(item.revenue)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 4: TABLES MANAGEMENT ================= */}
          {activeTab === 'tables' && (
            <div className="space-y-4">
              {/* Header with Create Table Action */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Floor Plan & Table Management</h3>
                  <p className="text-xs text-slate-500">
                    {tables.length} tables configured across dining sections • Customize shapes & max seating limits
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleOpenCreateTable}
                    leftIcon={<Plus className="w-4 h-4" />}
                  >
                    Create New Table
                  </Button>
                </div>
              </div>

              {/* Section Filters & Status Legend */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white px-4 py-3 rounded-2xl border border-slate-200/90 shadow-2xs">
                {/* Section filter pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                  {['All', 'Main Hall', 'AC Section', 'Family Lounge', 'Banquet Hall', 'Balcony'].map((sec) => (
                    <button
                      key={sec}
                      onClick={() => setTableSectionFilter(sec)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                        tableSectionFilter === sec
                          ? 'bg-slate-900 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {sec}
                    </button>
                  ))}
                </div>

                {/* Status legend */}
                <div className="flex items-center gap-3 text-xs shrink-0">
                  <span className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" /> Active
                  </span>
                  <span className="flex items-center gap-1.5 text-slate-500 font-semibold">
                    <span className="w-2 h-2 rounded-full bg-slate-300" /> Empty
                  </span>
                  <span className="flex items-center gap-1.5 text-amber-700 font-semibold">
                    <span className="w-2 h-2 rounded-full bg-amber-500" /> Finished (Bill Pending)
                  </span>
                </div>
              </div>

              {/* Tables Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {tables
                  .filter((t) => tableSectionFilter === 'All' || t.section === tableSectionFilter)
                  .map((t) => {
                    const isActive = t.status === 'Active';
                    const isPending = t.status === 'Pending';
                    const shapeName =
                      t.shape === 'long'
                        ? 'Long Table'
                        : t.shape === 'round'
                        ? 'Round'
                        : t.shape === 'rectangle'
                        ? 'Rectangle'
                        : t.shape === 'booth'
                        ? 'Booth'
                        : 'Square';

                    return (
                      <div
                        key={t.id}
                        className={`p-4 rounded-3xl border transition-all shadow-xs flex flex-col justify-between min-h-[180px] relative ${
                          isActive
                            ? 'bg-emerald-50/70 border-emerald-300 ring-1 ring-emerald-200'
                            : isPending
                            ? 'bg-amber-50/80 border-amber-300 ring-1 ring-amber-200'
                            : 'bg-white border-slate-200/90 hover:border-slate-300'
                        }`}
                      >
                        <div>
                          {/* Header: Table Name + Shape Badge + Status */}
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="w-6 h-6 rounded-lg bg-slate-100 text-slate-800 font-bold text-xs flex items-center justify-center">
                                  #{t.number}
                                </span>
                                <h4 className="font-bold text-slate-900 text-sm">{t.name}</h4>
                              </div>
                              <span className="text-[11px] text-slate-400 font-medium block mt-0.5">
                                {t.section || 'Main Hall'}
                              </span>
                            </div>

                            <Badge
                              variant={isActive ? 'active' : isPending ? 'pending' : 'empty'}
                              size="sm"
                              dot
                            >
                              {isPending ? 'Finished' : t.status}
                            </Badge>
                          </div>

                          {/* Table Shape & Seating Visual Indicator */}
                          <div className="my-3 p-2.5 bg-slate-50/90 rounded-2xl border border-slate-200/80 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-bold text-slate-700 bg-white px-2 py-0.5 rounded-lg border border-slate-200 shadow-2xs">
                                {shapeName}
                              </span>
                            </div>
                            <span className="text-xs font-bold text-slate-800">
                              Max {t.maxCapacity || t.capacity} Seats
                            </span>
                          </div>

                          {isActive && (
                            <div className="mb-2">
                              <p className="text-xs text-emerald-800 font-semibold">
                                Currently Seated: {t.currentGuests || 2} of {t.maxCapacity || t.capacity || 4} Guests
                              </p>
                              {t.parties && t.parties.length > 0 ? (
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {t.parties.map((p) => (
                                    <span
                                      key={p.id}
                                      className="text-[10px] font-bold bg-white text-emerald-900 px-2 py-0.5 rounded-md border border-emerald-200"
                                    >
                                      P{p.partyNumber}: {p.customerName || p.partyName} ({p.guests}p)
                                    </span>
                                  ))}
                                </div>
                              ) : null}
                            </div>
                          )}
                          {isPending && (
                            <p className="text-xs text-amber-800 font-semibold mb-2">
                              Dining finished • Awaiting payment at cashier
                            </p>
                          )}
                        </div>

                        {/* Bottom Actions for Admin */}
                        <div className="pt-2.5 border-t border-slate-200/70 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => handleOpenEditTable(t)}
                              className="px-2 py-1 text-xs font-bold text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => setTableToDelete(t)}
                              className="px-2 py-1 text-xs font-bold text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              title={t.status !== 'Empty' ? `Delete ${t.name} (currently ${t.status})` : `Delete ${t.name}`}
                            >
                              Delete
                            </button>
                          </div>

                          {t.status !== 'Empty' ? (
                            <div className="flex items-center gap-2">
                              {(t.maxCapacity || t.capacity || 4) > (t.currentGuests || 0) && (
                                <button
                                  onClick={() => {
                                    const rem = (t.maxCapacity || t.capacity || 4) - (t.currentGuests || 0);
                                    seatGuests(t.id, Math.min(2, rem), undefined, undefined, true);
                                    addToast({
                                      title: `${t.name} • Table Shared`,
                                      message: `New customer group allocated with separate bill (${Math.min(2, rem)} guests).`,
                                      type: 'success',
                                    });
                                  }}
                                  className="text-xs text-emerald-600 hover:text-emerald-700 font-bold cursor-pointer"
                                  title="Allocate new customers with separate bill"
                                >
                                  + Share Table
                                </button>
                              )}
                              <button
                                onClick={() => {
                                  freeTable(t.id);
                                  addToast({
                                    title: `${t.name} Cleared`,
                                    message: 'Table status set to Empty.',
                                    type: 'info',
                                  });
                                }}
                                className="text-xs text-slate-500 hover:text-slate-800 font-semibold underline cursor-pointer"
                              >
                                Clear
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => {
                                seatGuests(t.id, t.capacity);
                                addToast({
                                  title: `${t.name} Seated`,
                                  message: `${t.capacity} guests seated.`,
                                  type: 'success',
                                });
                              }}
                              className="text-xs text-emerald-600 hover:text-emerald-700 font-bold cursor-pointer"
                            >
                              Seat
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* ================= TAB 5: STOCK MANAGEMENT ================= */}
          {activeTab === 'stock' && (
            <div className="space-y-5">
              {/* Header & KPI Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500">Inventory Value</span>
                    <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                      <IndianRupee className="w-4 h-4" />
                    </div>
                  </div>
                  <h4 className="text-xl font-black text-slate-900 mt-2">
                    {formatINR(totalInventoryValue)}
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">Asset value in pantry</p>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500">Total Items</span>
                    <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                      <Boxes className="w-4 h-4" />
                    </div>
                  </div>
                  <h4 className="text-xl font-black text-slate-900 mt-2">
                    {stock.length} <span className="text-xs font-semibold text-slate-400">SKUs</span>
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">Ingredients & kitchen supplies</p>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500">Low Stock Alert</span>
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${lowStockCount > 0 ? 'bg-rose-50 text-rose-600' : 'bg-slate-50 text-slate-400'}`}>
                      <AlertTriangle className="w-4 h-4" />
                    </div>
                  </div>
                  <h4 className={`text-xl font-black mt-2 ${lowStockCount > 0 ? 'text-rose-600' : 'text-slate-900'}`}>
                    {lowStockCount} <span className="text-xs font-semibold text-slate-400">Items</span>
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">{lowStockCount > 0 ? 'Needs immediate restock' : 'All stocks healthy'}</p>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500">Total Restocked</span>
                    <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                      <TrendingUp className="w-4 h-4" />
                    </div>
                  </div>
                  <h4 className="text-xl font-black text-purple-700 mt-2">
                    {formatINR(totalRestockExpense)}
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">{restockRecords.length} restock batches logged</p>
                </div>
              </div>

              {/* Stock Sub-Tab Switcher: Inventory vs Consumption */}
              <div className="flex items-center gap-2 p-1.5 bg-slate-100/90 rounded-2xl border border-slate-200/80 w-fit">
                <button
                  onClick={() => setStockSubTab('inventory')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                    stockSubTab === 'inventory'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Boxes className="w-4 h-4 text-emerald-600" />
                  <span>Current Inventory &amp; Levels</span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-mono">
                    {stock.length}
                  </span>
                </button>

                <button
                  onClick={() => setStockSubTab('consumption')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                    stockSubTab === 'consumption'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <UtensilsCrossed className="w-4 h-4 text-amber-600" />
                  <span>Stock Consumption &amp; Kitchen Usage Logs</span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-mono font-black">
                    {consumptions.length}
                  </span>
                </button>
              </div>

              {/* VIEW A: INVENTORY & STOCK LEVELS */}
              {stockSubTab === 'inventory' && (
                <div className="space-y-4">
                  {/* Action Toolbar & Filters */}
                  <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                      <div className="relative flex-1 sm:w-64">
                        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          placeholder="Search ingredients..."
                          value={stockSearchQuery}
                          onChange={(e) => setStockSearchQuery(e.target.value)}
                          className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-emerald-600"
                        />
                      </div>

                      <select
                        value={stockCategoryFilter}
                        onChange={(e) => setStockCategoryFilter(e.target.value)}
                        className="p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer"
                      >
                        <option value="All">All Categories ({stock.length})</option>
                        <option value="Vegetables">Vegetables</option>
                        <option value="Dairy">Dairy</option>
                        <option value="Meat">Meat</option>
                        <option value="Grains">Grains</option>
                        <option value="Spices">Spices</option>
                        <option value="Others">Others</option>
                      </select>
                    </div>

                    <div className="flex items-center gap-2 w-full md:w-auto justify-end">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenConsumeModal()}
                        leftIcon={<UtensilsCrossed className="w-3.5 h-3.5 text-amber-600" />}
                      >
                        Log Usage
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleExportPDF('stock')}
                        leftIcon={<Download className="w-4 h-4 text-emerald-600" />}
                      >
                        Export Stock (PDF)
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => setShowAddStockModal(true)}
                        leftIcon={<Plus className="w-4 h-4" />}
                      >
                        Add Ingredient
                      </Button>
                    </div>
                  </div>

                  {/* Stock Items Table */}
                  {stock.length === 0 ? (
                    <div className="bg-white rounded-3xl p-10 border border-slate-200/90 text-center space-y-4 shadow-xs">
                      <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 mx-auto">
                        <Boxes className="w-8 h-8" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-slate-900">No Stock Items in Kitchen</h3>
                        <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                          Add ingredients with unit prices and threshold levels to monitor low-stock levels and track consumption.
                        </p>
                      </div>
                      <div className="flex justify-center pt-2">
                        <Button variant="primary" size="sm" onClick={() => setShowAddStockModal(true)} leftIcon={<Plus className="w-4 h-4" />}>
                          Add Stock Item
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50/90 border-b border-slate-200 text-slate-500 font-bold">
                            <tr>
                              <th className="py-3.5 px-4">Ingredient Name</th>
                              <th className="py-3.5 px-4">Category</th>
                              <th className="py-3.5 px-4 text-center">Available Stock</th>
                              <th className="py-3.5 px-4 text-center">Alert Level</th>
                              <th className="py-3.5 px-4 text-right">Unit Cost</th>
                              <th className="py-3.5 px-4 text-right">Total Value</th>
                              <th className="py-3.5 px-4 text-center">Status</th>
                              <th className="py-3.5 px-4 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 font-medium">
                            {stock
                              .filter((item) => {
                                if (stockCategoryFilter !== 'All' && item.category !== stockCategoryFilter) return false;
                                if (stockSearchQuery && !item.name.toLowerCase().includes(stockSearchQuery.toLowerCase())) return false;
                                return true;
                              })
                              .map((stk) => {
                                const isLow = stk.quantity <= stk.alertLevel;
                                const isOut = stk.quantity <= 0;
                                const unitPrice = stk.unitPrice || 0;
                                const totalVal = (stk.quantity * unitPrice);

                                return (
                                  <tr key={stk.id} className="hover:bg-slate-50/70 transition-colors">
                                    <td className="py-3 px-4">
                                      <div className="flex items-center gap-3">
                                        <img
                                          src={stk.image || 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=200&q=80'}
                                          alt={stk.name}
                                          className="w-10 h-10 rounded-xl object-cover border border-slate-200 shadow-2xs shrink-0"
                                        />
                                        <div>
                                          <p className="font-bold text-slate-900 text-xs">{stk.name}</p>
                                          <span className="text-[10px] text-slate-400 font-mono">
                                            Last updated: {stk.lastUpdated ? formatTimeFromIso(stk.lastUpdated) : 'Recently'}
                                          </span>
                                        </div>
                                      </div>
                                    </td>
                                    <td className="py-3 px-4">
                                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold text-[11px]">
                                        {stk.category}
                                      </span>
                                    </td>
                                    <td className="py-3 px-4 text-center">
                                      <span className="font-black text-slate-900 text-sm">
                                        {stk.quantity}
                                      </span>{' '}
                                      <span className="text-[11px] text-slate-500 font-bold">{stk.unit}</span>
                                    </td>
                                    <td className="py-3 px-4 text-center text-slate-500">
                                      {stk.alertLevel} {stk.unit}
                                    </td>
                                    <td className="py-3 px-4 text-right font-semibold text-slate-700">
                                      {unitPrice > 0 ? (
                                        <span>{formatINR(unitPrice)}<span className="text-[10px] text-slate-400 font-normal">/{stk.unit}</span></span>
                                      ) : (
                                        <span className="text-slate-400 italic text-[11px]">₹0</span>
                                      )}
                                    </td>
                                    <td className="py-3 px-4 text-right font-bold text-slate-900">
                                      {formatINR(totalVal)}
                                    </td>
                                    <td className="py-3 px-4 text-center">
                                      {isOut ? (
                                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                                          Out of Stock
                                        </span>
                                      ) : isLow ? (
                                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200 animate-pulse">
                                          Low Stock
                                        </span>
                                      ) : (
                                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                          In Stock
                                        </span>
                                      )}
                                    </td>
                                    <td className="py-3 px-4 text-right">
                                      <div className="flex items-center justify-end gap-1.5">
                                        <button
                                          onClick={() => handleOpenConsumeModal(stk)}
                                          className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-lg font-bold text-xs transition-colors flex items-center gap-1 cursor-pointer border border-amber-200/70"
                                          title={`Log kitchen usage for ${stk.name}`}
                                        >
                                          <UtensilsCrossed className="w-3 h-3 text-amber-600" />
                                          <span>Log Usage</span>
                                        </button>
                                        <button
                                          onClick={() => handleOpenRestockModal(stk)}
                                          className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 hover:text-emerald-800 rounded-lg font-bold text-xs transition-colors flex items-center gap-1 cursor-pointer border border-emerald-200/60"
                                          title={`Restock ${stk.name}`}
                                        >
                                          <Plus className="w-3 h-3" />
                                          <span>Restock</span>
                                        </button>
                                        <button
                                          onClick={() => handleOpenEditStock(stk)}
                                          className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                                          title={`Edit ${stk.name}`}
                                        >
                                          <Edit className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                          onClick={() => setStockToDelete(stk)}
                                          className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                          title={`Delete ${stk.name}`}
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* VIEW B: STOCK CONSUMPTION & KITCHEN USAGE LOGS */}
              {stockSubTab === 'consumption' && (
                <div className="space-y-4">
                  {/* Consumption Stats */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
                      <span className="text-xs font-semibold text-slate-500">Total Usage Logs</span>
                      <h4 className="text-xl font-black text-slate-900 mt-1">{consumptions.length}</h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">Recorded usages</p>
                    </div>
                    <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
                      <span className="text-xs font-semibold text-blue-600">Kitchen Cooking</span>
                      <h4 className="text-xl font-black text-blue-900 mt-1">
                        {consumptions.filter((c) => c.reason === 'Kitchen Cooking').length}
                      </h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">Dishes & recipes</p>
                    </div>
                    <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
                      <span className="text-xs font-semibold text-rose-600">Spoilage &amp; Wastage</span>
                      <h4 className="text-xl font-black text-rose-900 mt-1">
                        {consumptions.filter((c) => c.reason === 'Spoilage / Expired' || c.reason === 'Prep & Wastage').length}
                      </h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">Losses recorded</p>
                    </div>
                    <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
                      <span className="text-xs font-semibold text-emerald-600">Staff Meals &amp; Trials</span>
                      <h4 className="text-xl font-black text-emerald-900 mt-1">
                        {consumptions.filter((c) => c.reason === 'Staff Meal' || c.reason === 'Customer Tasting' || c.reason === 'Other').length}
                      </h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">Internal usage</p>
                    </div>
                  </div>

                  {/* Consumption Filters & Toolbar */}
                  <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                      <div className="relative flex-1 sm:w-64">
                        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          placeholder="Search consumption logs..."
                          value={consumptionSearchQuery}
                          onChange={(e) => setConsumptionSearchQuery(e.target.value)}
                          className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-emerald-600"
                        />
                      </div>

                      <select
                        value={consumptionReasonFilter}
                        onChange={(e) => setConsumptionReasonFilter(e.target.value)}
                        className="p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer"
                      >
                        <option value="All">All Reasons ({consumptions.length})</option>
                        <option value="Kitchen Cooking">Kitchen Cooking</option>
                        <option value="Prep & Wastage">Prep &amp; Wastage</option>
                        <option value="Staff Meal">Staff Meal</option>
                        <option value="Spoilage / Expired">Spoilage / Expired</option>
                        <option value="Customer Tasting">Customer Tasting</option>
                        <option value="Inventory Audit">Inventory Audit</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleOpenConsumeModal()}
                      leftIcon={<UtensilsCrossed className="w-4 h-4" />}
                    >
                      + Record Stock Usage
                    </Button>
                  </div>

                  {/* Consumption Logs Table */}
                  {consumptions.length === 0 ? (
                    <div className="bg-white rounded-3xl p-10 border border-slate-200/90 text-center space-y-4 shadow-xs">
                      <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 mx-auto">
                        <UtensilsCrossed className="w-8 h-8" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-slate-900">No Stock Usage Recorded Yet</h3>
                        <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                          Track daily ingredient consumption when chefs cook, prep losses, spoilage, or staff meals. Click below to log a stock consumption.
                        </p>
                      </div>
                      <div className="flex justify-center pt-2">
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => handleOpenConsumeModal()}
                          leftIcon={<Plus className="w-4 h-4" />}
                        >
                          Record First Kitchen Consumption
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50/90 border-b border-slate-200 text-slate-500 font-bold">
                            <tr>
                              <th className="py-3.5 px-4">Date &amp; Time</th>
                              <th className="py-3.5 px-4">Ingredient Name</th>
                              <th className="py-3.5 px-4 text-center">Quantity Used</th>
                              <th className="py-3.5 px-4">Usage Reason</th>
                              <th className="py-3.5 px-4">Recorded By</th>
                              <th className="py-3.5 px-4">Notes / Dishes Prepared</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 font-medium">
                            {consumptions
                              .filter((c) => {
                                if (consumptionReasonFilter !== 'All' && c.reason !== consumptionReasonFilter) return false;
                                if (
                                  consumptionSearchQuery &&
                                  !c.stockItemName.toLowerCase().includes(consumptionSearchQuery.toLowerCase()) &&
                                  !(c.notes && c.notes.toLowerCase().includes(consumptionSearchQuery.toLowerCase()))
                                )
                                  return false;
                                return true;
                              })
                              .map((c) => {
                                const reasonBadge =
                                  c.reason === 'Kitchen Cooking'
                                    ? 'bg-blue-50 text-blue-800 border-blue-200'
                                    : c.reason === 'Spoilage / Expired'
                                    ? 'bg-rose-50 text-rose-800 border-rose-200'
                                    : c.reason === 'Prep & Wastage'
                                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                                    : c.reason === 'Staff Meal'
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                    : c.reason === 'Customer Tasting'
                                    ? 'bg-purple-50 text-purple-800 border-purple-200'
                                    : 'bg-slate-100 text-slate-700 border-slate-200';

                                return (
                                  <tr key={c.id} className="hover:bg-slate-50/70 transition-colors">
                                    <td className="py-3 px-4 font-mono text-slate-500 text-[11px] whitespace-nowrap">
                                      {formatTimeFromIso(c.timestamp)}
                                    </td>
                                    <td className="py-3 px-4">
                                      <span className="font-bold text-slate-900">{c.stockItemName}</span>
                                    </td>
                                    <td className="py-3 px-4 text-center">
                                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 font-black text-slate-900 text-xs">
                                        {c.quantityUsed} {c.unit}
                                      </span>
                                    </td>
                                    <td className="py-3 px-4">
                                      <span className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold border ${reasonBadge}`}>
                                        {c.reason}
                                      </span>
                                    </td>
                                    <td className="py-3 px-4 text-slate-600 font-medium">
                                      {c.recordedBy || 'Chef / Admin'}
                                    </td>
                                    <td className="py-3 px-4 text-slate-500 italic max-w-xs truncate">
                                      {c.notes || '—'}
                                    </td>
                                  </tr>
                                );
                              })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ================= TAB 6: STAFF MANAGEMENT ================= */}
          {activeTab === 'staff' && (
            <div className="space-y-5">
              {/* Staff Stats Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
                <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
                  <span className="text-xs font-semibold text-slate-500">Total Staff</span>
                  <h4 className="text-xl font-black text-slate-900 mt-1">{staff.length}</h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">Registered accounts</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
                  <span className="text-xs font-semibold text-emerald-600">Shift Authorized</span>
                  <h4 className="text-xl font-black text-emerald-700 mt-1">
                    {staff.filter((s) => s.role !== 'admin' && s.authorized !== false).length}
                  </h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">Can login &amp; work</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
                  <span className="text-xs font-semibold text-rose-600">Access Blocked</span>
                  <h4 className="text-xl font-black text-rose-700 mt-1">
                    {staff.filter((s) => s.role !== 'admin' && s.authorized === false).length}
                  </h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">Shift closed / locked</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
                  <span className="text-xs font-semibold text-blue-600">Waiters</span>
                  <h4 className="text-xl font-black text-blue-900 mt-1">
                    {staff.filter((s) => s.role === 'waiter').length}
                  </h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">Floor service</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
                  <span className="text-xs font-semibold text-amber-600">Kitchen Staff</span>
                  <h4 className="text-xl font-black text-amber-900 mt-1">
                    {staff.filter((s) => s.role === 'kitchen').length}
                  </h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">Cooks &amp; chefs</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
                  <span className="text-xs font-semibold text-purple-600">Cashiers</span>
                  <h4 className="text-xl font-black text-purple-900 mt-1">
                    {staff.filter((s) => s.role === 'cashier').length}
                  </h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">Counter billing</p>
                </div>
              </div>

              {/* Staff Toolbar with Shift Authorization Actions */}
              <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>Staff Accounts &amp; Daily Shift Authorization</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Authorize staff when their morning shift starts. Deauthorize at end of day to block logins.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
                  <button
                    onClick={authorizeAllStaff}
                    className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                    title="Grant dashboard access to all waiters, kitchen, and cashiers for morning shift"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Authorize All Staff (Morning Shift)</span>
                  </button>

                  <button
                    onClick={deauthorizeAllStaff}
                    className="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                    title="Revoke dashboard access for all staff when work ends"
                  >
                    <Lock className="w-4 h-4 text-amber-700" />
                    <span>Deauthorize All (End Shift)</span>
                  </button>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleOpenAddStaff('waiter')}
                    leftIcon={<Plus className="w-4 h-4" />}
                  >
                    Add Staff
                  </Button>
                </div>
              </div>

              {/* Staff Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {staff.map((member) => {
                  const roleBadgeColor =
                    member.role === 'admin'
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                      : member.role === 'waiter'
                      ? 'bg-blue-100 text-blue-800 border-blue-200'
                      : member.role === 'kitchen'
                      ? 'bg-amber-100 text-amber-800 border-amber-200'
                      : 'bg-purple-100 text-purple-800 border-purple-200';

                  const isMemberAuthorized = member.authorized !== false;

                  return (
                    <div
                      key={member.id}
                      className={`bg-white rounded-2xl p-5 border transition-all flex flex-col justify-between ${
                        member.role === 'admin'
                          ? 'border-emerald-200/90 shadow-2xs'
                          : isMemberAuthorized
                          ? 'border-slate-200/90 shadow-xs'
                          : 'border-rose-200/80 bg-rose-50/20 opacity-90'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-3">
                            {member.avatar ? (
                              <img
                                src={member.avatar}
                                alt={member.name}
                                className="w-12 h-12 rounded-2xl object-cover border border-slate-200 shadow-2xs shrink-0"
                              />
                            ) : (
                              <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 shadow-2xs shrink-0">
                                <Users2 className="w-6 h-6 text-slate-400" />
                              </div>
                            )}
                            <div>
                              <h4 className="font-bold text-slate-900 text-sm">{member.name}</h4>
                              <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-md border mt-0.5 uppercase tracking-wider ${roleBadgeColor}`}>
                                {member.role}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleOpenEditStaff(member)}
                              className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                              title={`Edit ${member.name}`}
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            {member.id !== currentUser?.id && (
                              <button
                                onClick={() => setStaffToDelete(member)}
                                className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                title={`Delete ${member.name}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Credentials Info */}
                        <div className="mt-4 p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1.5 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="text-slate-500 font-medium">Employee ID:</span>
                            <span className="font-mono font-bold text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200">
                              {member.employeeId}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-slate-500 font-medium">Password:</span>
                            <span className="font-mono text-slate-700 font-semibold">
                              {member.password || 'password123'}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-slate-500 font-medium">Phone:</span>
                            <span className="text-slate-700 font-medium">
                              {member.phone || '+91 98000 00000'}
                            </span>
                          </div>
                          <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                            <span className="text-slate-500 font-medium flex items-center gap-1">
                              <Clock className="w-3 h-3 text-emerald-600" />
                              Login:
                            </span>
                            <span className="font-mono text-emerald-700 font-semibold text-[10px]">
                              {member.lastLoginAt ? formatTimeFromIso(member.lastLoginAt) : 'Not logged in yet'}
                            </span>
                          </div>
                          {member.lastLogoutAt && (
                            <div className="flex items-center justify-between">
                              <span className="text-slate-500 font-medium flex items-center gap-1">
                                <LogOut className="w-3 h-3 text-slate-400" />
                                Logout:
                              </span>
                              <span className="font-mono text-slate-500 font-semibold text-[10px]">
                                {formatTimeFromIso(member.lastLogoutAt)}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Shift Authorization Status & Action Controls */}
                      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs gap-2">
                        {member.role === 'admin' ? (
                          <span className="flex items-center gap-1.5 text-emerald-700 font-bold">
                            <ShieldCheck className="w-4 h-4 text-emerald-600" />
                            Permanent Admin
                          </span>
                        ) : isMemberAuthorized ? (
                          <div className="flex items-center justify-between w-full gap-2">
                            <div>
                              <span className="flex items-center gap-1.5 text-emerald-700 font-bold">
                                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                Shift Authorized
                              </span>
                              {member.authorizedAt && (
                                <span className="text-[10px] text-slate-400 font-mono block">
                                  At {formatTimeFromIso(member.authorizedAt)}
                                </span>
                              )}
                            </div>

                            <button
                              onClick={() => toggleStaffAuthorization(member.id, false)}
                              className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                              title="End shift: block login and dashboard access for this staff member"
                            >
                              <Lock className="w-3 h-3 text-amber-700" />
                              <span>End Shift</span>
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between w-full gap-2">
                            <span className="flex items-center gap-1 text-rose-600 font-bold text-[11px]">
                              <Lock className="w-3.5 h-3.5 text-rose-500" />
                              Access Blocked
                            </span>

                            <button
                              onClick={() => toggleStaffAuthorization(member.id, true)}
                              className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-1 shadow-xs cursor-pointer transition-colors"
                              title="Authorize shift: allow this staff member to log in and access their dashboard"
                            >
                              <ShieldCheck className="w-3.5 h-3.5" />
                              <span>Authorize Shift</span>
                            </button>
                          </div>
                        )}

                        {member.id === currentUser?.id ? (
                          <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-bold shrink-0">
                            You
                          </span>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ================= TAB 7: REPORTS & ANALYTICS ================= */}
          {activeTab === 'reports' && (
            <div className="space-y-6">
              {/* Report Header & Advanced Timeframe Filter */}
              <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/90 shadow-xs space-y-4">
                <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
                      <BarChart3 className="w-5 h-5 text-emerald-600" />
                      <span>Financial Reports &amp; Profit / Loss Audit</span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Itemized order revenue, individual customer bills, ingredients stock, expenses &amp; P&amp;L
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
                    {/* Dedicated Download Monthly Report Modal Trigger */}
                    <button
                      onClick={() => {
                        setModalMonth(new Date().toISOString().slice(0, 7));
                        setModalRangeType('fullMonth');
                        setModalMonthEndDate(new Date().toISOString().slice(0, 10));
                        setModalReportType(reportsSubTab);
                        setShowMonthlyDownloadModal(true);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
                    >
                      <Calendar className="w-4 h-4 text-emerald-200" />
                      <span>Download Monthly Report</span>
                    </button>

                    {/* Export Current View CSV Button */}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleExportCSV()}
                      leftIcon={<Download className="w-4 h-4 text-slate-600" />}
                      className="border-slate-300 text-slate-700 bg-white hover:bg-slate-50 font-bold"
                    >
                      Export CSV
                    </Button>

                    {/* Export Current View PDF Button */}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleExportPDF()}
                      leftIcon={<Download className="w-4 h-4 text-emerald-600" />}
                      className="border-emerald-600 text-emerald-700 bg-emerald-50/60 hover:bg-emerald-100 font-bold"
                    >
                      Export PDF Report
                    </Button>
                  </div>
                </div>

                {/* Primary Timeframe Selection Pills */}
                <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-50 border border-slate-200/80 rounded-2xl">
                  {[
                    { id: 'today', label: 'Today' },
                    { id: 'yesterday', label: 'Yesterday' },
                    { id: '7days', label: 'Last 7 Days' },
                    { id: 'month', label: 'This Month' },
                    { id: 'lastMonth', label: 'Last Month' },
                    { id: 'specificDate', label: '📅 Specific Date' },
                    { id: 'customRange', label: '🗓️ Date Range' },
                    { id: 'monthly', label: '📆 Select Month' },
                    { id: 'all', label: 'All Time' },
                  ].map((tf) => (
                    <button
                      key={tf.id}
                      onClick={() => setReportsTimeframe(tf.id as any)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        reportsTimeframe === tf.id
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
                      }`}
                    >
                      {tf.label}
                    </button>
                  ))}
                </div>

                {/* Specific Date Picker Panel */}
                {reportsTimeframe === 'specificDate' && (
                  <div className="p-4 bg-emerald-50/50 border border-emerald-200/80 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in duration-150">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                        <Calendar className="w-4 h-4" />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700">Select Specific Report Date</label>
                        <input
                          type="date"
                          value={specificDate}
                          onChange={(e) => setSpecificDate(e.target.value)}
                          className="mt-1 px-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-800 shadow-2xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setSpecificDate(new Date().toISOString().slice(0, 10))}
                        className="px-2.5 py-1 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 cursor-pointer"
                      >
                        Today
                      </button>
                      <button
                        onClick={() => {
                          const y = new Date();
                          y.setDate(y.getDate() - 1);
                          setSpecificDate(y.toISOString().slice(0, 10));
                        }}
                        className="px-2.5 py-1 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 cursor-pointer"
                      >
                        Yesterday
                      </button>
                      <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-lg">
                        {filteredPayments.length} Sales • {formatINR(grossRevenue)}
                      </span>
                    </div>
                  </div>
                )}

                {/* Custom Date Range Picker Panel */}
                {reportsTimeframe === 'customRange' && (
                  <div className="p-4 bg-emerald-50/50 border border-emerald-200/80 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-4 animate-in fade-in duration-150">
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                        <Calendar className="w-4 h-4" />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700">Start Date</label>
                        <input
                          type="date"
                          value={customStartDate}
                          onChange={(e) => setCustomStartDate(e.target.value)}
                          className="mt-1 px-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-800 shadow-2xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                        />
                      </div>
                      <span className="text-slate-400 font-bold mt-4">to</span>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700">End Date</label>
                        <input
                          type="date"
                          value={customEndDate}
                          onChange={(e) => setCustomEndDate(e.target.value)}
                          className="mt-1 px-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-800 shadow-2xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => {
                          const now = new Date();
                          const past14 = new Date(now);
                          past14.setDate(past14.getDate() - 14);
                          setCustomStartDate(past14.toISOString().slice(0, 10));
                          setCustomEndDate(now.toISOString().slice(0, 10));
                        }}
                        className="px-2.5 py-1 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 cursor-pointer"
                      >
                        Last 14 Days
                      </button>
                      <button
                        onClick={() => {
                          const now = new Date();
                          const past30 = new Date(now);
                          past30.setDate(past30.getDate() - 30);
                          setCustomStartDate(past30.toISOString().slice(0, 10));
                          setCustomEndDate(now.toISOString().slice(0, 10));
                        }}
                        className="px-2.5 py-1 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 cursor-pointer"
                      >
                        Last 30 Days
                      </button>
                      <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-lg">
                        {filteredPayments.length} Bills • {formatINR(grossRevenue)}
                      </span>
                    </div>
                  </div>
                )}

                {/* Monthly Selector Panel (With Optional Up-To-Date Limiter) */}
                {reportsTimeframe === 'monthly' && (
                  <div className="p-4 bg-emerald-50/50 border border-emerald-200/80 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-4 animate-in fade-in duration-150">
                    <div className="flex flex-wrap items-center gap-4">
                      <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                        <Calendar className="w-4 h-4" />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700">Select Month</label>
                        <input
                          type="month"
                          value={selectedMonth}
                          onChange={(e) => setSelectedMonth(e.target.value)}
                          className="mt-1 px-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-800 shadow-2xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700">
                          Optional: Limit Up to Date in this Month
                        </label>
                        <div className="flex items-center gap-2 mt-1">
                          <input
                            type="date"
                            value={monthEndDate}
                            min={`${selectedMonth}-01`}
                            max={`${selectedMonth}-31`}
                            onChange={(e) => setMonthEndDate(e.target.value)}
                            className="px-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-800 shadow-2xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                          />
                          {monthEndDate && (
                            <button
                              onClick={() => setMonthEndDate('')}
                              className="text-xs text-slate-500 hover:text-rose-600 font-bold underline cursor-pointer"
                            >
                              Entire Month
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-3 py-1.5 rounded-xl">
                        {filteredPayments.length} Bills • {formatINR(grossRevenue)}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Sub-tab Navigation inside Reports */}
              <div className="flex border-b border-slate-200/80 gap-6 overflow-x-auto">
                <button
                  onClick={() => setReportsSubTab('summary')}
                  className={`pb-3 text-xs font-bold transition-colors cursor-pointer border-b-2 shrink-0 ${
                    reportsSubTab === 'summary'
                      ? 'border-emerald-600 text-emerald-700'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Executive Summary &amp; P&amp;L
                </button>
                <button
                  onClick={() => setReportsSubTab('orders')}
                  className={`pb-3 text-xs font-bold transition-colors cursor-pointer border-b-2 flex items-center gap-1.5 shrink-0 ${
                    reportsSubTab === 'orders'
                      ? 'border-emerald-600 text-emerald-700'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <span>Order Revenue Ledger</span>
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-100 text-slate-700 font-bold">
                    {filteredPayments.length}
                  </span>
                </button>
                <button
                  onClick={() => setReportsSubTab('discounts')}
                  className={`pb-3 text-xs font-bold transition-colors cursor-pointer border-b-2 flex items-center gap-1.5 shrink-0 ${
                    reportsSubTab === 'discounts'
                      ? 'border-emerald-600 text-emerald-700'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <span>Customer Discount Approvals</span>
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-100 text-amber-800 font-bold">
                    {filteredDiscountedPayments.length}
                  </span>
                </button>
                <button
                  onClick={() => setReportsSubTab('cancellations')}
                  className={`pb-3 text-xs font-bold transition-colors cursor-pointer border-b-2 flex items-center gap-1.5 shrink-0 ${
                    reportsSubTab === 'cancellations'
                      ? 'border-emerald-600 text-emerald-700'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <span>Order Cancellations &amp; Voids</span>
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-rose-100 text-rose-800 font-bold">
                    {filteredCancellations.length}
                  </span>
                </button>
                <button
                  onClick={() => setReportsSubTab('expenses')}
                  className={`pb-3 text-xs font-bold transition-colors cursor-pointer border-b-2 flex items-center gap-1.5 shrink-0 ${
                    reportsSubTab === 'expenses'
                      ? 'border-emerald-600 text-emerald-700'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <span>Stock Purchases &amp; Expenses</span>
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-100 text-slate-700 font-bold">
                    {filteredExpenses.length}
                  </span>
                </button>
              </div>

              {/* === SUB-TAB 1: EXECUTIVE SUMMARY & P&L === */}
              {reportsSubTab === 'summary' && (
                <div className="space-y-5">
                  {/* Financial KPI Cards - Sales is NOT reduced by expenses */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* Gross Revenue */}
                    <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500">Total Sales Revenue</span>
                        <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                          <IndianRupee className="w-5 h-5" />
                        </div>
                      </div>
                      <h3 className="text-2xl font-black text-slate-900 mt-2">
                        {formatINR(grossRevenue)}
                      </h3>
                      <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                        <span>{filteredPayments.length} Paid Orders</span>
                        <span>Full sales untouched</span>
                      </div>
                    </div>

                    {/* Stock Purchases */}
                    <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500">Stock &amp; Ingredients</span>
                        <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                          <Boxes className="w-5 h-5" />
                        </div>
                      </div>
                      <h3 className="text-2xl font-black text-purple-700 mt-2">
                        {formatINR(totalStockExpenses)}
                      </h3>
                      <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                        <span>Kitchen inventory restocks</span>
                      </div>
                    </div>

                    {/* Operating Expenses */}
                    <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500">Operating Expenses</span>
                        <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                          <TrendingUp className="w-5 h-5" />
                        </div>
                      </div>
                      <h3 className="text-2xl font-black text-amber-700 mt-2">
                        {formatINR(totalOperatingExpenses)}
                      </h3>
                      <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                        <span>Fuel, Staff, Rent &amp; Misc</span>
                      </div>
                    </div>

                    {/* Total Logged Expenses (Tracking Mark Only) */}
                    <div className="bg-white p-5 rounded-2xl border border-blue-200/90 shadow-2xs">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-700">Total Expenses (Mark Only)</span>
                        <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
                          <Sparkle className="w-5 h-5" />
                        </div>
                      </div>
                      <h3 className="text-2xl font-black text-blue-900 mt-2">
                        {formatINR(totalAllExpenses)}
                      </h3>
                      <div className="mt-2 pt-2 border-t border-blue-100 flex items-center justify-between text-[11px] font-bold text-blue-600">
                        <span>Tracking marks only</span>
                        <span>Does not deduct from sales</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-emerald-50/70 border border-emerald-200 p-3 rounded-2xl flex items-center gap-3 text-xs text-emerald-800">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span><strong>Accounting Policy:</strong> Expenses are recorded as operational tracking marks and do not reduce from total sales revenue.</span>
                  </div>

                  {/* Payment Methods Split */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                          <Banknote className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Cash Revenue</p>
                          <h4 className="text-xl font-black text-slate-900">{formatINR(cashTotal)}</h4>
                        </div>
                      </div>
                      <p className="text-xs text-slate-500 mt-3 pt-3 border-t border-slate-100">
                        {cashCount} orders paid via physical cash counter
                      </p>
                    </div>

                    <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                          <QrCode className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">UPI / QR Revenue</p>
                          <h4 className="text-xl font-black text-slate-900">{formatINR(upiTotal)}</h4>
                        </div>
                      </div>
                      <p className="text-xs text-slate-500 mt-3 pt-3 border-t border-slate-100">
                        {upiCount} orders settled via {settings.upiId}
                      </p>
                    </div>

                    <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                          <CreditCard className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Card Revenue</p>
                          <h4 className="text-xl font-black text-slate-900">{formatINR(cardTotal)}</h4>
                        </div>
                      </div>
                      <p className="text-xs text-slate-500 mt-3 pt-3 border-t border-slate-100">
                        {cardCount} orders settled via POS Card Machine
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* === SUB-TAB 2: ORDER-BY-ORDER REVENUE LEDGER === */}
              {reportsSubTab === 'orders' && (
                <div className="space-y-4">
                  <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">Order-by-Order Revenue Breakdown</h4>
                      <p className="text-xs text-slate-500">
                        View order numbers, bills, payment modes, cashier info, and timestamps
                      </p>
                    </div>
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-xl border border-emerald-200">
                      Total: {formatINR(grossRevenue)}
                    </span>
                  </div>

                  {filteredPayments.length === 0 ? (
                    <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center text-slate-500 text-xs">
                      No settled orders found for this timeframe.
                    </div>
                  ) : (
                    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50/90 border-b border-slate-200 text-slate-500 font-bold">
                            <tr>
                              <th className="py-3.5 px-4">Order # / Bill</th>
                              <th className="py-3.5 px-4">Table / Customer</th>
                              <th className="py-3.5 px-4">Date & Time</th>
                              <th className="py-3.5 px-4 text-center">Payment Mode</th>
                              <th className="py-3.5 px-4">Cashier / Staff</th>
                              <th className="py-3.5 px-4 text-right">Amount Paid</th>
                              <th className="py-3.5 px-4 text-center">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 font-medium">
                            {filteredPayments.map((pmt) => {
                              // Find corresponding bill and order
                              const matchedBill = bills.find((b) => b.id === pmt.billId);
                              const matchedOrder = orders.find((o) =>
                                matchedBill ? ((matchedBill.orderIds || []).includes(o.id) || o.billId === matchedBill.id) : o.tableName === pmt.tableName
                              );

                              return (
                                <tr key={pmt.id} className="hover:bg-slate-50/70 transition-colors">
                                  <td className="py-3 px-4">
                                    <div className="flex items-center gap-2">
                                      <span className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-700 font-black text-xs flex items-center justify-center border border-emerald-200">
                                        #{matchedOrder?.orderNumber || pmt.id.slice(-4)}
                                      </span>
                                      <div>
                                        <p className="font-bold text-slate-900">
                                          {matchedBill?.id ? `BILL-${matchedBill.id.slice(-4)}` : `BILL-${pmt.id.slice(-4)}`}
                                        </p>
                                        <span className="text-[10px] text-slate-400">
                                          Txn: {pmt.upiTxnId || pmt.id.slice(0, 10)}
                                        </span>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="py-3 px-4">
                                    <p className="font-bold text-slate-900">{pmt.tableName || 'Counter'}</p>
                                    <span className="text-[10px] text-slate-400">
                                      {matchedBill?.customerName || pmt.customerName || 'Walk-in Guest'}
                                    </span>
                                  </td>
                                  <td className="py-3 px-4 text-slate-600">
                                    <p className="font-semibold text-slate-900">
                                      {new Date(pmt.timestamp).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                                    </p>
                                    <span className="text-[10px] text-slate-400">
                                      {formatTimeFromIso(pmt.timestamp)}
                                    </span>
                                  </td>
                                  <td className="py-3 px-4 text-center">
                                    <span
                                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                                        pmt.paymentMode === 'Cash'
                                          ? 'bg-emerald-100 text-emerald-800'
                                          : pmt.paymentMode === 'UPI'
                                          ? 'bg-blue-100 text-blue-800'
                                          : 'bg-purple-100 text-purple-800'
                                      }`}
                                    >
                                      {pmt.paymentMode === 'Cash' && <Banknote className="w-3 h-3" />}
                                      {pmt.paymentMode === 'UPI' && <QrCode className="w-3 h-3" />}
                                      {pmt.paymentMode === 'Card' && <CreditCard className="w-3 h-3" />}
                                      <span>{pmt.paymentMode}</span>
                                    </span>
                                  </td>
                                  <td className="py-3 px-4 text-slate-600 font-semibold">
                                    {pmt.cashierName || 'Counter Cashier'}
                                  </td>
                                  <td className="py-3 px-4 text-right">
                                    <span className="font-black text-slate-900 text-sm">
                                      {formatINR(pmt.amount)}
                                    </span>
                                  </td>
                                  <td className="py-3 px-4 text-center">
                                    <button
                                      onClick={() => {
                                        if (matchedBill) {
                                          setViewingBill(matchedBill);
                                        } else if (matchedOrder) {
                                          setInspectOrder(matchedOrder);
                                        }
                                      }}
                                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 rounded-lg font-bold text-xs transition-colors flex items-center gap-1 mx-auto cursor-pointer"
                                    >
                                      <Receipt className="w-3.5 h-3.5" />
                                      <span>View Bill</span>
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* === SUB-TAB: CUSTOMER DISCOUNT APPROVALS AUDIT === */}
              {reportsSubTab === 'discounts' && (
                <div className="space-y-5">
                  {/* Discount KPI Summary */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500">Total Discounts Given</span>
                        <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                          <Percent className="w-5 h-5" />
                        </div>
                      </div>
                      <h3 className="text-2xl font-black text-amber-700 mt-2">
                        {formatINR(totalDiscountsGiven)}
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-1">Across all authorized bills</p>
                    </div>

                    <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500">Discounted Bills Count</span>
                        <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                          <Receipt className="w-5 h-5" />
                        </div>
                      </div>
                      <h3 className="text-2xl font-black text-indigo-700 mt-2">
                        {filteredDiscountedPayments.length} Bills
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-1">
                        {filteredPayments.length > 0 ? `${((filteredDiscountedPayments.length / filteredPayments.length) * 100).toFixed(1)}% of total orders` : '0%'}
                      </p>
                    </div>

                    <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500">Authorized Approvers</span>
                        <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                          <ShieldCheck className="w-5 h-5" />
                        </div>
                      </div>
                      <h3 className="text-2xl font-black text-emerald-700 mt-2">
                        {settings.discountAuthorizers?.length || 5} Active Roles
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-1">Configured in System Settings</p>
                    </div>
                  </div>

                  {/* Discounts Table */}
                  <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
                    <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-bold text-slate-900">Customer Discount &amp; Approver Audit Log</h4>
                        <p className="text-xs text-slate-500">Full audit trail of customer names, authorized personnel, and discount amounts</p>
                      </div>
                    </div>

                    {filteredDiscountedPayments.length === 0 ? (
                      <div className="p-8 text-center text-slate-500 text-xs">
                        No customer discounts recorded for this timeframe.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                              <th className="py-3.5 px-4">Date &amp; Time</th>
                              <th className="py-3.5 px-4">Bill No</th>
                              <th className="py-3.5 px-4">Table</th>
                              <th className="py-3.5 px-4">Customer Name</th>
                              <th className="py-3.5 px-4 text-right">Bill Total</th>
                              <th className="py-3.5 px-4 text-right">Discount Given</th>
                              <th className="py-3.5 px-4">Authorized By</th>
                              <th className="py-3.5 px-4">Reason / Notes</th>
                              <th className="py-3.5 px-4">Cashier</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 font-medium">
                            {filteredDiscountedPayments.map((pmt) => (
                              <tr key={pmt.id} className="hover:bg-slate-50/60 transition-colors">
                                <td className="py-3.5 px-4 text-slate-600 font-mono">
                                  {new Date(pmt.timestamp).toLocaleDateString('en-IN')} {formatTimeFromIso(pmt.timestamp)}
                                </td>
                                <td className="py-3.5 px-4 font-bold text-slate-900 font-mono">
                                  #{pmt.billId.slice(-6).toUpperCase()}
                                </td>
                                <td className="py-3.5 px-4 text-slate-700 font-semibold">{pmt.tableName}</td>
                                <td className="py-3.5 px-4 font-bold text-slate-900">{pmt.customerName || 'Valued Guest'}</td>
                                <td className="py-3.5 px-4 text-right text-slate-700 font-bold font-mono">
                                  {formatINR(pmt.amount)}
                                </td>
                                <td className="py-3.5 px-4 text-right font-black text-amber-700 font-mono">
                                  - {formatINR(pmt.discountAmount || 0)}
                                </td>
                                <td className="py-3.5 px-4">
                                  <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                                    <ShieldCheck className="w-3 h-3" />
                                    {pmt.discountAuthorizedBy || 'Owner / Proprietor'}
                                  </span>
                                </td>
                                <td className="py-3.5 px-4 text-slate-500 italic max-w-xs truncate">
                                  {pmt.discountReason || 'Manager Approval'}
                                </td>
                                <td className="py-3.5 px-4 text-slate-600 font-semibold">{pmt.cashierName}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* === SUB-TAB: ORDER CANCELLATIONS & VOIDS AUDIT === */}
              {reportsSubTab === 'cancellations' && (
                <div className="space-y-5">
                  {/* Cancellation KPI Summary */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500">Total Voided Value</span>
                        <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                          <Ban className="w-5 h-5" />
                        </div>
                      </div>
                      <h3 className="text-2xl font-black text-rose-700 mt-2">
                        {formatINR(totalVoidedAmount)}
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-1">Lost / voided kitchen order value</p>
                    </div>

                    <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500">Total Void Incidents</span>
                        <div className="w-9 h-9 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
                          <AlertTriangle className="w-5 h-5" />
                        </div>
                      </div>
                      <h3 className="text-2xl font-black text-orange-700 mt-2">
                        {filteredCancellations.length} Events
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-1">
                        {filteredCancellations.filter((c) => c.type === 'full_order').length} Full Orders • {filteredCancellations.filter((c) => c.type === 'specific_items').length} Item Voids
                      </p>
                    </div>

                    <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500">Access Policy</span>
                        <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
                          <Lock className="w-5 h-5" />
                        </div>
                      </div>
                      <h3 className="text-lg font-black text-slate-900 mt-2">
                        Cashier Desk Only
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-1">Waiters &amp; Kitchen restricted from voiding</p>
                    </div>
                  </div>

                  {/* Cancellations Table */}
                  <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
                    <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-bold text-slate-900">Order Cancellation &amp; Void Audit Log</h4>
                        <p className="text-xs text-slate-500">Detailed register of cashier voids, reason classification, and void amounts</p>
                      </div>
                    </div>

                    {filteredCancellations.length === 0 ? (
                      <div className="p-8 text-center text-slate-500 text-xs">
                        No order cancellations or voided items recorded for this timeframe.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                              <th className="py-3.5 px-4">Date &amp; Time</th>
                              <th className="py-3.5 px-4">Order No</th>
                              <th className="py-3.5 px-4">Table</th>
                              <th className="py-3.5 px-4">Void Type</th>
                              <th className="py-3.5 px-4">Dishes Voided</th>
                              <th className="py-3.5 px-4 text-right">Void Amount</th>
                              <th className="py-3.5 px-4">Cancellation Reason</th>
                              <th className="py-3.5 px-4">Cancelled By</th>
                              <th className="py-3.5 px-4">Notes</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 font-medium">
                            {filteredCancellations.map((canc) => (
                              <tr key={canc.id} className="hover:bg-slate-50/60 transition-colors">
                                <td className="py-3.5 px-4 text-slate-600 font-mono">
                                  {new Date(canc.cancelledAt).toLocaleDateString('en-IN')} {formatTimeFromIso(canc.cancelledAt)}
                                </td>
                                <td className="py-3.5 px-4 font-bold text-slate-900 font-mono">
                                  #{canc.orderNumber}
                                </td>
                                <td className="py-3.5 px-4 text-slate-700 font-semibold">{canc.tableName}</td>
                                <td className="py-3.5 px-4">
                                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                    canc.type === 'full_order'
                                      ? 'bg-rose-100 text-rose-800 border border-rose-200'
                                      : 'bg-amber-100 text-amber-800 border border-amber-200'
                                  }`}>
                                    {canc.type === 'full_order' ? 'Full Order' : 'Specific Dish'}
                                  </span>
                                </td>
                                <td className="py-3.5 px-4">
                                  <div className="space-y-0.5">
                                    {(canc.items || []).map((it, idx) => (
                                      <div key={idx} className="text-slate-800 font-semibold">
                                        {it.quantity}x {it.name} (₹{it.price * it.quantity})
                                      </div>
                                    ))}
                                  </div>
                                </td>
                                <td className="py-3.5 px-4 text-right font-black text-rose-700 font-mono">
                                  {formatINR(canc.totalAmount)}
                                </td>
                                <td className="py-3.5 px-4">
                                  <span className="text-xs font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded-lg">
                                    {canc.reason}
                                  </span>
                                </td>
                                <td className="py-3.5 px-4 text-slate-700 font-semibold">{canc.cancelledBy}</td>
                                <td className="py-3.5 px-4 text-slate-500 italic max-w-xs truncate">
                                  {canc.notes || '—'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* === SUB-TAB 3: STOCK PURCHASES & EXPENSES === */}
              {reportsSubTab === 'expenses' && (
                <div className="space-y-6">
                  {/* Expense Actions Header */}
                  <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">Operating Expenses & Restock Ledger</h4>
                      <p className="text-xs text-slate-500">Track all operational costs, kitchen gas, salaries, and stock restock payments</p>
                    </div>

                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => setShowAddExpenseModal(true)}
                      leftIcon={<Plus className="w-4 h-4" />}
                    >
                      Log New Expense
                    </Button>
                  </div>

                  {/* Expenses Table */}
                  <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
                    <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                      <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">Itemized Expenses</h4>
                      <span className="font-bold text-slate-700 text-xs">
                        Total Expenses: {formatINR(totalAllExpenses)}
                      </span>
                    </div>

                    {filteredExpenses.length === 0 ? (
                      <div className="p-8 text-center text-xs text-slate-400">
                        No expenses logged for this timeframe.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                            <tr>
                              <th className="py-3 px-4">Title / Reason</th>
                              <th className="py-3 px-4">Category</th>
                              <th className="py-3 px-4">Date</th>
                              <th className="py-3 px-4">Payment Mode</th>
                              <th className="py-3 px-4">Notes / Bill Ref</th>
                              <th className="py-3 px-4 text-right">Amount</th>
                              <th className="py-3 px-4 text-center">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 font-medium">
                            {filteredExpenses.map((exp) => (
                              <tr key={exp.id} className="hover:bg-slate-50/70 transition-colors">
                                <td className="py-3 px-4 font-bold text-slate-900">
                                  {exp.title}
                                </td>
                                <td className="py-3 px-4">
                                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold text-[10px]">
                                    {exp.category}
                                  </span>
                                </td>
                                <td className="py-3 px-4 text-slate-500">
                                  {new Date(exp.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                                </td>
                                <td className="py-3 px-4 font-semibold text-slate-700">
                                  {exp.paymentMode}
                                </td>
                                <td className="py-3 px-4 text-slate-400 italic text-[11px]">
                                  {exp.notes || '—'}
                                </td>
                                <td className="py-3 px-4 text-right font-black text-rose-600">
                                  {formatINR(exp.amount)}
                                </td>
                                <td className="py-3 px-4 text-center">
                                  <button
                                    onClick={() => setExpenseToDelete(exp)}
                                    className="p-1 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg cursor-pointer transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* Restock History Log */}
                  {filteredRestocks.length > 0 && (
                    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
                      <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                        <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                          Restock Inward Records ({filteredRestocks.length})
                        </h4>
                        <span className="font-bold text-purple-700 text-xs">
                          Restock Purchases: {formatINR(totalStockExpenses)}
                        </span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                            <tr>
                              <th className="py-3 px-4">Ingredient</th>
                              <th className="py-3 px-4 text-center">Quantity Inward</th>
                              <th className="py-3 px-4 text-right">Unit Price</th>
                              <th className="py-3 px-4 text-right">Total Cost</th>
                              <th className="py-3 px-4">Supplier / Vendor</th>
                              <th className="py-3 px-4 text-right">Time</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {filteredRestocks.map((rec) => (
                              <tr key={rec.id} className="hover:bg-slate-50/70">
                                <td className="py-3 px-4 font-bold text-slate-900">
                                  {rec.stockItemName}
                                </td>
                                <td className="py-3 px-4 text-center font-bold text-emerald-700">
                                  +{rec.quantityAdded} {rec.unit}
                                </td>
                                <td className="py-3 px-4 text-right text-slate-600">
                                  {(Number(rec.unitPrice || 0)) > 0 ? formatINR(Number(rec.unitPrice || 0)) : '—'}
                                </td>
                                <td className="py-3 px-4 text-right font-black text-slate-900">
                                  {formatINR(rec.totalCost)}
                                </td>
                                <td className="py-3 px-4 text-slate-500">
                                  {rec.supplier || 'Local Market'}
                                </td>
                                <td className="py-3 px-4 text-right text-slate-400">
                                  {formatTimeFromIso(rec.timestamp)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ================= TAB 8: SETTINGS ================= */}
          {activeTab === 'settings' && (
            <div className="max-w-3xl space-y-6">
              <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 p-4 rounded-2xl shadow-2xs">
                <div>
                  <h3 className="text-sm font-bold text-emerald-900">Restaurant Settings</h3>
                  <p className="text-xs text-emerald-700">Make your modifications below and click Save Changes to apply them.</p>
                </div>
                <Button
                  variant="primary"
                  onClick={() => {
                    updateSettings(settingsForm);
                    addToast({
                      title: 'Settings Saved',
                      message: 'Restaurant configuration updated successfully.',
                      type: 'success',
                    });
                  }}
                  className="px-5 py-2.5 rounded-xl font-bold text-xs shadow-sm cursor-pointer"
                >
                  Save Changes
                </Button>
              </div>
              {/* Card 1: Restaurant Branding & Logo */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs space-y-5">
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Sprout className="w-5 h-5 text-emerald-600" />
                    Restaurant Branding & Logo
                  </h3>
                  <p className="text-xs text-slate-500">
                    Upload your custom restaurant logo and update your restaurant name, tagline, and contact information.
                  </p>
                </div>

                {/* Logo Uploader & Live Preview */}
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-center gap-5">
                  <BrandLogo
                    logoUrl={settings.logoUrl}
                    alt="Restaurant Logo"
                    className="w-24 h-24 rounded-2xl bg-white border-2 border-dashed border-slate-300 flex items-center justify-center overflow-hidden shadow-xs shrink-0"
                    fallbackIcon={<Sprout className="w-12 h-12 text-emerald-500" />}
                  />

                  <div className="flex-1 space-y-2 text-center sm:text-left">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">Restaurant Logo (Upload Only)</h4>
                      <p className="text-[11px] text-slate-500">
                        Upload your PNG, JPG, or SVG image file. It will be optimized and updated across all dashboards and receipts.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                      <label className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl cursor-pointer shadow-xs transition-colors flex items-center gap-2">
                        <Upload className="w-4 h-4" />
                        <span>Upload Logo</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              try {
                                const dataUrl = await processImageUpload(file, 400, 400, 0.88);
                                updateSettings({ logoUrl: dataUrl });
                                addToast({
                                  title: 'Logo Updated',
                                  message: 'New restaurant logo uploaded and saved.',
                                  type: 'success',
                                });
                              } catch {
                                addToast({
                                  title: 'Upload Failed',
                                  message: 'Could not process the selected logo image.',
                                  type: 'error',
                                });
                              }
                            }
                          }}
                        />
                      </label>

                      {settings.logoUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            updateSettings({ logoUrl: '' });
                            addToast({
                              title: 'Logo Removed',
                              message: 'Restored default Vaa Nanba logo.',
                              type: 'info',
                            });
                          }}
                          className="px-3.5 py-2 border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-xl cursor-pointer transition-colors"
                        >
                          Remove Logo
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Restaurant Name
                    </label>
                    <input
                      type="text"
                      value={settingsForm.restaurantName}
                      onChange={(e) => setSettingsForm({ ...settingsForm, restaurantName: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Tagline / Slogan
                    </label>
                    <input
                      type="text"
                      value={settingsForm.tagline}
                      onChange={(e) => setSettingsForm({ ...settingsForm, tagline: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Contact Phone
                    </label>
                    <input
                      type="text"
                      value={settingsForm.phone}
                      onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })}
                      placeholder="+91 98765 43210"
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Address / Location
                    </label>
                    <input
                      type="text"
                      value={settingsForm.address}
                      onChange={(e) => setSettingsForm({ ...settingsForm, address: e.target.value })}
                      placeholder="123 Food Street, Bengaluru"
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900"
                    />
                  </div>
                </div>
              </div>



              {/* Card 3: Receipt Settings */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs space-y-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Receipt className="w-5 h-5 text-purple-600" />
                    Receipt Settings
                  </h3>
                  <p className="text-xs text-slate-500">
                    Configure customer receipt footer text.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Thermal Receipt Footer Text
                  </label>
                  <textarea
                    rows={2}
                    value={settingsForm.receiptFooter}
                    onChange={(e) => setSettingsForm({ ...settingsForm, receiptFooter: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900"
                  />
                </div>
              </div>

              {/* Card 4: Discount Authorization Roles & Persons */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-emerald-600" />
                      Discount Authorization Management
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Configure authorized personnel names &amp; roles who can approve customer discounts at the billing desk.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      updateSettings({
                        discountAuthorizers: [
                          'Owner / Proprietor',
                          'General Manager',
                          'Restaurant Manager',
                          'Senior Admin',
                          'Partner',
                        ],
                      });
                      addToast({
                        title: 'Authorizers Reset',
                        message: 'Restored standard default discount authorizer roles.',
                        type: 'info',
                      });
                    }}
                    className="text-xs font-bold text-slate-500 hover:text-slate-800 px-3 py-1 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 cursor-pointer"
                  >
                    Reset Defaults
                  </button>
                </div>

                {/* Add New Authorizer Input */}
                <div className="p-4 bg-emerald-50/60 rounded-2xl border border-emerald-200/80">
                  <label className="block text-xs font-bold text-emerald-950 mb-1.5">
                    Add New Authorized Approver (Name or Role)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newAuthorizerName}
                      onChange={(e) => setNewAuthorizerName(e.target.value)}
                      placeholder="e.g. Managing Director, Executive Chef, Store Head"
                      className="flex-1 px-3.5 py-2 bg-white border border-emerald-300 rounded-xl text-xs font-bold text-slate-900"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          const trimmed = newAuthorizerName.trim();
                          if (trimmed) {
                            const curr = settings.discountAuthorizers || [
                              'Owner / Proprietor',
                              'General Manager',
                              'Restaurant Manager',
                              'Senior Admin',
                            ];
                            if (!curr.includes(trimmed)) {
                              updateSettings({ discountAuthorizers: [...curr, trimmed] });
                              setNewAuthorizerName('');
                              addToast({
                                title: 'Authorizer Added',
                                message: `"${trimmed}" added to billing discount approver list.`,
                                type: 'success',
                              });
                            }
                          }
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const trimmed = newAuthorizerName.trim();
                        if (trimmed) {
                          const curr = settings.discountAuthorizers || [
                            'Owner / Proprietor',
                            'General Manager',
                            'Restaurant Manager',
                            'Senior Admin',
                          ];
                          if (!curr.includes(trimmed)) {
                            updateSettings({ discountAuthorizers: [...curr, trimmed] });
                            setNewAuthorizerName('');
                            addToast({
                              title: 'Authorizer Added',
                              message: `"${trimmed}" added to billing discount approver list.`,
                              type: 'success',
                            });
                          }
                        }
                      }}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add</span>
                    </button>
                  </div>
                </div>

                {/* Current Authorizers List */}
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-700 block">
                    Active Discount Approvers ({(settings.discountAuthorizers || []).length} registered)
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(settings.discountAuthorizers || [
                      'Owner / Proprietor',
                      'General Manager',
                      'Restaurant Manager',
                      'Senior Admin',
                      'Partner',
                    ]).map((authName, idx) => (
                      <div
                        key={idx}
                        className="p-3 bg-slate-50 rounded-xl border border-slate-200/90 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-[10px]">
                            {idx + 1}
                          </div>
                          <span className="text-xs font-bold text-slate-900">{authName}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const curr = settings.discountAuthorizers || [
                              'Owner / Proprietor',
                              'General Manager',
                              'Restaurant Manager',
                              'Senior Admin',
                            ];
                            const filtered = curr.filter((_, i) => i !== idx);
                            updateSettings({ discountAuthorizers: filtered });
                            addToast({
                              title: 'Authorizer Removed',
                              message: `Removed "${authName}" from discount list.`,
                              type: 'info',
                            });
                          }}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded-md cursor-pointer transition-colors"
                          title="Remove authorizer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Card 5: Menu Category Management */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <UtensilsCrossed className="w-5 h-5 text-emerald-600" />
                      Menu Category Management
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Add, organize, and manage menu categories (e.g. Main Course, Starters, Beverages, Desserts, Biryani). Newly added categories immediately become available when creating or editing dishes in Menu Management and ordering views.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const defaults = [
                        'Main Course',
                        'Starters',
                        'Beverages',
                        'Desserts',
                        'Breads',
                        'Biryani',
                        'Snacks',
                        'Soups',
                      ];
                      updateSettings({ menuCategories: defaults });
                      addToast({
                        title: 'Categories Reset',
                        message: 'Restored standard default menu categories.',
                        type: 'info',
                      });
                    }}
                    className="text-xs font-bold text-slate-500 hover:text-slate-800 px-3 py-1 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 cursor-pointer shrink-0 self-start sm:self-auto"
                  >
                    Reset Defaults
                  </button>
                </div>

                {/* Add New Category Input Form */}
                <div className="p-4 bg-emerald-50/60 rounded-2xl border border-emerald-200/80 space-y-3">
                  <label className="block text-xs font-bold text-emerald-950">
                    Add New Menu Category
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      placeholder="e.g. Starters, Main Course, Biryani, Tandoor, Desserts..."
                      className="flex-1 px-3.5 py-2 bg-white border border-emerald-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-emerald-600"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCategory(newCategoryName);
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => handleAddCategory(newCategoryName)}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Category</span>
                    </button>
                  </div>

                  {/* Quick-add category suggestions */}
                  <div className="pt-1">
                    <span className="text-[11px] font-semibold text-emerald-800 mr-2">Quick Add:</span>
                    <div className="inline-flex flex-wrap gap-1.5 mt-1">
                      {[
                        'Main Course',
                        'Starters',
                        'Beverages',
                        'Desserts',
                        'Breads',
                        'Biryani',
                        'Snacks',
                        'Soups',
                        'Tandoor & Grills',
                        'Chinese & Noodles',
                        'South Indian',
                        'Combos & Thalis',
                      ]
                        .filter(
                          (suggestion) =>
                            !configuredCategories.some(
                              (c) => c.toLowerCase() === suggestion.toLowerCase()
                            )
                        )
                        .slice(0, 6)
                        .map((suggestion) => (
                          <button
                            key={suggestion}
                            type="button"
                            onClick={() => handleAddCategory(suggestion)}
                            className="text-[11px] font-semibold px-2 py-0.5 rounded-lg bg-white/80 hover:bg-white text-emerald-700 border border-emerald-300/80 flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Plus className="w-2.5 h-2.5" />
                            {suggestion}
                          </button>
                        ))}
                    </div>
                  </div>
                </div>

                {/* Current Active Categories List */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700 block">
                      Active Menu Categories ({configuredCategories.length} registered)
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Dishes will be organized under these categories
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {configuredCategories.map((catName, idx) => {
                      const dishCount = menu.filter((m) => m.category === catName).length;
                      const isEditing = editingCategoryIndex === idx;

                      return (
                        <div
                          key={catName}
                          className="p-3 bg-slate-50 rounded-xl border border-slate-200/90 flex items-center justify-between gap-2 transition-all hover:bg-white hover:shadow-xs"
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <div className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-[10px] shrink-0">
                              {idx + 1}
                            </div>
                            {isEditing ? (
                              <div className="flex items-center gap-1 flex-1">
                                <input
                                  type="text"
                                  value={editingCategoryValue}
                                  onChange={(e) => setEditingCategoryValue(e.target.value)}
                                  className="w-full px-2 py-1 bg-white border border-emerald-400 rounded-lg text-xs font-bold text-slate-900"
                                  autoFocus
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleUpdateCategory(catName, editingCategoryValue);
                                    } else if (e.key === 'Escape') {
                                      setEditingCategoryIndex(null);
                                    }
                                  }}
                                />
                                <button
                                  type="button"
                                  onClick={() => handleUpdateCategory(catName, editingCategoryValue)}
                                  className="p-1 bg-emerald-600 text-white rounded-md text-[10px] font-bold cursor-pointer"
                                  title="Save"
                                >
                                  ✓
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingCategoryIndex(null)}
                                  className="p-1 bg-slate-200 text-slate-600 rounded-md text-[10px] font-bold cursor-pointer"
                                  title="Cancel"
                                >
                                  ✕
                                </button>
                              </div>
                            ) : (
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-900 truncate">{catName}</p>
                                <p className="text-[10px] text-slate-400">
                                  {dishCount} {dishCount === 1 ? 'dish' : 'dishes'} listed
                                </p>
                              </div>
                            )}
                          </div>

                          {!isEditing && (
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCategoryIndex(idx);
                                  setEditingCategoryValue(catName);
                                }}
                                className="p-1.5 text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg cursor-pointer transition-colors"
                                title="Edit category name"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (dishCount === 0) {
                                    handleDeleteCategory(catName);
                                  } else {
                                    setCategoryToDelete({ name: catName, count: dishCount });
                                  }
                                }}
                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer transition-colors"
                                title="Delete category"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ================= MODAL: RESTOCK INGREDIENT ================= */}
      {stockToRestock && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <img
                  src={stockToRestock.image || 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=200&q=80'}
                  alt={stockToRestock.name}
                  className="w-12 h-12 rounded-2xl object-cover border border-slate-200"
                />
                <div>
                  <h3 className="text-base font-bold text-slate-900">Restock {stockToRestock.name}</h3>
                  <p className="text-xs text-slate-500">
                    Current balance: <strong className="text-slate-800">{stockToRestock.quantity} {stockToRestock.unit}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStockToRestock(null)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Quick Add Presets */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Quick Add ({stockToRestock.unit})
              </label>
              <div className="flex flex-wrap gap-2">
                {[5, 10, 25, 50, 100].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setRestockAmount(preset)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      restockAmount === preset
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    +{preset} {stockToRestock.unit}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Restock Quantity ({stockToRestock.unit})
                </label>
                <input
                  type="number"
                  min={0.1}
                  step="any"
                  value={restockAmount}
                  onChange={(e) => setRestockAmount(Math.max(0, Number(e.target.value)))}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Cost per {stockToRestock.unit} (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={restockUnitCost}
                    onChange={(e) => setRestockUnitCost(Math.max(0, Number(e.target.value)))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Total Inward Cost
                  </label>
                  <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-black text-emerald-800">
                    {formatINR(restockAmount * restockUnitCost)}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Supplier / Vendor
                </label>
                <input
                  type="text"
                  value={restockSupplier}
                  onChange={(e) => setRestockSupplier(e.target.value)}
                  placeholder="e.g. Metro Cash & Carry, Local Market"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-medium"
                />
              </div>
            </div>

            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 text-xs text-slate-600 flex items-center justify-between">
              <span>New Stock Level will be:</span>
              <span className="font-bold text-slate-900">
                {stockToRestock.quantity + restockAmount} {stockToRestock.unit}
              </span>
            </div>

            <div className="flex gap-2 pt-2 border-t border-slate-100">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setStockToRestock(null)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                className="flex-1"
                onClick={() => {
                  if (restockAmount > 0) {
                    restockStockItem(
                      stockToRestock.id,
                      restockAmount,
                      restockUnitCost > 0 ? restockUnitCost : undefined,
                      restockSupplier.trim() || undefined
                    );
                    addToast({
                      title: 'Stock Added Successfully',
                      message: `Added +${restockAmount} ${stockToRestock.unit} to ${stockToRestock.name}. Inward expense logged.`,
                      type: 'success',
                    });
                    setStockToRestock(null);
                  }
                }}
              >
                Confirm Restock
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: EDIT STOCK ITEM ================= */}
      {stockToEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Edit {stockToEdit.name}</h3>
              <button
                type="button"
                onClick={() => setStockToEdit(null)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              {/* Photo Preview / Change */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Ingredient Photo
                </label>
                <div className="flex items-center gap-3">
                  {editStockPhoto ? (
                    <img
                      src={editStockPhoto}
                      alt="Ingredient"
                      className="w-14 h-14 rounded-2xl object-cover border border-slate-200 shrink-0"
                    />
                  ) : null}
                  <label className="flex-1 flex flex-col items-center justify-center p-2.5 bg-slate-50 border-2 border-dashed border-slate-300 rounded-2xl hover:bg-slate-100 cursor-pointer text-center text-xs font-bold text-slate-700">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleEditStockPhotoCapture}
                      className="hidden"
                    />
                    <div className="flex items-center gap-1.5 text-emerald-700">
                      <Camera className="w-3.5 h-3.5" />
                      <span>Change Photo</span>
                    </div>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Item Name</label>
                <input
                  type="text"
                  required
                  value={editStockName}
                  onChange={(e) => setEditStockName(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={editStockCat}
                    onChange={(e) => setEditStockCat(e.target.value as StockCategory)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                  >
                    <option value="Vegetables">Vegetables</option>
                    <option value="Meat">Meat</option>
                    <option value="Dairy">Dairy</option>
                    <option value="Grains">Grains</option>
                    <option value="Spices">Spices</option>
                    <option value="Others">Others</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Unit</label>
                  <input
                    type="text"
                    value={editStockUnit}
                    onChange={(e) => setEditStockUnit(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Stock Level</label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={editStockQty}
                    onChange={(e) => setEditStockQty(Number(e.target.value))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Alert Level</label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={editStockAlert}
                    onChange={(e) => setEditStockAlert(Number(e.target.value))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Unit Price (₹)</label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={editStockUnitPrice}
                    onChange={(e) => setEditStockUnitPrice(Number(e.target.value))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-2 pt-2 border-t border-slate-100">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setStockToEdit(null)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                className="flex-1"
                onClick={() => {
                  if (editStockName.trim()) {
                    updateStockItem(stockToEdit.id, {
                      name: editStockName.trim(),
                      category: editStockCat,
                      quantity: editStockQty,
                      unit: editStockUnit.trim() || 'unit',
                      alertLevel: editStockAlert,
                      unitPrice: editStockUnitPrice,
                      image: editStockPhoto || stockToEdit.image,
                    });
                    addToast({
                      title: 'Ingredient Updated',
                      message: `${editStockName} details saved.`,
                      type: 'success',
                    });
                    setStockToEdit(null);
                  }
                }}
              >
                Save Changes
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: DELETE STOCK ITEM CONFIRMATION ================= */}
      {stockToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="text-center">
              <h3 className="text-base font-bold text-slate-900">Delete Ingredient?</h3>
              <p className="text-xs text-slate-500 mt-1">
                Are you sure you want to delete <strong className="text-slate-900">{stockToDelete.name}</strong> ({stockToDelete.quantity} {stockToDelete.unit}) from kitchen stock?
              </p>
            </div>
            <div className="flex gap-2 pt-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setStockToDelete(null)}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                className="flex-1"
                onClick={() => {
                  deleteStockItem(stockToDelete.id);
                  addToast({
                    title: 'Ingredient Deleted',
                    message: `${stockToDelete.name} was removed from stock.`,
                    type: 'info',
                  });
                  setStockToDelete(null);
                }}
              >
                Delete Stock
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: EDIT STAFF ================= */}
      {staffToEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Edit Staff Member</h3>
              <button
                type="button"
                onClick={() => setStaffToEdit(null)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={editStaffName}
                  onChange={(e) => setEditStaffName(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Role</label>
                <select
                  value={editStaffRole}
                  onChange={(e) => setEditStaffRole(e.target.value as UserRole)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs capitalize font-bold text-slate-900"
                >
                  <option value="waiter">Waiter</option>
                  <option value="kitchen">Kitchen Manager</option>
                  <option value="cashier">Cashier</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Employee ID</label>
                <input
                  type="text"
                  required
                  value={editStaffId}
                  onChange={(e) => setEditStaffId(e.target.value.toUpperCase())}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                <input
                  type="text"
                  required
                  value={editStaffPassword}
                  onChange={(e) => setEditStaffPassword(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
                <input
                  type="tel"
                  value={editStaffPhone}
                  onChange={(e) => setEditStaffPhone(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900"
                />
              </div>

              {/* Photo of Staff - Upload or Change */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Staff Photo (Upload or Change)
                </label>
                <div className="flex items-center gap-3">
                  {editStaffAvatar ? (
                    <img
                      src={editStaffAvatar}
                      alt="Staff preview"
                      className="w-14 h-14 rounded-2xl object-cover border-2 border-emerald-500 shadow-2xs shrink-0"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-2xl bg-slate-100 border-2 border-dashed border-slate-300 flex items-center justify-center text-slate-400 shadow-2xs shrink-0">
                      <Users2 className="w-7 h-7 text-slate-400" />
                    </div>
                  )}
                  <div className="flex-1 space-y-1.5">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer transition-colors border border-slate-200">
                      <Camera className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Upload New Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleEditStaffPhotoUpload}
                        className="hidden"
                      />
                    </label>
                    <input
                      type="text"
                      value={editStaffAvatar}
                      onChange={(e) => setEditStaffAvatar(e.target.value)}
                      placeholder="Or paste image URL"
                      className="w-full p-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px]"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setStaffToEdit(null)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                className="flex-1"
                onClick={() => {
                  if (editStaffName.trim() && editStaffId.trim()) {
                    const trimmedId = editStaffId.trim().toUpperCase();
                    const conflict = staff.find((s) => s.id !== staffToEdit.id && s.employeeId?.toUpperCase() === trimmedId);
                    if (conflict) {
                      addToast({
                        title: 'Duplicate Employee ID',
                        message: `Employee ID "${trimmedId}" is already assigned to ${conflict.name}. Employee IDs must be unique.`,
                        type: 'error',
                      });
                      return;
                    }
                    updateStaff(staffToEdit.id, {
                      name: editStaffName.trim(),
                      role: editStaffRole,
                      employeeId: trimmedId,
                      password: editStaffPassword.trim(),
                      phone: editStaffPhone.trim(),
                      avatar: editStaffAvatar.trim(),
                    });
                    addToast({
                      title: 'Staff Member Updated',
                      message: `${editStaffName} credentials & photo updated.`,
                      type: 'success',
                    });
                    setStaffToEdit(null);
                  }
                }}
              >
                Save Changes
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: DELETE STAFF CONFIRMATION ================= */}
      {staffToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="text-center">
              <h3 className="text-base font-bold text-slate-900">Remove Staff Member?</h3>
              <p className="text-xs text-slate-500 mt-1">
                Are you sure you want to remove <strong className="text-slate-900">{staffToDelete.name}</strong> ({staffToDelete.role}) from staff accounts?
              </p>
            </div>
            <div className="flex gap-2 pt-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setStaffToDelete(null)}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                className="flex-1"
                onClick={() => {
                  deleteStaff(staffToDelete.id);
                  addToast({
                    title: 'Staff Member Removed',
                    message: `${staffToDelete.name} has been removed.`,
                    type: 'info',
                  });
                  setStaffToDelete(null);
                }}
              >
                Remove
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: DELETE MENU ITEM CONFIRMATION ================= */}
      {itemToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-5">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 shrink-0">
                <Trash2 className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-bold text-slate-900">Delete Menu Item?</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  This dish will be permanently deleted and removed from all waiter, cashier, and kitchen screens.
                </p>
              </div>
              <button
                onClick={() => setItemToDelete(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 flex items-center gap-3">
              {itemToDelete.image ? (
                <img
                  src={itemToDelete.image}
                  alt={itemToDelete.name}
                  className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0"
                />
              ) : (
                <div className="w-14 h-14 rounded-xl bg-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                  <UtensilsCrossed className="w-6 h-6" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2.5 h-2.5 rounded-xs border flex items-center justify-center p-0.5 ${
                      itemToDelete.isVeg ? 'border-emerald-600' : 'border-rose-600'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        itemToDelete.isVeg ? 'bg-emerald-600' : 'bg-rose-600'
                      }`}
                    />
                  </span>
                  <h4 className="font-bold text-slate-900 text-sm truncate">{itemToDelete.name}</h4>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">{itemToDelete.category}</p>
                <p className="text-xs font-bold text-emerald-700 mt-1">{formatINR(itemToDelete.price)}</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 bg-amber-50/70 p-3 rounded-2xl border border-amber-200/80">
              ⚡ Real-time sync: Waiters and Cashiers will see this dish disappear immediately across all active devices.
            </p>

            <div className="flex items-center gap-3 pt-1">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setItemToDelete(null)}
              >
                Cancel
              </Button>
              <button
                type="button"
                onClick={() => {
                  deleteMenuItem(itemToDelete.id);
                  setItemToDelete(null);
                }}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-sm transition-colors cursor-pointer flex items-center justify-center gap-2"
              >
                <Trash2 className="w-4 h-4" />
                Delete Dish
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: DELETE TABLE CONFIRMATION ================= */}
      {tableToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-5">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 shrink-0">
                <Trash2 className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-bold text-slate-900">Delete Table?</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Permanently remove {tableToDelete.name} from the floor plan and staff dashboards.
                </p>
              </div>
              <button
                onClick={() => setTableToDelete(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500 font-medium">Table:</span>
                <span className="text-sm font-bold text-slate-900">
                  {tableToDelete.name} (#{tableToDelete.number})
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500 font-medium">Section:</span>
                <span className="text-xs font-semibold text-slate-700">{tableToDelete.section || 'Main Hall'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500 font-medium">Capacity / Shape:</span>
                <span className="text-xs font-semibold text-slate-700">
                  {tableToDelete.capacity || tableToDelete.maxCapacity || 4} Guests • {tableToDelete.shape || 'Standard'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500 font-medium">Current Status:</span>
                <Badge
                  variant={
                    tableToDelete.status === 'Active'
                      ? 'warning'
                      : tableToDelete.status === 'Pending'
                      ? 'info'
                      : 'success'
                  }
                >
                  {tableToDelete.status}
                </Badge>
              </div>
            </div>

            {tableToDelete.status !== 'Empty' && (
              <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200 text-xs text-amber-800 space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  Active Table Warning
                </p>
                <p>
                  This table is currently marked as <strong>{tableToDelete.status}</strong> with {tableToDelete.currentGuests || 0} guests.
                  Deleting will release the table and remove it from all Waiter, Cashier, and Kitchen screens.
                </p>
              </div>
            )}

            <div className="flex items-center gap-3 pt-1">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setTableToDelete(null)}
              >
                Cancel
              </Button>
              <button
                type="button"
                onClick={() => {
                  deleteTable(tableToDelete.id, true);
                  setTableToDelete(null);
                }}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-sm transition-colors cursor-pointer flex items-center justify-center gap-2"
              >
                <Trash2 className="w-4 h-4" />
                {tableToDelete.status !== 'Empty' ? 'Force Delete & Clear' : 'Delete Table'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: DELETE CATEGORY CONFIRMATION ================= */}
      {categoryToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 shrink-0">
                <Trash2 className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <h3 className="text-base font-bold text-slate-900">Remove Menu Category?</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Remove category &ldquo;{categoryToDelete.name}&rdquo;?
                  {categoryToDelete.count > 0 && ` Its ${categoryToDelete.count} dishes will be reassigned to Main Course.`}
                </p>
              </div>
              <button
                onClick={() => setCategoryToDelete(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex items-center gap-3 pt-2">
              <Button variant="outline" className="flex-1" onClick={() => setCategoryToDelete(null)}>
                Cancel
              </Button>
              <button
                type="button"
                onClick={() => {
                  handleDeleteCategory(categoryToDelete.name);
                  setCategoryToDelete(null);
                }}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-bold bg-rose-600 hover:bg-rose-700 text-white transition-colors cursor-pointer flex items-center justify-center gap-2"
              >
                <Trash2 className="w-4 h-4" />
                Remove Category
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: LOG NEW EXPENSE ================= */}
      {showAddExpenseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Log Operating Expense</h3>
              <button
                type="button"
                onClick={() => setShowAddExpenseModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Expense Title / Description</label>
                <input
                  type="text"
                  required
                  value={newExpenseTitle}
                  onChange={(e) => setNewExpenseTitle(e.target.value)}
                  placeholder="e.g. Commercial LPG Gas Cylinders, Electric Bill"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={newExpenseCat}
                    onChange={(e) => setNewExpenseCat(e.target.value as Expense['category'])}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                  >
                    <option value="Kitchen Gas & Fuel">Kitchen Gas & Fuel</option>
                    <option value="Staff Wages">Staff Wages</option>
                    <option value="Rent & Utilities">Rent & Utilities</option>
                    <option value="Maintenance">Maintenance</option>
                    <option value="Marketing">Marketing</option>
                    <option value="Stock / Ingredients">Stock / Ingredients</option>
                    <option value="Miscellaneous">Miscellaneous</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Amount (₹)</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={newExpenseAmount}
                    onChange={(e) => setNewExpenseAmount(Math.max(1, Number(e.target.value)))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-rose-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Mode</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Cash', 'UPI', 'Bank Transfer'] as ('Cash' | 'UPI' | 'Bank Transfer')[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setNewExpenseMode(mode)}
                      className={`p-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        newExpenseMode === mode
                          ? 'bg-slate-900 text-white border-slate-900 shadow-2xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Notes / Bill Reference</label>
                <input
                  type="text"
                  value={newExpenseNotes}
                  onChange={(e) => setNewExpenseNotes(e.target.value)}
                  placeholder="e.g. Paid to HP Gas vendor (Inv #504)"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2 border-t border-slate-100">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setShowAddExpenseModal(false)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                className="flex-1"
                onClick={() => {
                  if (newExpenseTitle.trim() && newExpenseAmount > 0) {
                    addExpense({
                      title: newExpenseTitle.trim(),
                      category: newExpenseCat,
                      amount: newExpenseAmount,
                      paymentMode: newExpenseMode,
                      recordedBy: currentUser?.name || 'Admin Manager',
                      notes: newExpenseNotes.trim() || undefined,
                      date: new Date().toISOString(),
                    });
                    addToast({
                      title: 'Expense Logged',
                      message: `${formatINR(newExpenseAmount)} logged under ${newExpenseCat}.`,
                      type: 'success',
                    });
                    setNewExpenseTitle('');
                    setNewExpenseAmount(1200);
                    setNewExpenseNotes('');
                    setShowAddExpenseModal(false);
                  }
                }}
              >
                Save Expense
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: DELETE EXPENSE CONFIRMATION ================= */}
      {expenseToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="text-center">
              <h3 className="text-base font-bold text-slate-900">Delete Expense?</h3>
              <p className="text-xs text-slate-500 mt-1">
                Delete <strong className="text-slate-900">{expenseToDelete.title}</strong> ({formatINR(expenseToDelete.amount)}) from financial records?
              </p>
            </div>
            <div className="flex gap-2 pt-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setExpenseToDelete(null)}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                className="flex-1"
                onClick={() => {
                  deleteExpense(expenseToDelete.id);
                  addToast({
                    title: 'Expense Deleted',
                    message: 'Expense record removed.',
                    type: 'info',
                  });
                  setExpenseToDelete(null);
                }}
              >
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: VIEW ITEMISED BILL DETAILS ================= */}
      {viewingBill && (() => {
        const billOrders = orders.filter((o) => (viewingBill.orderIds || []).includes(o.id) || o.billId === viewingBill.id);
        const allBillItems = billOrders.flatMap((o) => o.items || []);

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
              <div className="text-center pb-3 border-b border-dashed border-slate-200">
                <span className="text-emerald-700 font-black text-sm uppercase tracking-widest block">
                  {settings.restaurantName}
                </span>
                <p className="text-[11px] text-slate-400">{settings.tagline}</p>
                <div className="mt-2 inline-flex items-center gap-2 bg-slate-50 px-3 py-1 rounded-full border border-slate-200 text-xs font-mono font-bold text-slate-800">
                  <span>BILL-{viewingBill.id.slice(-5)}</span>
                  <span>•</span>
                  <span>{viewingBill.tableName}</span>
                </div>
              </div>

              <div className="text-xs space-y-1 text-slate-500">
                <div className="flex justify-between">
                  <span>Date & Time:</span>
                  <span className="font-semibold text-slate-800">
                    {new Date(viewingBill.paidAt || new Date()).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}{' '}
                    {formatTimeFromIso(viewingBill.paidAt || new Date().toISOString())}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Customer:</span>
                  <span className="font-semibold text-slate-800">{viewingBill.customerName || 'Dine-in Guest'}</span>
                </div>
                <div className="flex justify-between">
                  <span>Payment Mode:</span>
                  <span className="font-bold text-emerald-700">{viewingBill.paymentMode || 'Cash'}</span>
                </div>
                <div className="flex justify-between">
                  <span>Settled by Cashier:</span>
                  <span className="font-semibold text-slate-800">{viewingBill.cashierName || 'Counter Staff'}</span>
                </div>
              </div>

              {/* Bill Line Items */}
              <div className="py-2 border-t border-b border-slate-100">
                <h5 className="font-bold text-slate-900 text-xs mb-2">Itemized Order Summary</h5>
                {allBillItems.length > 0 ? (
                  <div className="space-y-1.5 text-xs divide-y divide-slate-50">
                    {allBillItems.map((it, idx) => (
                      <div key={idx} className="flex justify-between pt-1 text-slate-700">
                        <span>{it.quantity}x {it.name}</span>
                        <span className="font-bold text-slate-900">{formatINR(it.price * it.quantity)}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic">Dishes settled in this order batch.</p>
                )}
              </div>

              {/* Price Calculations */}
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-bold text-slate-900">{formatINR(viewingBill.subtotal)}</span>
                </div>

                {viewingBill.discountAmount > 0 ? (
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Discount</span>
                    <span>-{formatINR(viewingBill.discountAmount)}</span>
                  </div>
                ) : null}
                <div className="flex justify-between text-base font-black text-slate-900 pt-2 border-t border-slate-200">
                  <span>Total Paid</span>
                  <span className="text-emerald-700">{formatINR(viewingBill.total)}</span>
                </div>
              </div>

              <Button
                variant="outline"
                className="w-full"
                onClick={() => setViewingBill(null)}
              >
                Close Bill Details
              </Button>
            </div>
          </div>
        );
      })()}

      {/* ================= MODAL: RESET DEMO DATA CONFIRMATION ================= */}
      {showResetConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="text-center">
              <h3 className="text-base font-bold text-slate-900">Reset to Clean Slate?</h3>
              <p className="text-xs text-slate-500 mt-1">
                This will clear all orders, bills, tables, and stock items so you can start fresh.
              </p>
            </div>
            <div className="flex gap-2 pt-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setShowResetConfirmModal(false)}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                className="flex-1"
                onClick={() => {
                  resetDemoData();
                  addToast({
                    title: 'Database Reset',
                    message: 'All restaurant data reset to a clean state.',
                    type: 'info',
                  });
                  setShowResetConfirmModal(false);
                }}
              >
                Confirm Reset
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: INSPECT ORDER DETAILS DRAWER ================= */}
      {inspectOrder && (() => {
        const total = inspectOrder.items.reduce((s, i) => s + i.price * i.quantity, 0);
        const associatedBill = bills.find((b) => (b.orderIds || []).includes(inspectOrder.id) || b.id === inspectOrder.billId);
        const isPaid = associatedBill?.status === 'Paid';

        // Cooking duration calculation
        let cookingTimeStr = 'In Queue';
        if (inspectOrder.readyAt && inspectOrder.createdAt) {
          const diff = Math.max(1, Math.round((new Date(inspectOrder.readyAt).getTime() - new Date(inspectOrder.createdAt).getTime()) / 60000));
          cookingTimeStr = diff >= 60 ? `${Math.floor(diff/60)}h ${diff%60}m` : `${diff} mins`;
        } else if (inspectOrder.status === 'Preparing' && inspectOrder.createdAt) {
          const diff = Math.max(1, Math.round((Date.now() - new Date(inspectOrder.createdAt).getTime()) / 60000));
          cookingTimeStr = `${diff} mins (Cooking)`;
        } else if (inspectOrder.status === 'Ready' || inspectOrder.status === 'Delivered') {
          const est = Math.min(25, Math.max(8, (inspectOrder.items || []).length * 4));
          cookingTimeStr = `${est} mins`;
        }

        // Delivery duration calculation
        let deliveryTimeStr = '-';
        if (inspectOrder.deliveredAt && inspectOrder.readyAt) {
          const diff = Math.max(1, Math.round((new Date(inspectOrder.deliveredAt).getTime() - new Date(inspectOrder.readyAt).getTime()) / 60000));
          deliveryTimeStr = `${diff} mins`;
        } else if (inspectOrder.status === 'Delivered') {
          deliveryTimeStr = '3 mins';
        } else if (inspectOrder.status === 'Ready') {
          deliveryTimeStr = 'Ready for Pickup';
        }

        const handleSendWhatsApp = () => {
          const phone = (inspectOrder.customerPhone || associatedBill?.customerPhone || '').replace(/\D/g, '');
          const itemsText = inspectOrder.items.map((i) => `• ${i.quantity}x ${i.name} - Rs. ${i.price * i.quantity}`).join('%0A');
          const msg = `*${encodeURIComponent(settings.restaurantName || 'Restaurant')} - Order %23${inspectOrder.orderNumber}*%0A` +
            `*Table:* ${encodeURIComponent(inspectOrder.tableName)}%0A` +
            `*Server:* ${encodeURIComponent(inspectOrder.createdBy || 'Server')}%0A` +
            `*Date:* ${encodeURIComponent(formatDate(new Date(inspectOrder.createdAt)))} ${encodeURIComponent(formatTimeFromIso(inspectOrder.createdAt))}%0A%0A` +
            `*Items:*%0A${itemsText}%0A%0A` +
            `*Total Amount:* Rs. ${total}%0A` +
            `*Status:* ${isPaid ? 'PAID' : inspectOrder.status}%0A%0A` +
            `Thank you for dining with us!`;

          const waUrl = phone ? `https://wa.me/${phone.length === 10 ? '91' + phone : phone}?text=${msg}` : `https://wa.me/?text=${msg}`;
          window.open(waUrl, '_blank');
        };

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-black text-slate-900 font-mono">
                      Order #{inspectOrder.orderNumber}
                    </h3>
                    {isPaid && (
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                        PAID BILL
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 font-semibold">
                    {inspectOrder.tableName} • Placed {formatTimeFromIso(inspectOrder.createdAt)}
                  </p>
                </div>
                <button
                  onClick={() => setInspectOrder(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Server & Customer Info Card */}
              <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-semibold">Server / Waiter:</span>
                  <span className="font-bold text-slate-900">{inspectOrder.createdBy || 'Floor Staff'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-semibold">Customer:</span>
                  <span className="font-bold text-slate-900">{inspectOrder.customerName || 'Walk-in Customer'}</span>
                </div>
                {inspectOrder.customerPhone && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-semibold">Customer Phone:</span>
                    <span className="font-bold font-mono text-emerald-700">{inspectOrder.customerPhone}</span>
                  </div>
                )}
                <div className="flex items-center justify-between pt-1 border-t border-slate-200/60">
                  <span className="text-slate-500 font-semibold">Cooking Duration:</span>
                  <span className="font-bold font-mono text-blue-700">{cookingTimeStr}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-semibold">Delivery Time:</span>
                  <span className="font-bold font-mono text-emerald-700">{deliveryTimeStr}</span>
                </div>
                {associatedBill && (
                  <div className="flex items-center justify-between pt-1 border-t border-slate-200/60">
                    <span className="text-slate-500 font-semibold">Bill Reference:</span>
                    <span className="font-bold font-mono text-slate-900">
                      {associatedBill.id.slice(-8).toUpperCase()} ({associatedBill.paymentMode || 'Counter'})
                    </span>
                  </div>
                )}
              </div>

              {/* Items Summary with Per-Item Cooking & Delivery Times */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Ordered Items &amp; Item Timing ({inspectOrder.items.length})
                  </h4>
                  <span className="text-[10px] text-slate-400 font-semibold">Live kitchen tracking</span>
                </div>

                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {inspectOrder.items.map((it, idx) => {
                    const itemStatus = it.status || inspectOrder.status;
                    const itPlaced = it.placedAt || inspectOrder.createdAt;
                    const itCookStart = it.cookingStartedAt || inspectOrder.cookingStartedAt || (itemStatus === 'Preparing' || itemStatus === 'Ready' || itemStatus === 'Delivered' ? itPlaced : undefined);
                    const itReady = it.readyAt || (itemStatus === 'Ready' || itemStatus === 'Delivered' ? inspectOrder.readyAt : undefined);
                    const itDelivered = it.deliveredAt || (itemStatus === 'Delivered' ? inspectOrder.deliveredAt : undefined);

                    // Item cooking duration
                    let itemCookTime = 'In Queue';
                    if (itReady && itPlaced) {
                      const diff = Math.max(1, Math.round((new Date(itReady).getTime() - new Date(itPlaced).getTime()) / 60000));
                      itemCookTime = diff >= 60 ? `${Math.floor(diff / 60)}h ${diff % 60}m` : `${diff} mins`;
                    } else if (itemStatus === 'Preparing' && itPlaced) {
                      const diff = Math.max(1, Math.round((Date.now() - new Date(itCookStart || itPlaced).getTime()) / 60000));
                      itemCookTime = `${diff} mins (Cooking)`;
                    } else if (itemStatus === 'Ready' || itemStatus === 'Delivered') {
                      itemCookTime = '8 mins';
                    }

                    // Item delivery duration
                    let itemDeliveryTime = '-';
                    if (itDelivered && itReady) {
                      const diff = Math.max(1, Math.round((new Date(itDelivered).getTime() - new Date(itReady).getTime()) / 60000));
                      itemDeliveryTime = `${diff} mins`;
                    } else if (itemStatus === 'Delivered') {
                      itemDeliveryTime = '3 mins';
                    } else if (itemStatus === 'Ready') {
                      itemDeliveryTime = 'Ready for Waiter';
                    }

                    return (
                      <div
                        key={idx}
                        className="p-3 bg-white border border-slate-200/90 rounded-2xl shadow-2xs space-y-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="w-5 h-5 rounded-md bg-slate-900 text-white font-black text-[10px] flex items-center justify-center shrink-0">
                                {it.quantity}×
                              </span>
                              <span className="font-bold text-slate-900 text-xs truncate">
                                {it.name}
                              </span>
                              {it.round && (
                                <span className="text-[9px] font-black px-1.5 py-0.2 rounded-md bg-purple-100 text-purple-800 border border-purple-200">
                                  Round {it.round}
                                </span>
                              )}
                            </div>
                            {it.variant && it.variant !== 'Regular' && (
                              <span className="text-[10px] text-slate-400 block ml-6">
                                {it.variant}
                              </span>
                            )}
                          </div>

                          <div className="text-right shrink-0">
                            <span className="font-black font-mono text-slate-900 text-xs block">
                              {formatINR(it.price * it.quantity)}
                            </span>
                            <span
                              className={`text-[9px] font-black px-1.5 py-0.5 rounded-md uppercase tracking-wider inline-block mt-0.5 ${
                                itemStatus === 'Ready'
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                  : itemStatus === 'Preparing'
                                  ? 'bg-blue-100 text-blue-800 border border-blue-300'
                                  : itemStatus === 'Delivered'
                                  ? 'bg-slate-100 text-slate-700 border border-slate-300'
                                  : 'bg-amber-100 text-amber-900 border border-amber-300'
                              }`}
                            >
                              {itemStatus === 'Preparing' ? 'Cooking' : itemStatus}
                            </span>
                          </div>
                        </div>

                        {/* Item-level Timestamps & Duration details */}
                        <div className="pt-1.5 border-t border-slate-100 grid grid-cols-2 gap-2 text-[10px]">
                          <div className="bg-blue-50/70 p-1.5 rounded-lg border border-blue-100 flex items-center justify-between">
                            <span className="text-blue-700 font-semibold">🍳 Cook Time:</span>
                            <span className="font-black font-mono text-blue-900">{itemCookTime}</span>
                          </div>
                          <div className="bg-emerald-50/70 p-1.5 rounded-lg border border-emerald-100 flex items-center justify-between">
                            <span className="text-emerald-700 font-semibold">🛵 Delivery:</span>
                            <span className="font-black font-mono text-emerald-900">{itemDeliveryTime}</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-[9px] text-slate-400 font-mono px-0.5">
                          <span>Placed: {formatTimeFromIso(itPlaced)}</span>
                          {itReady && <span>Ready: {formatTimeFromIso(itReady)}</span>}
                          {itDelivered && <span>Served: {formatTimeFromIso(itDelivered)}</span>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {inspectOrder.instructions && (
                <div className="bg-amber-50 border border-amber-200 p-3 rounded-xl text-xs text-amber-900">
                  <strong className="block text-amber-800 mb-0.5">Special Instructions:</strong>
                  {inspectOrder.instructions}
                </div>
              )}

              {/* Total Summary */}
              <div className="flex justify-between items-center pt-2 border-t border-slate-100 text-sm font-black">
                <span className="text-slate-800">Order Total</span>
                <span className="text-emerald-700 text-base font-mono">
                  {formatINR(total)}
                </span>
              </div>

              {/* Actions: Download Bill, WhatsApp, Close */}
              <div className="grid grid-cols-2 gap-2 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSendWhatsApp}
                  leftIcon={<MessageCircle className="w-4 h-4 text-emerald-600" />}
                >
                  Send WhatsApp
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDownloadSingleOrderBill(inspectOrder)}
                  leftIcon={<Download className="w-4 h-4 text-emerald-600" />}
                >
                  Download Bill (PDF)
                </Button>
              </div>

              <Button variant="primary" className="w-full" onClick={() => setInspectOrder(null)}>
                Done &amp; Close
              </Button>
            </div>
          </div>
        );
      })()}

      {/* ================= MODAL: ADD MENU ITEM ================= */}
      {showAddMenuModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-base font-bold text-slate-900">Add Menu Dish (Admin Only)</h3>

            <div className="space-y-3">
              {/* Photo Upload / Camera for Dish */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Dish Photo (Camera or Upload)
                </label>
                <div className="flex items-center gap-3">
                  {newMenuImage ? (
                    <div className="relative w-16 h-16 rounded-2xl overflow-hidden border-2 border-emerald-500 shrink-0">
                      <img
                        src={newMenuImage}
                        alt="Dish preview"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : null}

                  <label className="flex-1 flex flex-col items-center justify-center p-3 bg-slate-50 border-2 border-dashed border-slate-300 rounded-2xl hover:bg-emerald-50/50 hover:border-emerald-400 cursor-pointer transition-colors text-center">
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handleMenuPhotoCapture}
                      className="hidden"
                    />
                    <div className="flex items-center gap-2 text-emerald-700 font-bold text-xs">
                      <Camera className="w-4 h-4" />
                      <span>Take Photo / Upload</span>
                    </div>
                    <span className="text-[10px] text-slate-400 mt-0.5">
                      Will be displayed to waiters on ordering screens
                    </span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Dish Name</label>
                <input
                  type="text"
                  required
                  value={newMenuName}
                  onChange={(e) => setNewMenuName(e.target.value)}
                  placeholder="e.g. Garlic Naan, Butter Chicken, Paneer Tikka"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={newMenuCat}
                    onChange={(e) => setNewMenuCat(e.target.value as MenuCategory)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                  >
                    {configuredCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Price (₹)</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={newMenuPrice}
                    onChange={(e) => setNewMenuPrice(Number(e.target.value))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  checked={newMenuVeg}
                  onChange={(e) => setNewMenuVeg(e.target.checked)}
                  id="vegToggle"
                  className="w-4 h-4 accent-emerald-600 rounded"
                />
                <label htmlFor="vegToggle" className="text-xs font-semibold text-slate-700 cursor-pointer">
                  Vegetarian Dish
                </label>
              </div>
            </div>

            <div className="flex gap-2 pt-2 border-t border-slate-100">
              <Button variant="outline" className="flex-1" onClick={() => setShowAddMenuModal(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                className="flex-1"
                onClick={() => {
                  if (newMenuName.trim()) {
                    addMenuItem({
                      name: newMenuName.trim(),
                      category: newMenuCat,
                      price: newMenuPrice,
                      image: newMenuImage,
                      isVeg: newMenuVeg,
                      available: true,
                    });
                    addToast({
                      title: 'Dish Added',
                      message: `${newMenuName} added with image. It will show immediately to waiters.`,
                      type: 'success',
                    });
                    setNewMenuName('');
                    setShowAddMenuModal(false);
                  }
                }}
              >
                Save Dish
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: EDIT MENU ITEM ================= */}
      {editingMenuItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Edit className="w-4 h-4 text-emerald-600" />
                <span>Edit Dish: {editingMenuItem.name}</span>
              </h3>
              <button
                onClick={() => setEditingMenuItem(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              {/* Photo Upload for Dish */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Dish Photo (Camera or Upload)
                </label>
                <div className="flex items-center gap-3">
                  {editMenuImage ? (
                    <div className="relative w-16 h-16 rounded-2xl overflow-hidden border-2 border-emerald-500 shrink-0">
                      <img
                        src={editMenuImage}
                        alt="Dish preview"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : null}

                  <label className="flex-1 flex flex-col items-center justify-center p-3 bg-slate-50 border-2 border-dashed border-slate-300 rounded-2xl hover:bg-emerald-50/50 hover:border-emerald-400 cursor-pointer transition-colors text-center">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleEditMenuPhotoCapture}
                      className="hidden"
                    />
                    <div className="flex items-center gap-2 text-emerald-700 font-bold text-xs">
                      <Camera className="w-4 h-4" />
                      <span>Change Photo</span>
                    </div>
                    <span className="text-[10px] text-slate-400 mt-0.5">
                      Tap to select or take photo
                    </span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Dish Name</label>
                <input
                  type="text"
                  required
                  value={editMenuName}
                  onChange={(e) => setEditMenuName(e.target.value)}
                  placeholder="e.g. Butter Chicken"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-emerald-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={editMenuCat}
                    onChange={(e) => setEditMenuCat(e.target.value as MenuCategory)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-emerald-600"
                  >
                    {Array.from(new Set([...configuredCategories, editMenuCat])).map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Price (₹)</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={editMenuPrice}
                    onChange={(e) => setEditMenuPrice(Number(e.target.value))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Portion / Variant</label>
                  <input
                    type="text"
                    value={editMenuVariant}
                    onChange={(e) => setEditMenuVariant(e.target.value)}
                    placeholder="Regular, Half, 2 Pcs..."
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Dietary Type</label>
                  <div className="flex items-center gap-2 pt-2">
                    <input
                      type="checkbox"
                      checked={editMenuVeg}
                      onChange={(e) => setEditMenuVeg(e.target.checked)}
                      id="editVegToggle"
                      className="w-4 h-4 accent-emerald-600 rounded"
                    />
                    <label htmlFor="editVegToggle" className="text-xs font-semibold text-slate-700 cursor-pointer">
                      {editMenuVeg ? 'Pure Veg' : 'Non-Veg'}
                    </label>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description (Optional)</label>
                <textarea
                  rows={2}
                  value={editMenuDesc}
                  onChange={(e) => setEditMenuDesc(e.target.value)}
                  placeholder="Short appetizing description..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-emerald-600"
                />
              </div>

              <div className="flex items-center gap-2 pt-1 border-t border-slate-100">
                <input
                  type="checkbox"
                  checked={editMenuAvailable}
                  onChange={(e) => setEditMenuAvailable(e.target.checked)}
                  id="editAvailToggle"
                  className="w-4 h-4 accent-emerald-600 rounded"
                />
                <label htmlFor="editAvailToggle" className="text-xs font-bold text-slate-800 cursor-pointer">
                  Available in Menu (Active for Ordering)
                </label>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  const itm = editingMenuItem;
                  setEditingMenuItem(null);
                  setItemToDelete(itm);
                }}
                className="px-3 py-2 text-xs font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                Delete Dish
              </button>
              <div className="flex items-center gap-2">
                <Button variant="outline" onClick={() => setEditingMenuItem(null)}>
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  onClick={() => {
                    if (editMenuName.trim()) {
                      updateMenuItem(editingMenuItem.id, {
                        name: editMenuName.trim(),
                        category: editMenuCat,
                        price: Number(editMenuPrice) || 0,
                        isVeg: editMenuVeg,
                        available: editMenuAvailable,
                        description: editMenuDesc.trim() || undefined,
                        variant: editMenuVariant.trim() || undefined,
                        image: editMenuImage,
                      });
                      addToast({
                        title: 'Dish Updated',
                        message: `${editMenuName} details updated successfully.`,
                        type: 'success',
                      });
                      setEditingMenuItem(null);
                    }
                  }}
                >
                  Save Changes
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: RECORD STOCK CONSUMPTION / USAGE ================= */}
      {showConsumeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <UtensilsCrossed className="w-4 h-4 text-amber-600" />
                <span>Record Stock Consumption / Usage</span>
              </h3>
              <button
                onClick={() => setShowConsumeModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              {/* Ingredient Selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Select Kitchen Ingredient
                </label>
                <select
                  value={consumeStockItemId}
                  onChange={(e) => setConsumeStockItemId(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-emerald-600"
                >
                  {stock.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.category}) — Current: {s.quantity} {s.unit}
                    </option>
                  ))}
                </select>
              </div>

              {/* Quantity Used */}
              <div>
                {(() => {
                  const sel = stock.find((s) => s.id === consumeStockItemId) || stock[0];
                  return (
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-semibold text-slate-700">
                          Quantity Used / Consumed
                        </label>
                        {sel && (
                          <span className="text-[11px] font-bold text-slate-500">
                            Available: <strong className="text-slate-900">{sel.quantity} {sel.unit}</strong>
                          </span>
                        )}
                      </div>
                      <div className="relative">
                        <input
                          type="number"
                          step="any"
                          min={0.1}
                          required
                          value={consumeQty}
                          onChange={(e) => setConsumeQty(Number(e.target.value))}
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-emerald-600"
                          placeholder="e.g. 5"
                        />
                        <span className="absolute right-3 top-2.5 text-xs font-bold text-slate-500 pointer-events-none">
                          {sel?.unit || 'unit'}
                        </span>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Reason for Consumption */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Consumption Reason / Usage Type
                </label>
                <select
                  value={consumeReason}
                  onChange={(e) => setConsumeReason(e.target.value as ConsumptionReason)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-emerald-600"
                >
                  <option value="Kitchen Cooking">Kitchen Cooking (Daily menu preparation)</option>
                  <option value="Prep & Wastage">Prep &amp; Wastage (Peeling, cutting loss)</option>
                  <option value="Staff Meal">Staff Meal (Employee breakfast / lunch / dinner)</option>
                  <option value="Spoilage / Expired">Spoilage / Expired (Damaged or expired)</option>
                  <option value="Customer Tasting">Customer Tasting / Complimentary item</option>
                  <option value="Inventory Audit">Inventory Audit Correction</option>
                  <option value="Other">Other Usage</option>
                </select>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Batch Notes / Comments (Optional)
                </label>
                <input
                  type="text"
                  value={consumeNotes}
                  onChange={(e) => setConsumeNotes(e.target.value)}
                  placeholder="e.g. Lunch biryani batch, paneer gravy..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-emerald-600"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2 border-t border-slate-100">
              <Button variant="outline" className="flex-1" onClick={() => setShowConsumeModal(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                className="flex-1 bg-amber-600 hover:bg-amber-500"
                onClick={() => {
                  if (!consumeStockItemId) return;
                  const ok = recordStockConsumption(
                    consumeStockItemId,
                    Number(consumeQty) || 1,
                    consumeReason,
                    consumeNotes.trim()
                  );
                  if (ok) {
                    setShowConsumeModal(false);
                  }
                }}
              >
                Deduct &amp; Log Usage
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: ADD STAFF ================= */}
      {showAddStaffModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Add Staff Member</h3>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={newStaffName}
                  onChange={(e) => setNewStaffName(e.target.value)}
                  placeholder="e.g. Amit Kumar"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Role</label>
                <select
                  value={newStaffRole}
                  onChange={(e) => setNewStaffRole(e.target.value as UserRole)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs capitalize"
                >
                  <option value="waiter">Waiter</option>
                  <option value="kitchen">Kitchen Manager</option>
                  <option value="cashier">Cashier</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Employee ID (for login)
                </label>
                <input
                  type="text"
                  required
                  value={newStaffId}
                  onChange={(e) => setNewStaffId(e.target.value.toUpperCase())}
                  placeholder="e.g. EMP-501"
                  className={`w-full p-2.5 bg-slate-50 border rounded-xl text-xs font-mono uppercase font-bold text-slate-900 ${
                    staff.some((s) => s.employeeId?.toUpperCase() === newStaffId.trim().toUpperCase())
                      ? 'border-rose-400 ring-1 ring-rose-400 bg-rose-50/30'
                      : 'border-slate-200'
                  }`}
                />
                {newStaffId.trim() && staff.some((s) => s.employeeId?.toUpperCase() === newStaffId.trim().toUpperCase()) && (
                  <p className="text-[11px] text-rose-600 font-semibold mt-1">
                    ⚠️ Employee ID already registered. Each staff member must have a unique Employee ID.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Login Password
                </label>
                <input
                  type="text"
                  required
                  value={newStaffPassword}
                  onChange={(e) => setNewStaffPassword(e.target.value)}
                  placeholder="e.g. password123"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={newStaffPhone}
                  onChange={(e) => setNewStaffPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>

              {/* Photo of Staff - Upload or Empty Icon */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Staff Photo (Camera or Upload)
                </label>
                <div className="flex items-center gap-3">
                  {newStaffAvatar ? (
                    <img
                      src={newStaffAvatar}
                      alt="Staff preview"
                      className="w-14 h-14 rounded-2xl object-cover border-2 border-emerald-500 shadow-2xs shrink-0"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-2xl bg-slate-100 border-2 border-dashed border-slate-300 flex items-center justify-center text-slate-400 shadow-2xs shrink-0">
                      <Users2 className="w-7 h-7 text-slate-400" />
                    </div>
                  )}
                  <div className="flex-1 space-y-1.5">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer transition-colors border border-slate-200">
                      <Camera className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Upload Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleNewStaffPhotoUpload}
                        className="hidden"
                      />
                    </label>
                    <input
                      type="text"
                      value={newStaffAvatar}
                      onChange={(e) => setNewStaffAvatar(e.target.value)}
                      placeholder="Or paste image URL (optional)"
                      className="w-full p-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px]"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <Button variant="outline" className="flex-1" onClick={() => setShowAddStaffModal(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                className="flex-1"
                onClick={() => {
                  if (!newStaffName.trim()) {
                    addToast({ title: 'Name Required', message: 'Please enter staff member name.', type: 'error' });
                    return;
                  }
                  if (!newStaffId.trim()) {
                    addToast({ title: 'Employee ID Required', message: 'Please enter an Employee ID.', type: 'error' });
                    return;
                  }
                  const empId = newStaffId.trim().toUpperCase();
                  const duplicate = staff.find((s) => s.employeeId?.toUpperCase() === empId);
                  if (duplicate) {
                    addToast({
                      title: 'Duplicate Employee ID',
                      message: `Employee ID "${empId}" is already registered to ${duplicate.name}. Employee IDs must be unique.`,
                      type: 'error',
                    });
                    return;
                  }
                  addStaff({
                    name: newStaffName.trim(),
                    role: newStaffRole,
                    employeeId: empId,
                    password: newStaffPassword.trim() || 'password123',
                    phone: newStaffPhone.trim() || '+91 98000 00000',
                    active: true,
                    avatar: newStaffAvatar.trim(),
                  });
                  setNewStaffName('');
                  setNewStaffId('');
                  setNewStaffPassword('password123');
                  setNewStaffPhone('');
                  setNewStaffAvatar('');
                  setShowAddStaffModal(false);
                }}
              >
                Create Staff
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: ADD STOCK ================= */}
      {showAddStockModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-base font-bold text-slate-900">Add Stock Item (Inventory)</h3>

            <div className="space-y-3">
              {/* Photo of Stock - Camera or Upload */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Photo of Stock (Camera or Upload)
                </label>
                <div className="flex items-center gap-3">
                  {newStockPhoto ? (
                    <div className="relative w-16 h-16 rounded-2xl overflow-hidden border-2 border-emerald-500 shrink-0">
                      <img
                        src={newStockPhoto}
                        alt="Captured stock"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : null}

                  <label className="flex-1 flex flex-col items-center justify-center p-3 bg-slate-50 border-2 border-dashed border-slate-300 rounded-2xl hover:bg-emerald-50/50 hover:border-emerald-400 cursor-pointer transition-colors text-center">
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handleStockPhotoCapture}
                      className="hidden"
                    />
                    <div className="flex items-center gap-2 text-emerald-700 font-bold text-xs">
                      <Camera className="w-4 h-4" />
                      <span>Take Photo with Camera</span>
                    </div>
                    <span className="text-[10px] text-slate-400 mt-0.5">
                      Or select image file from device
                    </span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Ingredient / Item Name</label>
                <input
                  type="text"
                  required
                  value={newStockName}
                  onChange={(e) => setNewStockName(e.target.value)}
                  placeholder="e.g. Tomatoes, Basmati Rice, Butter"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={newStockCat}
                    onChange={(e) => setNewStockCat(e.target.value as StockCategory)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                  >
                    <option value="Vegetables">Vegetables</option>
                    <option value="Meat">Meat</option>
                    <option value="Dairy">Dairy</option>
                    <option value="Grains">Grains</option>
                    <option value="Spices">Spices</option>
                    <option value="Others">Others</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Unit of Measurement</label>
                  <select
                    value={newStockUnit}
                    onChange={(e) => setNewStockUnit(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                  >
                    <option value="kg">kg (Kilogram)</option>
                    <option value="liter">liter (Litres)</option>
                    <option value="packet">packet (Packets)</option>
                    <option value="g">g (Gram)</option>
                    <option value="ml">ml (Milliliters)</option>
                    <option value="pcs">pcs (Pieces)</option>
                    <option value="custom">Custom unit...</option>
                  </select>
                </div>
              </div>

              {newStockUnit === 'custom' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Custom Unit Name</label>
                  <input
                    type="text"
                    required
                    value={newStockCustomUnit}
                    onChange={(e) => setNewStockCustomUnit(e.target.value)}
                    placeholder="e.g. cans, crates, boxes"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Quantity ({newStockUnit === 'custom' ? newStockCustomUnit || 'unit' : newStockUnit})
                  </label>
                  <input
                    type="number"
                    min={0.1}
                    step="any"
                    required
                    value={newStockQty}
                    onChange={(e) => setNewStockQty(Number(e.target.value))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Threshold Quantity (Alert Level)
                  </label>
                  <input
                    type="number"
                    min={0.1}
                    step="any"
                    required
                    value={newStockAlert}
                    onChange={(e) => setNewStockAlert(Number(e.target.value))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                  />
                </div>
              </div>

              <div className="mt-3">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Unit Purchase Price (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={newStockUnitPrice}
                  onChange={(e) => setNewStockUnitPrice(Number(e.target.value))}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                  placeholder="0"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2 border-t border-slate-100">
              <Button variant="outline" className="flex-1" onClick={() => setShowAddStockModal(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                className="flex-1"
                onClick={() => {
                  if (newStockName.trim()) {
                    const finalUnit = newStockUnit === 'custom' ? newStockCustomUnit.trim() || 'unit' : newStockUnit;
                    addStockItem({
                      name: newStockName.trim(),
                      category: newStockCat,
                      quantity: newStockQty,
                      unit: finalUnit,
                      alertLevel: newStockAlert,
                      unitPrice: Number(newStockUnitPrice) || 0,
                      image: newStockPhoto || 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=200&q=80',
                    });
                    addToast({
                      title: 'Ingredient Added',
                      message: `${newStockName} (${newStockQty} ${finalUnit}) added to stock with alert threshold ${newStockAlert} ${finalUnit}.`,
                      type: 'success',
                    });
                    setNewStockName('');
                    setNewStockPhoto('');
                    setShowAddStockModal(false);
                  }
                }}
              >
                Save
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: DOWNLOAD MONTHLY & CUSTOM REPORTS ================= */}
      {showMonthlyDownloadModal && (() => {
        // Calculate preview metrics dynamically for the modal selection
        let mPredicateTf: any = 'monthly';
        let mPredStart = customStartDate;
        let mPredEnd = customEndDate;
        let mPredSpec = specificDate;
        let mPredMonth = modalMonth;
        let mPredMonthEnd = '';

        if (modalRangeType === 'fullMonth') {
          mPredicateTf = 'monthly';
          mPredMonth = modalMonth;
          mPredMonthEnd = '';
        } else if (modalRangeType === 'upToDate') {
          mPredicateTf = 'monthly';
          mPredMonth = modalMonth;
          mPredMonthEnd = modalMonthEndDate;
        }

        const previewPredicate = getFilterPredicate(
          mPredicateTf,
          mPredStart,
          mPredEnd,
          mPredSpec,
          mPredMonth,
          mPredMonthEnd
        );

        const pPayments = payments.filter((p) => previewPredicate(p.timestamp));
        const pPaidBills = bills.filter((b) => b.status === 'Paid' && previewPredicate(b.paidAt));
        const pExpenses = expenses.filter((e) => previewPredicate(e.date));
        const pRestocks = restockRecords.filter((r) => previewPredicate(r.timestamp));
        const pCancellations = (cancellations || []).filter((c) => previewPredicate(c.cancelledAt));
        const pDiscounts = pPayments.filter((p) => (Number(p.discountAmount) || 0) > 0);

        const pGrossSales = pPayments.reduce((s, p) => s + p.amount, 0);
        const pTotalDiscounts = pDiscounts.reduce((s, p) => s + (Number(p.discountAmount) || 0), 0);
        const pTotalExpenses =
          pExpenses.reduce((s, e) => s + e.amount, 0) + pRestocks.reduce((s, r) => s + r.totalCost, 0);

        const [y, m] = (modalMonth || new Date().toISOString().slice(0, 7)).split('-');
        const monthObj = new Date(Number(y), Number(m) - 1, 1);
        const monthDisplay = isNaN(monthObj.getTime())
          ? modalMonth
          : monthObj.toLocaleString('en-US', { month: 'long', year: 'numeric' });

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-xl w-full p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-5 animate-in zoom-in-95 my-8">
              {/* Header */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-900">
                      Download Monthly Financial Report
                    </h3>
                    <p className="text-xs text-slate-500 font-medium">
                      Filter by month, specific date range, or month-to-date
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowMonthlyDownloadModal(false)}
                  className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Month Selection & Range Mode */}
              <div className="space-y-3">
                <label className="block text-xs font-bold text-slate-700">
                  1. Select Target Month
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="month"
                    value={modalMonth}
                    onChange={(e) => {
                      setModalMonth(e.target.value);
                      // Adjust month-to-date default
                      if (e.target.value) {
                        setModalMonthEndDate(`${e.target.value}-15`);
                      }
                    }}
                    className="px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const curr = new Date().toISOString().slice(0, 7);
                      setModalMonth(curr);
                      setModalMonthEndDate(new Date().toISOString().slice(0, 10));
                    }}
                    className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold transition-all cursor-pointer"
                  >
                    Current Month
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const d = new Date();
                      d.setMonth(d.getMonth() - 1);
                      const lastM = d.toISOString().slice(0, 7);
                      setModalMonth(lastM);
                      setModalMonthEndDate(`${lastM}-28`);
                    }}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
                  >
                    Previous Month
                  </button>
                </div>

                {/* Range Mode Selector */}
                <div className="pt-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    2. Date Scope within {monthDisplay}
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setModalRangeType('fullMonth')}
                      className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                        modalRangeType === 'fullMonth'
                          ? 'border-emerald-600 bg-emerald-50/80 ring-2 ring-emerald-500/20'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-slate-900">Entire Month</span>
                        {modalRangeType === 'fullMonth' && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        All transactions from 1st to end of {monthDisplay}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setModalRangeType('upToDate')}
                      className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                        modalRangeType === 'upToDate'
                          ? 'border-emerald-600 bg-emerald-50/80 ring-2 ring-emerald-500/20'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-slate-900">From 1st to Specific Date</span>
                        {modalRangeType === 'upToDate' && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Limit records from 1st of month up to selected day
                      </p>
                    </button>
                  </div>

                  {modalRangeType === 'upToDate' && (
                    <div className="mt-3 p-3.5 bg-emerald-50/60 border border-emerald-200 rounded-2xl space-y-1.5 animate-in fade-in">
                      <label className="block text-[11px] font-bold text-emerald-900">
                        Select End Date in {monthDisplay}
                      </label>
                      <input
                        type="date"
                        value={modalMonthEndDate}
                        min={`${modalMonth}-01`}
                        max={`${modalMonth}-31`}
                        onChange={(e) => setModalMonthEndDate(e.target.value)}
                        className="px-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 shadow-2xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                  )}
                </div>

                {/* Report Section */}
                <div className="pt-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    3. Report Type
                  </label>
                  <select
                    value={modalReportType}
                    onChange={(e) => setModalReportType(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  >
                    <option value="summary">Executive Summary &amp; P&amp;L (Bills, Tax, Expenses)</option>
                    <option value="orders">Orders &amp; Kitchen Tickets Ledger</option>
                    <option value="discounts">Customer Discounts &amp; Authorizations Audit</option>
                    <option value="cancellations">Order Cancellations &amp; Voids Audit</option>
                    <option value="expenses">Operating &amp; Stock Expenses (Mark Only)</option>
                  </select>
                </div>

                {/* Live Preview Card */}
                <div className="p-3.5 bg-slate-50 border border-slate-200/90 rounded-2xl space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-600">
                    <span>Scope Preview:</span>
                    <span className="text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md font-black text-[11px]">
                      {modalRangeType === 'fullMonth'
                        ? `${monthDisplay} (Full)`
                        : `${modalMonth}-01 to ${modalMonthEndDate}`}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-1 border-t border-slate-200 text-center">
                    <div className="p-2 bg-white rounded-xl border border-slate-100 shadow-2xs">
                      <div className="text-[10px] text-slate-400 font-bold uppercase">Paid Bills</div>
                      <div className="text-sm font-black text-slate-900 mt-0.5">{pPaidBills.length}</div>
                    </div>
                    <div className="p-2 bg-white rounded-xl border border-slate-100 shadow-2xs">
                      <div className="text-[10px] text-emerald-600 font-bold uppercase">Sales Revenue</div>
                      <div className="text-sm font-black text-emerald-700 mt-0.5">{formatINR(pGrossSales)}</div>
                    </div>
                    <div className="p-2 bg-white rounded-xl border border-slate-100 shadow-2xs">
                      <div className="text-[10px] text-amber-600 font-bold uppercase">Expenses</div>
                      <div className="text-sm font-black text-amber-700 mt-0.5">{formatINR(pTotalExpenses)}</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center gap-2 pt-2 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    // Apply to current screen so user can view live on dashboard
                    setReportsTimeframe('monthly');
                    setSelectedMonth(modalMonth);
                    setMonthEndDate(modalRangeType === 'upToDate' ? modalMonthEndDate : '');
                    setReportsSubTab(modalReportType as any);
                    setShowMonthlyDownloadModal(false);
                    addToast({
                      title: 'Filter Applied to Dashboard',
                      message: `Viewing reports for ${monthDisplay} ${
                        modalRangeType === 'upToDate' ? `(up to ${modalMonthEndDate})` : ''
                      }`,
                      type: 'info',
                    });
                  }}
                  className="w-full sm:flex-1 text-xs font-bold border-slate-300 hover:bg-slate-50"
                >
                  Apply to Dashboard
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    handleExportCSV(modalReportType, {
                      timeframe: 'monthly',
                      month: modalMonth,
                      monthEndDate: modalRangeType === 'upToDate' ? modalMonthEndDate : '',
                    });
                  }}
                  leftIcon={<Download className="w-3.5 h-3.5 text-slate-600" />}
                  className="w-full sm:w-auto text-xs font-bold border-slate-300 hover:bg-slate-50"
                >
                  Export CSV
                </Button>

                <Button
                  type="button"
                  variant="primary"
                  onClick={() => {
                    handleExportPDF(modalReportType, {
                      timeframe: 'monthly',
                      month: modalMonth,
                      monthEndDate: modalRangeType === 'upToDate' ? modalMonthEndDate : '',
                    });
                    setShowMonthlyDownloadModal(false);
                  }}
                  leftIcon={<Download className="w-4 h-4 text-white" />}
                  className="w-full sm:flex-1 text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white shadow-xs"
                >
                  Download PDF Report
                </Button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ================= MODAL: CREATE / EDIT TABLE ================= */}
      {showTableModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <form
            onSubmit={handleSaveTable}
            className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">
                {editingTable ? `Edit ${editingTable.name}` : 'Create New Table'}
              </h3>
              <button
                type="button"
                onClick={() => setShowTableModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Table Number
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={tableNumberInput}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setTableNumberInput(val);
                      if (!editingTable) setTableNameInput(`Table ${val}`);
                    }}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Table Name
                  </label>
                  <input
                    type="text"
                    required
                    value={tableNameInput}
                    onChange={(e) => setTableNameInput(e.target.value)}
                    placeholder="e.g. Table 1, VIP Booth"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                  />
                </div>
              </div>

              {/* Table Shape Selection */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Table Shape & Layout
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'rectangle', label: 'Rectangle' },
                      { id: 'long', label: 'Long Table' },
                      { id: 'square', label: 'Square' },
                      { id: 'round', label: 'Round' },
                      { id: 'booth', label: 'Booth' },
                    ] as { id: TableShape; label: string }[]
                  ).map((sh) => (
                    <button
                      key={sh.id}
                      type="button"
                      onClick={() => setTableShapeInput(sh.id)}
                      className={`py-2 px-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        tableShapeInput === sh.id
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {sh.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Max Guest Limit (Seats)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    required
                    value={tableCapacityInput}
                    onChange={(e) => setTableCapacityInput(Number(e.target.value))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                  />
                  <span className="text-[10px] text-slate-400 block mt-0.5">
                    Waiter cannot seat more than this
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Floor Section
                  </label>
                  <select
                    value={tableSectionInput}
                    onChange={(e) => setTableSectionInput(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                  >
                    <option value="Main Hall">Main Hall</option>
                    <option value="AC Section">AC Section</option>
                    <option value="Family Lounge">Family Lounge</option>
                    <option value="Banquet Hall">Banquet Hall</option>
                    <option value="Balcony">Balcony</option>
                    <option value="Outdoor Terrace">Outdoor Terrace</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
              {editingTable ? (
                <button
                  type="button"
                  onClick={() => {
                    const tbl = editingTable;
                    setShowTableModal(false);
                    setEditingTable(null);
                    setTableToDelete(tbl);
                  }}
                  className="px-3 py-2 text-xs font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete Table
                </button>
              ) : (
                <div />
              )}
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowTableModal(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary">
                  {editingTable ? 'Save Changes' : 'Create Table'}
                </Button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
