import React, { useState, useEffect } from 'react';
import { useRestaurant } from '../../context/RestaurantContext';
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
import {
  MenuItem,
  MenuCategory,
  StockItem,
  StockCategory,
  User,
  UserRole,
  OrderStatus,
  Table,
  TableShape,
  Expense,
  RestockRecord,
  Bill,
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
    addExpense,
    deleteExpense,
    addStaff,
    updateStaff,
    deleteStaff,
    seatGuests,
    freeTable,
    addToast,
    firestoreStatus,
    isCloudConnected,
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
  const occupiedTablesCount = tables.filter((t) => t.status === 'Active' || t.status === 'Pending').length;
  const lowStockCount = stock.filter((s) => s.quantity <= s.alertLevel).length;

  // 7-day Sales Overview data
  const salesChartData = [
    { day: 'Mon', sales: Math.round(totalSales * 0.12) },
    { day: 'Tue', sales: Math.round(totalSales * 0.15) },
    { day: 'Wed', sales: Math.round(totalSales * 0.11) },
    { day: 'Thu', sales: Math.round(totalSales * 0.18) },
    { day: 'Fri', sales: Math.round(totalSales * 0.22) },
    { day: 'Sat', sales: Math.round(totalSales * 0.28) },
    { day: 'Today', sales: totalSales },
  ];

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
  const categoryColors: Record<string, string> = {
    'Main Course': '#16A34A',
    Starters: '#3B82F6',
    Beverages: '#F59E0B',
    Desserts: '#EC4899',
    Breads: '#8B5CF6',
  };
  const categoryDonutData =
    Object.keys(categoryCounts).length > 0
      ? Object.entries(categoryCounts).map(([name, count]) => ({
          name,
          value: totalCatItems > 0 ? Math.round((count / totalCatItems) * 100) : 0,
          color: categoryColors[name] || '#64748B',
        }))
      : [
          { name: 'Main Course', value: 50, color: '#16A34A' },
          { name: 'Starters', value: 25, color: '#3B82F6' },
          { name: 'Beverages', value: 15, color: '#F59E0B' },
          { name: 'Desserts', value: 10, color: '#EC4899' },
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

  // Staff Modals
  const [showAddStaffModal, setShowAddStaffModal] = useState(false);
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<UserRole>('waiter');
  const [newStaffId, setNewStaffId] = useState('EMP-104');
  const [newStaffPassword, setNewStaffPassword] = useState('password123');
  const [newStaffPhone, setNewStaffPhone] = useState('+91 98111 22337');
  const [newStaffAvatar, setNewStaffAvatar] = useState(
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'
  );

  const [staffToEdit, setStaffToEdit] = useState<User | null>(null);
  const [editStaffName, setEditStaffName] = useState('');
  const [editStaffRole, setEditStaffRole] = useState<UserRole>('waiter');
  const [editStaffId, setEditStaffId] = useState('');
  const [editStaffPassword, setEditStaffPassword] = useState('password123');
  const [editStaffPhone, setEditStaffPhone] = useState('');
  const [staffToDelete, setStaffToDelete] = useState<User | null>(null);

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
  const [editStockCat, setEditStockCat] = useState<StockCategory>('Vegetables');
  const [editStockQty, setEditStockQty] = useState<number>(0);
  const [editStockUnit, setEditStockUnit] = useState<string>('kg');
  const [editStockAlert, setEditStockAlert] = useState<number>(5);
  const [editStockUnitPrice, setEditStockUnitPrice] = useState<number>(0);
  const [editStockPhoto, setEditStockPhoto] = useState<string>('');
  const [stockToDelete, setStockToDelete] = useState<StockItem | null>(null);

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

  // Reports Filters
  const [reportsTimeframe, setReportsTimeframe] = useState<'today' | '7days' | 'month' | 'all'>('all');
  const [reportsSubTab, setReportsSubTab] = useState<'summary' | 'orders' | 'expenses'>('summary');
  const [reportsFilterPayment, setReportsFilterPayment] = useState<'All' | 'Cash' | 'UPI'>('All');
  const [reportsSearch, setReportsSearch] = useState('');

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
  const [ordersStatusFilter, setOrdersStatusFilter] = useState<'All' | OrderStatus>('All');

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
    setNewStaffId(`${prefix}${countInRole}`);
    setNewStaffName('');
    setNewStaffPassword('password123');
    setNewStaffPhone('+91 98111 22338');
    setShowAddStaffModal(true);
  };

  const handleOpenEditStaff = (member: User) => {
    setStaffToEdit(member);
    setEditStaffName(member.name);
    setEditStaffRole(member.role);
    setEditStaffId(member.employeeId);
    setEditStaffPassword(member.password || 'password123');
    setEditStaffPhone(member.phone || '+91 ');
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

  // Export to CSV helper
  const handleExportCSV = () => {
    const paidBillsList = bills.filter((b) => b.status === 'Paid');
    const csvHeader = 'Bill ID,Table,Customer Name,Customer Phone,Items Ordered,Subtotal,Discount,Tax (GST),Total Amount,Payment Mode,Cashier,Date & Time\n';
    const csvRows = (paidBillsList.length > 0 ? paidBillsList : bills).map((b) => {
      const bOrders = orders.filter((o) => (b.orderIds || []).includes(o.id) || o.billId === b.id);
      const itemsSummary = bOrders
        .flatMap((o) => (o.items || []).map((i) => `${i.quantity}x ${i.name}`))
        .join('; ');
      return `"${b.id}","${b.tableName}","${b.customerName || 'Guest'}","${b.customerPhone || ''}","${itemsSummary || 'Dine-in'}",${b.subtotal},${b.discountAmount},${b.taxAmount},${b.total},"${b.paymentMode || 'Cash'}","${b.cashierName || 'Cashier'}","${b.paidAt || new Date().toISOString()}"`;
    });

    const csvContent = 'data:text/csv;charset=utf-8,' + csvHeader + csvRows.join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `GreenLeaf_Financial_Ledger_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast({
      title: 'Financial Report Exported',
      message: 'Itemized orders, bills, and payment breakdown saved as CSV.',
      type: 'success',
    });
  };

  // Timeframe filtering helper for reports
  const now = new Date();
  const filterByTimeframe = (dateStr?: string) => {
    if (!dateStr || reportsTimeframe === 'all') return true;
    const d = new Date(dateStr);
    const diffMs = now.getTime() - d.getTime();
    if (reportsTimeframe === 'today') {
      return d.toDateString() === now.toDateString();
    }
    if (reportsTimeframe === '7days') {
      return diffMs <= 7 * 24 * 60 * 60 * 1000;
    }
    if (reportsTimeframe === 'month') {
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }
    return true;
  };

  const filteredPayments = payments.filter((p) => filterByTimeframe(p.timestamp));
  const filteredPaidBills = bills.filter((b) => b.status === 'Paid' && filterByTimeframe(b.paidAt));
  const filteredExpenses = expenses.filter((e) => filterByTimeframe(e.date));
  const filteredRestocks = restockRecords.filter((r) => filterByTimeframe(r.timestamp));

  // Financial KPIs
  const grossRevenue = filteredPayments.reduce((sum, p) => sum + p.amount, 0);
  const cashTotal = filteredPayments.filter((p) => p.paymentMode === 'Cash').reduce((s, p) => s + p.amount, 0);
  const cashCount = filteredPayments.filter((p) => p.paymentMode === 'Cash').length;
  const upiTotal = filteredPayments.filter((p) => p.paymentMode === 'UPI').reduce((s, p) => s + p.amount, 0);
  const upiCount = filteredPayments.filter((p) => p.paymentMode === 'UPI').length;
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
      <aside className="w-64 bg-white border-r border-slate-200/90 hidden lg:flex flex-col justify-between p-4 shrink-0 sticky top-0 h-screen overflow-y-auto">
        <div>
          {/* Logo & Brand */}
          <div className="flex items-center gap-3 px-2 py-3 mb-4">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shadow-2xs overflow-hidden shrink-0">
              {settings.logoUrl ? (
                <img src={settings.logoUrl} alt="Logo" className="w-full h-full object-cover" />
              ) : (
                <Sprout className="w-6 h-6 text-emerald-600" />
              )}
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-bold text-slate-900 leading-tight truncate">
                {settings.restaurantName}
              </h1>
              <p className="text-[11px] font-medium text-emerald-600 truncate">{settings.tagline}</p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-800 shadow-2xs font-bold border border-emerald-200/60'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className={isActive ? 'text-emerald-600' : 'text-slate-400'}>
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </div>
                  {item.id !== 'dashboard' && item.id !== 'settings' && (
                    <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Friendly Card (as designed) */}
        <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl p-4 text-center space-y-2 mt-4">
          <p className="text-xs font-bold text-emerald-950">
            Good food creates happy moments!
          </p>
          <div className="w-10 h-10 rounded-full bg-white text-emerald-600 flex items-center justify-center mx-auto shadow-2xs">
            <Sprout className="w-5 h-5 text-emerald-500" />
          </div>
          <p className="text-[10px] text-emerald-700">Better Food • Better Service • Happier Customers</p>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden bg-slate-900/50 backdrop-blur-xs">
          <div className="w-64 bg-white p-4 flex flex-col justify-between h-full animate-in slide-in-from-left duration-200">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <Sprout className="w-6 h-6 text-emerald-600" />
                  <span className="font-bold text-sm text-slate-900">Green Leaf</span>
                </div>
                <button
                  onClick={() => setMobileSidebarOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav className="space-y-1 mt-4">
                {navItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileSidebarOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                      activeTab === item.id
                        ? 'bg-emerald-50 text-emerald-800 font-bold'
                        : 'text-slate-600'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                ))}
              </nav>
            </div>

            <Button variant="outline" size="sm" onClick={logout} leftIcon={<LogOut className="w-4 h-4" />}>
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

            {/* Admin Avatar Dropdown */}
            <div className="relative">
              <button
                onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                className="flex items-center gap-2.5 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200 transition-colors cursor-pointer"
              >
                <div className="w-7 h-7 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-bold">
                  A
                </div>
                <div className="text-left hidden md:block">
                  <p className="text-xs font-bold text-slate-900 leading-tight">Admin</p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {userDropdownOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white text-slate-800 rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 animate-in fade-in">
                  <div className="px-3.5 py-2 border-b border-slate-100">
                    <p className="text-xs font-bold text-slate-900">Priya Sharma</p>
                    <p className="text-[10px] text-slate-500">Administrator</p>
                  </div>
                  <button
                    onClick={() => {
                      setUserDropdownOpen(false);
                      setActiveTab('settings');
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Settings
                  </button>
                  <button
                    onClick={() => {
                      setUserDropdownOpen(false);
                      logout();
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer font-medium"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Content Body */}
        <main className="flex-1 p-6 overflow-y-auto">
          {/* ================= TAB 1: DASHBOARD OVERVIEW ================= */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              {/* 4 KPI Cards (as designed) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
                  title="Total Sales"
                  value={formatINR(totalSales)}
                  trend={{ text: '↑ 12% vs. yesterday', isPositive: true }}
                  icon={<DollarSign className="w-6 h-6 text-emerald-600" />}
                  iconBgColor="bg-emerald-50 text-emerald-600"
                />

                <StatCard
                  title="Total Orders"
                  value={totalOrdersCount}
                  trend={{ text: '↑ 8% vs. yesterday', isPositive: true }}
                  icon={<ClipboardList className="w-6 h-6 text-blue-600" />}
                  iconBgColor="bg-blue-50 text-blue-600"
                  onClick={() => setActiveTab('orders')}
                />

                <StatCard
                  title="Active Tables"
                  value={`${occupiedTablesCount} / 12`}
                  subtitle="Currently occupied"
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
                      <span className="text-lg font-extrabold text-slate-900">48</span>
                      <span className="text-[10px] text-slate-400">Total Orders</span>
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
                <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 className="text-sm font-bold text-slate-900">Recent Orders</h3>
                    <button
                      onClick={() => setActiveTab('orders')}
                      className="text-xs text-emerald-600 font-semibold hover:underline cursor-pointer"
                    >
                      View All
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100 my-2 text-xs">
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

                  <Button
                    variant="primary"
                    size="sm"
                    className="w-full text-xs font-semibold mt-2"
                    onClick={() => setActiveTab('orders')}
                    rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
                  >
                    View All Orders
                  </Button>
                </div>

                {/* 2. Top Selling Items */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 className="text-sm font-bold text-slate-900">Top Selling Items</h3>
                    <span className="text-[11px] text-slate-400">This month</span>
                  </div>

                  <div className="space-y-3 my-2">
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

                  <p className="text-[10px] text-slate-400 text-center pt-2">
                    Rankings update automatically based on bill totals
                  </p>
                </div>

                {/* 3. Low Stock Alert Table */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 className="text-sm font-bold text-slate-900">Low Stock Alert</h3>
                    <button
                      onClick={() => setActiveTab('stock')}
                      className="text-xs text-emerald-600 font-semibold hover:underline cursor-pointer"
                    >
                      View All
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100 my-2 text-xs">
                    {stock.slice(0, 5).map((stk) => {
                      const isLow = stk.quantity <= stk.alertLevel;
                      return (
                        <div key={stk.id} className="py-2.5 flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <img
                              src={stk.image}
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

                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full text-xs font-semibold mt-2"
                    onClick={() => setActiveTab('stock')}
                  >
                    Restock Inventory
                  </Button>
                </div>

                {/* 4. Recent Activities Feed (as in screenshot) */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 className="text-sm font-bold text-slate-900">Recent Activities</h3>
                    <span className="text-[10px] text-slate-400">Live feed</span>
                  </div>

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
                            <p className="font-bold text-slate-900 truncate">{act.title}</p>
                            <p className="text-[11px] text-slate-500 leading-tight">{act.description}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <p className="text-[10px] text-slate-400 text-center pt-2">
                    Synced in realtime via BroadcastChannel
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 2: MENU MANAGEMENT ================= */}
          {activeTab === 'menu' && (
            <div className="space-y-4 animate-in fade-in duration-200">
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
                  onClick={() => setShowAddMenuModal(true)}
                  leftIcon={<Plus className="w-4 h-4" />}
                >
                  Add New Dish
                </Button>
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
                      No dummy dishes are loaded. You can add dishes individually or load the 9 starter restaurant dishes with 1 click.
                    </p>
                  </div>
                  <div className="flex justify-center gap-3 pt-2">
                    <Button variant="primary" size="sm" onClick={loadStarterMenu} leftIcon={<Sparkle className="w-4 h-4" />}>
                      Load Starter Menu (9 Dishes)
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setShowAddMenuModal(true)} leftIcon={<Plus className="w-4 h-4" />}>
                      + Add New Dish
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {menu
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

                          <button
                            onClick={() => {
                              if (confirm(`Delete ${item.name} from menu?`)) {
                                deleteMenuItem(item.id);
                                addToast({
                                  title: 'Item Deleted',
                                  message: `${item.name} was removed from the menu.`,
                                  type: 'info',
                                });
                              }
                            }}
                            className="text-rose-500 hover:text-rose-700 p-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}

          {/* ================= TAB 3: ORDERS CENTRAL ================= */}
          {activeTab === 'orders' && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs">
                <div className="flex items-center gap-2">
                  {(['All', 'Pending', 'Preparing', 'Ready', 'Delivered'] as const).map(
                    (status) => (
                      <button
                        key={status}
                        onClick={() => setOrdersStatusFilter(status)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
                          ordersStatusFilter === status
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {status}
                      </button>
                    )
                  )}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExportCSV}
                  leftIcon={<Download className="w-4 h-4" />}
                >
                  Export CSV
                </Button>
              </div>

              {/* Orders Table */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                    <tr>
                      <th className="py-3.5 px-4">Order #</th>
                      <th className="py-3.5 px-4">Table</th>
                      <th className="py-3.5 px-4">Items Summary</th>
                      <th className="py-3.5 px-4">Time</th>
                      <th className="py-3.5 px-4 text-right">Total</th>
                      <th className="py-3.5 px-4 text-center">Status</th>
                      <th className="py-3.5 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {orders
                      .filter((o) =>
                        ordersStatusFilter === 'All' ? true : o.status === ordersStatusFilter
                      )
                      .map((ord) => {
                        const total = ord.items.reduce((s, i) => s + i.price * i.quantity, 0);
                        const statusColors: Record<string, string> = {
                          Pending: 'bg-amber-100 text-amber-800 border-amber-300',
                          Preparing: 'bg-amber-100 text-amber-800 border-amber-300',
                          Ready: 'bg-emerald-100 text-emerald-800 border-emerald-300',
                          Delivered: 'bg-slate-100 text-slate-600 border-slate-200',
                        };

                        return (
                          <tr key={ord.id} className="hover:bg-slate-50/50 transition-colors">
                            <td className="py-3 px-4 font-bold text-slate-900">
                              #{ord.orderNumber}
                            </td>
                            <td className="py-3 px-4 font-semibold text-slate-800">
                              {ord.tableName}
                            </td>
                            <td className="py-3 px-4 text-slate-600 max-w-xs truncate">
                              {ord.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                            </td>
                            <td className="py-3 px-4 text-slate-500">
                              {formatTimeFromIso(ord.createdAt)}
                            </td>
                            <td className="py-3 px-4 text-right font-bold text-slate-900">
                              {formatINR(total)}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <span
                                className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                                  statusColors[ord.status]
                                }`}
                              >
                                {ord.status}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <button
                                onClick={() => setInspectOrder(ord)}
                                className="text-emerald-600 hover:text-emerald-700 font-bold cursor-pointer"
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
            <div className="space-y-6 animate-in fade-in duration-200">
              {/* Header with timeframe and export */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <ChefHat className="w-4 h-4 text-emerald-600" />
                    Food Reports & Kitchen Analytics
                  </h3>
                  <p className="text-xs text-slate-500">Dish popularity, category breakdown, and kitchen pipeline</p>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleExportCSV}
                    leftIcon={<Download className="w-4 h-4" />}
                  >
                    Export Food Report (CSV)
                  </Button>
                </div>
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
            <div className="space-y-4 animate-in fade-in duration-200">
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
                    + Create New Table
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
                              onClick={() => {
                                if (confirm(`Are you sure you want to delete ${t.name}?`)) {
                                  deleteTable(t.id);
                                }
                              }}
                              disabled={t.status !== 'Empty'}
                              className={`px-2 py-1 text-xs font-bold rounded-lg transition-colors ${
                                t.status !== 'Empty'
                                  ? 'text-slate-300 cursor-not-allowed'
                                  : 'text-rose-500 hover:text-rose-700 hover:bg-rose-50 cursor-pointer'
                              }`}
                              title={t.status !== 'Empty' ? 'Clear table first before deleting' : 'Delete table'}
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
            <div className="space-y-5 animate-in fade-in duration-200">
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
                    onClick={loadStarterStock}
                    leftIcon={<Sparkle className="w-3.5 h-3.5 text-amber-500" />}
                  >
                    Load Essential Stock
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setShowAddStockModal(true)}
                    leftIcon={<Plus className="w-4 h-4" />}
                  >
                    + Add Ingredient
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
                      Add ingredients with unit prices and threshold levels, or click below to load essential kitchen ingredients automatically.
                    </p>
                  </div>
                  <div className="flex justify-center gap-3 pt-2">
                    <Button variant="primary" size="sm" onClick={loadStarterStock} leftIcon={<Sparkle className="w-4 h-4" />}>
                      Load Essential Ingredients
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setShowAddStockModal(true)} leftIcon={<Plus className="w-4 h-4" />}>
                      + Add Stock Item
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

          {/* ================= TAB 6: STAFF MANAGEMENT ================= */}
          {activeTab === 'staff' && (
            <div className="space-y-5 animate-in fade-in duration-200">
              {/* Staff Stats Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
                  <span className="text-xs font-semibold text-slate-500">Total Staff</span>
                  <h4 className="text-xl font-black text-slate-900 mt-1">{staff.length}</h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">All active profiles</p>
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
                  <p className="text-[10px] text-slate-400 mt-0.5">Cooks & chefs</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
                  <span className="text-xs font-semibold text-purple-600">Cashiers</span>
                  <h4 className="text-xl font-black text-purple-900 mt-1">
                    {staff.filter((s) => s.role === 'cashier').length}
                  </h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">Counter billing</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs col-span-2 sm:col-span-1">
                  <span className="text-xs font-semibold text-emerald-600">Admins</span>
                  <h4 className="text-xl font-black text-emerald-900 mt-1">
                    {staff.filter((s) => s.role === 'admin').length}
                  </h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">Managers & owners</p>
                </div>
              </div>

              {/* Staff Toolbar */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Staff Accounts & Access Controls</h3>
                  <p className="text-xs text-slate-500">Manage login IDs, roles, passwords, and multi-waiter accounts</p>
                </div>

                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => handleOpenAddStaff('waiter')}
                  leftIcon={<Plus className="w-4 h-4" />}
                >
                  + Add Staff Member
                </Button>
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

                  return (
                    <div
                      key={member.id}
                      className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs flex flex-col justify-between hover:border-slate-300 transition-all"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-3">
                            <img
                              src={member.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'}
                              alt={member.name}
                              className="w-12 h-12 rounded-2xl object-cover border border-slate-200 shadow-2xs"
                            />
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
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1.5 text-emerald-700 font-bold">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                          Active & Authorized
                        </span>
                        {member.id === currentUser?.id ? (
                          <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-bold">
                            Current Session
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
            <div className="space-y-6 animate-in fade-in duration-200">
              {/* Report Header & Timeframe Filter */}
              <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Financial Reports & Profit / Loss Statement</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Order revenue, individual bills, kitchen stock purchases, operating expenses & net profit
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
                  {/* Timeframe Chips */}
                  <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
                    {(
                      [
                        { id: 'today', label: 'Today' },
                        { id: '7days', label: '7 Days' },
                        { id: 'month', label: 'This Month' },
                        { id: 'all', label: 'All Time' },
                      ] as { id: 'today' | '7days' | 'month' | 'all'; label: string }[]
                    ).map((tf) => (
                      <button
                        key={tf.id}
                        onClick={() => setReportsTimeframe(tf.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          reportsTimeframe === tf.id
                            ? 'bg-white text-slate-900 shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {tf.label}
                      </button>
                    ))}
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleExportCSV}
                    leftIcon={<Download className="w-4 h-4" />}
                  >
                    Export CSV
                  </Button>
                </div>
              </div>

              {/* Sub-tab Navigation inside Reports */}
              <div className="flex border-b border-slate-200/80 gap-6">
                <button
                  onClick={() => setReportsSubTab('summary')}
                  className={`pb-3 text-xs font-bold transition-colors cursor-pointer border-b-2 ${
                    reportsSubTab === 'summary'
                      ? 'border-emerald-600 text-emerald-700'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Executive Summary & P&L
                </button>
                <button
                  onClick={() => setReportsSubTab('orders')}
                  className={`pb-3 text-xs font-bold transition-colors cursor-pointer border-b-2 flex items-center gap-1.5 ${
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
                  onClick={() => setReportsSubTab('expenses')}
                  className={`pb-3 text-xs font-bold transition-colors cursor-pointer border-b-2 flex items-center gap-1.5 ${
                    reportsSubTab === 'expenses'
                      ? 'border-emerald-600 text-emerald-700'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <span>Stock Purchases & Expenses</span>
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-100 text-slate-700 font-bold">
                    {filteredExpenses.length}
                  </span>
                </button>
              </div>

              {/* === SUB-TAB 1: EXECUTIVE SUMMARY & P&L === */}
              {reportsSubTab === 'summary' && (
                <div className="space-y-5">
                  {/* Financial KPI Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* Gross Revenue */}
                    <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500">Gross Revenue</span>
                        <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                          <IndianRupee className="w-5 h-5" />
                        </div>
                      </div>
                      <h3 className="text-2xl font-black text-slate-900 mt-2">
                        {formatINR(grossRevenue)}
                      </h3>
                      <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                        <span>{filteredPayments.length} Paid Orders</span>
                        <span>AOV: {formatINR(avgOrderValue)}</span>
                      </div>
                    </div>

                    {/* Stock Purchases */}
                    <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500">Stock & Ingredients</span>
                        <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                          <Boxes className="w-5 h-5" />
                        </div>
                      </div>
                      <h3 className="text-2xl font-black text-purple-700 mt-2">
                        {formatINR(totalStockExpenses)}
                      </h3>
                      <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                        <span>Cost of goods sold (COGS)</span>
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
                        <span>Fuel, Staff, Rent & Misc</span>
                      </div>
                    </div>

                    {/* Net Profit */}
                    <div className={`p-5 rounded-2xl border shadow-2xs ${netProfit >= 0 ? 'bg-emerald-50/70 border-emerald-200' : 'bg-rose-50/70 border-rose-200'}`}>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-700">Net Profit</span>
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${netProfit >= 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                          <Sparkle className="w-5 h-5" />
                        </div>
                      </div>
                      <h3 className={`text-2xl font-black mt-2 ${netProfit >= 0 ? 'text-emerald-800' : 'text-rose-800'}`}>
                        {formatINR(netProfit)}
                      </h3>
                      <div className="mt-2 pt-2 border-t border-emerald-200/60 flex items-center justify-between text-[11px] font-bold">
                        <span className="text-slate-600">Profit Margin:</span>
                        <span className={netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'}>
                          {profitMargin.toFixed(1)}%
                        </span>
                      </div>
                    </div>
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
                      + Log New Expense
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
                                  {rec.unitPrice > 0 ? formatINR(rec.unitPrice) : '—'}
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
            <div className="max-w-3xl space-y-6 animate-in fade-in duration-200">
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
                  <div className="w-24 h-24 rounded-2xl bg-white border-2 border-dashed border-slate-300 flex items-center justify-center overflow-hidden shadow-xs shrink-0">
                    {settings.logoUrl ? (
                      <img
                        src={settings.logoUrl}
                        alt="Restaurant Logo"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Sprout className="w-12 h-12 text-emerald-500" />
                    )}
                  </div>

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
                              message: 'Restored default Green Leaf logo.',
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
                      value={settings.restaurantName}
                      onChange={(e) => updateSettings({ restaurantName: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Tagline / Slogan
                    </label>
                    <input
                      type="text"
                      value={settings.tagline}
                      onChange={(e) => updateSettings({ tagline: e.target.value })}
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
                      value={settings.phone}
                      onChange={(e) => updateSettings({ phone: e.target.value })}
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
                      value={settings.address}
                      onChange={(e) => updateSettings({ address: e.target.value })}
                      placeholder="123 Food Street, Bengaluru"
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900"
                    />
                  </div>
                </div>
              </div>

              {/* Card 2: UPI Payment & Custom QR Code */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs space-y-5">
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <QrCode className="w-5 h-5 text-blue-600" />
                    UPI Payments & Custom QR Code
                  </h3>
                  <p className="text-xs text-slate-500">
                    Upload your custom UPI QR code image (Google Pay, PhonePe, Paytm, Bank QR) displayed to customers during checkout.
                  </p>
                </div>

                {/* QR Image Uploader & Live Preview */}
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-center gap-5">
                  <div className="w-32 h-32 rounded-2xl bg-white border-2 border-dashed border-slate-300 flex items-center justify-center p-2 shadow-xs shrink-0 overflow-hidden">
                    <img
                      src={
                        settings.upiQrImage ||
                        `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
                          `upi://pay?pa=${settings.upiId || 'greenleaf@upi'}&pn=${encodeURIComponent(
                            settings.upiName || settings.restaurantName
                          )}&cu=INR`
                        )}`
                      }
                      alt="UPI QR Preview"
                      className="w-full h-full object-contain rounded-lg"
                    />
                  </div>

                  <div className="flex-1 space-y-2 text-center sm:text-left">
                    <div>
                      <div className="flex items-center justify-center sm:justify-start gap-2">
                        <h4 className="text-xs font-bold text-slate-900">Custom UPI QR Code (Upload Only)</h4>
                        {settings.upiQrImage ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full">
                            Custom Upload Active
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold px-2 py-0.5 bg-blue-100 text-blue-800 rounded-full">
                            Auto Dynamic QR
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Upload your Google Pay, PhonePe, Paytm, BharatPe, or Bank QR Code image.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                      <label className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl cursor-pointer shadow-xs transition-colors flex items-center gap-2">
                        <Upload className="w-4 h-4" />
                        <span>Upload QR Code</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              try {
                                const dataUrl = await processImageUpload(file, 500, 500, 0.92);
                                updateSettings({ upiQrImage: dataUrl });
                                addToast({
                                  title: 'UPI QR Code Updated',
                                  message: 'Custom UPI QR image uploaded and saved.',
                                  type: 'success',
                                });
                              } catch {
                                addToast({
                                  title: 'Upload Failed',
                                  message: 'Could not process the selected QR image.',
                                  type: 'error',
                                });
                              }
                            }
                          }}
                        />
                      </label>

                      {settings.upiQrImage && (
                        <button
                          type="button"
                          onClick={() => {
                            updateSettings({ upiQrImage: '' });
                            addToast({
                              title: 'QR Reverted',
                              message: 'Switched back to auto-generated dynamic UPI QR.',
                              type: 'info',
                            });
                          }}
                          className="px-3.5 py-2 border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-xl cursor-pointer transition-colors"
                        >
                          Use Dynamic QR
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      UPI VPA ID
                    </label>
                    <input
                      type="text"
                      value={settings.upiId}
                      onChange={(e) => updateSettings({ upiId: e.target.value })}
                      placeholder="e.g. restaurant@okaxis"
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      UPI Payee Name
                    </label>
                    <input
                      type="text"
                      value={settings.upiName}
                      onChange={(e) => updateSettings({ upiName: e.target.value })}
                      placeholder="e.g. Green Leaf Restaurant"
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900"
                    />
                  </div>
                </div>
              </div>

              {/* Card 3: Taxation & Receipt Settings */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs space-y-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Receipt className="w-5 h-5 text-purple-600" />
                    Taxation & Receipt Settings
                  </h3>
                  <p className="text-xs text-slate-500">
                    Configure GSTIN, tax percent, and customer receipt footer text.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      GSTIN Number
                    </label>
                    <input
                      type="text"
                      value={settings.gstin}
                      onChange={(e) => updateSettings({ gstin: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      GST Percent (%)
                    </label>
                    <input
                      type="number"
                      value={settings.gstPercent}
                      onChange={(e) => updateSettings({ gstPercent: Number(e.target.value) })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Thermal Receipt Footer Text
                  </label>
                  <textarea
                    rows={2}
                    value={settings.receiptFooter}
                    onChange={(e) => updateSettings({ receiptFooter: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900"
                  />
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
                    updateStaff(staffToEdit.id, {
                      name: editStaffName.trim(),
                      role: editStaffRole,
                      employeeId: editStaffId.trim(),
                      password: editStaffPassword.trim(),
                      phone: editStaffPhone.trim(),
                    });
                    addToast({
                      title: 'Staff Member Updated',
                      message: `${editStaffName} credentials updated.`,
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
                <div className="flex justify-between text-slate-600">
                  <span>GST ({viewingBill.taxPercent}%)</span>
                  <span className="font-bold text-slate-900">{formatINR(viewingBill.taxAmount)}</span>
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
      {inspectOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">Order #{inspectOrder.orderNumber}</h3>
                <p className="text-xs text-slate-500">{inspectOrder.tableName} • {formatTimeFromIso(inspectOrder.createdAt)}</p>
              </div>
              <Badge variant="warning">{inspectOrder.status}</Badge>
            </div>

            <div className="space-y-2 text-xs divide-y divide-slate-100">
              {inspectOrder.items.map((it, idx) => (
                <div key={idx} className="pt-2 flex justify-between">
                  <span>{it.quantity}x {it.name}</span>
                  <span className="font-bold text-slate-900">{formatINR(it.price * it.quantity)}</span>
                </div>
              ))}
            </div>

            {inspectOrder.instructions && (
              <div className="bg-slate-50 p-3 rounded-xl text-xs text-slate-600 italic">
                Note: {inspectOrder.instructions}
              </div>
            )}

            <div className="flex justify-between items-center pt-2 border-t border-slate-100 text-sm font-bold">
              <span>Total</span>
              <span className="text-emerald-700">
                {formatINR(inspectOrder.items.reduce((s, i) => s + i.price * i.quantity, 0))}
              </span>
            </div>

            <Button variant="outline" className="w-full" onClick={() => setInspectOrder(null)}>
              Close
            </Button>
          </div>
        </div>
      )}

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
                    <option value="Starters">Starters</option>
                    <option value="Main Course">Main Course</option>
                    <option value="Beverages">Beverages</option>
                    <option value="Desserts">Desserts</option>
                    <option value="Breads">Breads</option>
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
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono uppercase font-bold text-slate-900"
                />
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
            </div>

            <div className="flex gap-2 pt-2">
              <Button variant="outline" className="flex-1" onClick={() => setShowAddStaffModal(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                className="flex-1"
                onClick={() => {
                  if (newStaffName.trim() && newStaffId.trim()) {
                    addStaff({
                      name: newStaffName.trim(),
                      role: newStaffRole,
                      employeeId: newStaffId.trim().toUpperCase(),
                      password: newStaffPassword.trim() || 'password123',
                      phone: newStaffPhone.trim() || '+91 98000 00000',
                      active: true,
                      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
                    });
                    addToast({
                      title: 'Staff Member Created',
                      message: `${newStaffName} (${newStaffRole.toUpperCase()}) created with ID: ${newStaffId.trim().toUpperCase()}`,
                      type: 'success',
                    });
                    setNewStaffName('');
                    setNewStaffId('');
                    setNewStaffPassword('password123');
                    setNewStaffPhone('+91 ');
                    setShowAddStaffModal(false);
                  }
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

            <div className="flex gap-2 pt-2 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => setShowTableModal(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" className="flex-1">
                {editingTable ? 'Save Changes' : 'Create Table'}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
