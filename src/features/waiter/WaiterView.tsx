import React, { useState, useEffect } from 'react';
import { useRestaurant } from '../../context/RestaurantContext';
import { Table, MenuItem, Order, MenuCategory } from '../../types';
import { formatINR, formatDate, formatTime, formatTimeFromIso } from '../../lib/formatters';
import {
  LayoutGrid,
  UtensilsCrossed,
  ClipboardList,
  User,
  Search,
  Plus,
  Trash2,
  ArrowLeft,
  CheckCircle,
  Clock,
  Sparkles,
  ShoppingBag,
  ChefHat,
  ChevronRight,
  LogOut,
  Users,
  MessageCircle,
  Minus,
  Sparkle,
} from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { QtyStepper } from '../../components/common/QtyStepper';

type WaiterTab = 'tables' | 'menu' | 'orders' | 'table-detail' | 'cart' | 'success';

export const WaiterView: React.FC = () => {
  const {
    currentUser,
    logout,
    tables,
    menu,
    orders,
    bills,
    carts,
    cartInstructions,
    selectedTableId,
    setSelectedTableId,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    setCartInstruction,
    seatGuests,
    sendOrderToKitchen,
    updateOrderStatus,
    markCustomerFinished,
    loadStarterMenu,
    addToast,
  } = useRestaurant();

  const [activeTab, setActiveTab] = useState<WaiterTab>('tables');
  const [ordersViewTab, setOrdersViewTab] = useState<'active' | 'delivered'>('active');
  const [waiterOrderFilter, setWaiterOrderFilter] = useState<'all' | 'mine'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [tableDetailTab, setTableDetailTab] = useState<'current' | 'history'>('current');
  const [lastSentOrder, setLastSentOrder] = useState<Order | null>(null);

  // Seating modal state
  const [seatingTable, setSeatingTable] = useState<Table | null>(null);
  const [guestCount, setGuestCount] = useState<number>(2);
  const [seatingCustomerName, setSeatingCustomerName] = useState('');
  const [seatingCustomerPhone, setSeatingCustomerPhone] = useState('');

  // Cart customer details state - Collected with menu orders
  const [cartCustomerName, setCartCustomerName] = useState('');
  const [cartCustomerPhone, setCartCustomerPhone] = useState('');

  // Live clock
  const [currentTime, setCurrentTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const activeTable = tables.find((t) => t.id === selectedTableId) || tables[0];
  const currentTableCart = (activeTable ? carts[activeTable.id] : []) || [];
  const currentTableInstruction = (activeTable ? cartInstructions[activeTable.id] : '') || '';

  // Synchronize cart customer fields with active table if already set
  useEffect(() => {
    if (activeTable) {
      setCartCustomerName(activeTable.customerName || '');
      setCartCustomerPhone(activeTable.customerPhone || '');
    }
  }, [activeTable?.id, activeTable?.customerName, activeTable?.customerPhone]);

  // Calculate cart total
  const cartSubtotal = currentTableCart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  // Active open bill for the current seating session
  const activeBill = bills.find((b) => b.tableId === activeTable?.id && b.status === 'Open');

  // Orders for active table - strictly scoped to current open bill so past delivered orders NEVER show for new customer!
  const activeTableOrders = activeBill
    ? orders.filter((o) => activeBill.orderIds.includes(o.id))
    : [];

  // Count ready orders waiting for waiter to deliver
  const readyOrdersCount = orders.filter((o) => o.status === 'Ready').length;

  const handleTableClick = (table: Table) => {
    setSelectedTableId(table.id);
    if (table.status === 'Empty') {
      setSeatingTable(table);
      const initialGuests = Math.min(2, table.maxCapacity || table.capacity || 2);
      setGuestCount(initialGuests);
      setSeatingCustomerName(table.customerName || '');
      setSeatingCustomerPhone(table.customerPhone || '');
    } else {
      setActiveTab('table-detail');
    }
  };

  // Seating assigns guest count and captures customer details for WhatsApp e-bill
  const handleConfirmSeating = () => {
    if (seatingTable) {
      seatGuests(
        seatingTable.id,
        guestCount,
        seatingCustomerName.trim(),
        seatingCustomerPhone.trim()
      );
      if (seatingCustomerName.trim()) setCartCustomerName(seatingCustomerName.trim());
      if (seatingCustomerPhone.trim()) setCartCustomerPhone(seatingCustomerPhone.trim());
      setSelectedTableId(seatingTable.id);
      addToast({
        title: `${seatingTable.name} Seated`,
        message: `${guestCount} guests seated. Ready to take orders!`,
        type: 'success',
      });
      setSeatingTable(null);
      // Immediately open Menu so waiter can start adding dishes!
      setActiveTab('menu');
    }
  };

  // Order send with customer name and WhatsApp phone collected in the Cart
  const handleSendOrder = () => {
    if (!activeTable) return;
    if (currentTableCart.length === 0) {
      addToast({
        title: 'Cart is empty',
        message: 'Please add dishes from the menu before sending.',
        type: 'warning',
      });
      return;
    }

    const order = sendOrderToKitchen(activeTable.id, {
      name: cartCustomerName.trim() || activeTable.customerName,
      phone: cartCustomerPhone.trim() || activeTable.customerPhone,
    });

    if (order) {
      setLastSentOrder(order);
      setActiveTab('success');
    }
  };

  // Filter menu
  const filteredMenu = menu.filter((item) => {
    const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const categories = ['All', 'Starters', 'Main Course', 'Beverages', 'Desserts', 'Breads'];

  return (
    <div className="min-h-screen bg-[#F3FAF6] flex flex-col max-w-md mx-auto relative shadow-2xl overflow-x-hidden pb-20">
      {/* Top Phone Status & Header */}
      <header className="bg-white border-b border-slate-200/80 px-4 pt-3 pb-3 sticky top-0 z-30">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-100/70 border border-emerald-200 flex items-center justify-center text-emerald-700">
              <Sparkles className="w-4 h-4 text-emerald-600" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-slate-900 leading-tight">
                Green Leaf Restaurant
              </h1>
              <p className="text-[11px] font-medium text-emerald-600">Waiter Portal • {currentUser?.name || 'Ravi'}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-bold">
              {currentUser?.name ? currentUser.name.charAt(0).toUpperCase() : 'W'}
            </div>
            <button
              onClick={logout}
              title="Logout"
              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Areas */}
      <main className="flex-1 p-4">
        {/* ================= TAB 1: TABLES ================= */}
        {activeTab === 'tables' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            {/* Waiter Greeting and Time Card */}
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold text-sm">
                  <User className="w-5 h-5 text-emerald-700" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">{currentUser?.name || 'Ravi'}</h2>
                  <p className="text-xs text-slate-500 capitalize">{currentUser?.role || 'Waiter'}</p>
                </div>
              </div>

              <div className="text-right">
                <p className="text-xs text-slate-500">{formatDate(currentTime)}</p>
                <p className="text-sm font-bold text-slate-900">{formatTime(currentTime)}</p>
              </div>
            </div>

            {/* Tables Section Header */}
            <div className="flex items-center justify-between pt-1">
              <h3 className="text-base font-bold text-slate-900">Restaurant Tables</h3>
              <div className="flex items-center gap-3 text-[11px]">
                <span className="flex items-center gap-1.5 text-emerald-700 font-medium">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" /> Active
                </span>
                <span className="flex items-center gap-1.5 text-slate-500 font-medium">
                  <span className="w-2 h-2 rounded-full bg-slate-300" /> Empty
                </span>
              </div>
            </div>

            {/* 3-Column Tables Grid */}
            <div className="grid grid-cols-3 gap-3">
              {tables.map((table) => {
                const isActive = table.status === 'Active';
                const isPending = table.status === 'Pending';
                const isEmpty = table.status === 'Empty';
                const tableBill = bills.find((b) => b.tableId === table.id && b.status === 'Open');
                const tableOrdCount = tableBill
                  ? orders.filter((o) => tableBill.orderIds.includes(o.id)).length
                  : 0;

                const shapeBadge =
                  table.shape === 'long'
                    ? 'Long Table'
                    : table.shape === 'round'
                    ? 'Round'
                    : table.shape === 'rectangle'
                    ? 'Rectangle'
                    : table.shape === 'booth'
                    ? 'Booth'
                    : 'Square';

                return (
                  <button
                    key={table.id}
                    onClick={() => handleTableClick(table)}
                    className={`p-3 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center justify-between min-h-[120px] ${
                      isActive
                        ? 'bg-emerald-50/80 border-emerald-500 shadow-sm ring-2 ring-emerald-400/40'
                        : isPending
                        ? 'bg-amber-50/90 border-amber-500 shadow-sm ring-2 ring-amber-400/40'
                        : 'bg-white border-slate-200/90 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-1 text-slate-500 text-xs mb-1">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      <span className="text-[12px] font-bold text-slate-800">
                        {table.name}
                      </span>
                    </div>

                    <div className="text-[10px] text-slate-400 font-semibold mb-0.5">
                      {shapeBadge} • Max {table.maxCapacity || table.capacity}
                    </div>

                    <div className="text-[11px] text-slate-600 font-medium mb-1">
                      {isActive
                        ? `${table.currentGuests || 2} Guests`
                        : isPending
                        ? 'Finished Dining'
                        : `${table.capacity} Seats`}
                    </div>

                    {tableBill ? (
                      <div className="text-[10px] font-bold text-emerald-700 mb-1">
                        {formatINR(tableBill.total)}
                      </div>
                    ) : isActive && tableOrdCount > 0 ? (
                      <div className="text-[10px] font-semibold text-emerald-600 mb-1">
                        {tableOrdCount} Order{tableOrdCount > 1 ? 's' : ''}
                      </div>
                    ) : null}

                    <Badge
                      variant={isActive ? 'active' : isPending ? 'pending' : 'empty'}
                      size="sm"
                      dot
                      className="w-full justify-center py-0.5 text-[10px]"
                    >
                      {isPending ? 'Finished' : table.status}
                    </Badge>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ================= TAB 2: MENU ================= */}
        {activeTab === 'menu' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            {/* Active Table indicator chip */}
            <div className="flex items-center justify-between bg-white px-3.5 py-2.5 rounded-xl border border-slate-200/80 shadow-2xs">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">Ordering for:</span>
                <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200">
                  {activeTable ? activeTable.name : 'Select Table'} ({activeTable?.status === 'Active' ? 'Active' : activeTable?.status === 'Pending' ? 'Finished' : 'Empty'})
                </span>
              </div>
              <button
                onClick={() => setActiveTab('tables')}
                className="text-xs text-emerald-600 font-semibold hover:underline cursor-pointer"
              >
                Change Table
              </button>
            </div>

            {/* Search Box - Dishes created by Admin only */}
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Search className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search food menu..."
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-2xs"
              />
            </div>

            {/* Category Filter Chips */}
            <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-emerald-600 text-white shadow-xs font-semibold'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Menu Items List or Empty State */}
            {menu.length === 0 ? (
              <div className="bg-white rounded-3xl p-6 border border-slate-200/90 text-center space-y-4 shadow-sm">
                <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 mx-auto">
                  <UtensilsCrossed className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Menu is Empty</h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                    Dishes are configured and managed by the Restaurant Admin. You can load a starter menu to test taking orders immediately.
                  </p>
                </div>
                <div className="pt-2">
                  <Button
                    variant="primary"
                    size="sm"
                    className="w-full"
                    onClick={loadStarterMenu}
                    leftIcon={<Sparkle className="w-4 h-4" />}
                  >
                    Load Starter Menu (9 Dishes)
                  </Button>
                </div>
              </div>
            ) : filteredMenu.length === 0 ? (
              <div className="bg-white rounded-2xl p-6 text-center text-xs text-slate-500 border border-slate-200">
                No items matching &quot;{searchQuery}&quot; in {selectedCategory}.
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredMenu.map((item) => {
                  const inCart = currentTableCart.find((c) => c.menuItemId === item.id);
                  return (
                    <div
                      key={item.id}
                      className="bg-white p-3 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3"
                    >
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
                          <h4 className="text-xs font-bold text-slate-900 truncate">{item.name}</h4>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">{item.category}</p>
                        <p className="text-xs font-bold text-slate-900 mt-1">{formatINR(item.price)}</p>
                      </div>

                      <div>
                        {inCart ? (
                          <div className="flex flex-col items-end gap-1">
                            <QtyStepper
                              size="sm"
                              quantity={inCart.quantity}
                              onIncrement={() => updateCartQuantity(activeTable.id, item.id, 1)}
                              onDecrement={() => updateCartQuantity(activeTable.id, item.id, -1)}
                            />
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              addToCart(activeTable.id, item, 1);
                              addToast({
                                title: 'Added to Cart',
                                message: `${item.name} added to ${activeTable.name}`,
                                type: 'info',
                              });
                            }}
                            className="w-8 h-8 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center shadow-xs transition-transform active:scale-90 cursor-pointer"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Floating Cart Banner if cart has items */}
            {currentTableCart.length > 0 && (
              <div className="sticky bottom-2 z-20">
                <button
                  onClick={() => setActiveTab('cart')}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white p-3.5 rounded-2xl shadow-lg shadow-emerald-700/20 flex items-center justify-between font-semibold text-sm transition-all active:scale-[0.99] cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <ShoppingBag className="w-5 h-5" />
                    <span>View Cart ({currentTableCart.length} items)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span>{formatINR(cartSubtotal)}</span>
                    <ChevronRight className="w-4 h-4" />
                  </div>
                </button>
              </div>
            )}
          </div>
        )}

        {/* ================= TAB: TABLE DETAIL ================= */}
        {activeTab === 'table-detail' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            {/* Header with back */}
            <div className="flex items-center justify-between bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-xs">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveTab('tables')}
                  className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div>
                  <h2 className="text-base font-bold text-slate-900">{activeTable.name}</h2>
                  {activeTable.customerName && (
                    <p className="text-[11px] text-slate-500 font-medium">Guest: {activeTable.customerName}</p>
                  )}
                </div>
                <Badge variant={activeTable.status === 'Active' ? 'active' : 'empty'} size="sm">
                  {activeTable.status}
                </Badge>
              </div>
              <span className="text-xs text-slate-500 flex items-center gap-1">
                <Users className="w-3.5 h-3.5" />
                {activeTable.currentGuests || activeTable.capacity} People
              </span>
            </div>

            {/* Customer Finished Dining Action Banner */}
            {activeTable.status === 'Active' && (
              <div className="bg-amber-50/90 border border-amber-200/90 rounded-2xl p-3.5 flex items-center justify-between gap-3 shadow-2xs">
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                    <CheckCircle className="w-3.5 h-3.5 text-amber-600" />
                    Customer Finished Meals?
                  </p>
                  <p className="text-[11px] text-amber-800">
                    Mark finished to alert the Cashier counter for final bill settlement.
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="primary"
                  className="bg-amber-600 hover:bg-amber-700 text-white font-bold shrink-0 shadow-xs"
                  onClick={() => markCustomerFinished(activeTable.id)}
                >
                  Mark Finished
                </Button>
              </div>
            )}

            {activeTable.status === 'Pending' && (
              <div className="bg-purple-50 border border-purple-200 rounded-2xl p-3 flex items-center justify-between text-xs text-purple-900 font-semibold shadow-2xs">
                <span className="flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4 text-purple-600" />
                  Customer Finished • Bill Pending at Cashier
                </span>
                <span className="text-[10px] bg-purple-200 text-purple-800 px-2 py-0.5 rounded-full font-bold">
                  Awaiting Settlement
                </span>
              </div>
            )}

            {/* Active Table Orders overview if orders exist */}
            {activeTableOrders.length > 0 && (
              <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-emerald-700" />
                    Kitchen Order Status
                  </span>
                  <span className="text-[10px] font-bold bg-white text-emerald-800 px-2 py-0.5 rounded-full border border-emerald-300">
                    {activeTableOrders[0].status}
                  </span>
                </div>
                <p className="text-[11px] text-emerald-800">
                  Order #{activeTableOrders[0].orderNumber} • {activeTableOrders[0].items.length} items cooking in kitchen.
                </p>
              </div>
            )}

            {/* Tabs: Draft Cart vs Order History */}
            <div className="flex bg-slate-200/70 p-1 rounded-xl">
              <button
                onClick={() => setTableDetailTab('current')}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  tableDetailTab === 'current'
                    ? 'bg-white text-emerald-800 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                Draft Cart ({currentTableCart.length})
              </button>
              <button
                onClick={() => setTableDetailTab('history')}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  tableDetailTab === 'history'
                    ? 'bg-white text-emerald-800 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                Order History ({activeTableOrders.length})
              </button>
            </div>

            {/* Draft Cart View */}
            {tableDetailTab === 'current' && (
              <div className="space-y-3">
                {currentTableCart.length === 0 ? (
                  <div className="bg-white rounded-2xl p-6 border border-slate-200 text-center space-y-3">
                    <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto" />
                    <div>
                      <p className="text-sm font-semibold text-slate-700">No items in draft cart</p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Add dishes from the menu to create an order round for {activeTable.name}.
                      </p>
                    </div>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => setActiveTab('menu')}
                      leftIcon={<Plus className="w-4 h-4" />}
                    >
                      Add Dishes from Menu
                    </Button>
                  </div>
                ) : (
                  <>
                    <div className="space-y-2">
                      {currentTableCart.map((item) => (
                        <div
                          key={item.menuItemId}
                          className="bg-white p-3 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between"
                        >
                          <div className="flex items-center gap-2.5">
                            <img
                              src={item.image}
                              alt={item.name}
                              className="w-12 h-12 rounded-xl object-cover border border-slate-100"
                            />
                            <div>
                              <h4 className="text-xs font-bold text-slate-800">{item.name}</h4>
                              <p className="text-xs font-semibold text-slate-500 mt-0.5">
                                {formatINR(item.price)}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <QtyStepper
                              size="sm"
                              quantity={item.quantity}
                              onIncrement={() =>
                                updateCartQuantity(activeTable.id, item.menuItemId, 1)
                              }
                              onDecrement={() =>
                                updateCartQuantity(activeTable.id, item.menuItemId, -1)
                              }
                            />
                            <button
                              onClick={() => removeFromCart(activeTable.id, item.menuItemId)}
                              className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-600">Draft Total</span>
                      <span className="text-base font-bold text-emerald-700">{formatINR(cartSubtotal)}</span>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        className="flex-1"
                        onClick={() => setActiveTab('menu')}
                        leftIcon={<Plus className="w-4 h-4" />}
                      >
                        Add More Dishes
                      </Button>
                      <Button
                        variant="primary"
                        className="flex-1"
                        onClick={() => setActiveTab('cart')}
                        rightIcon={<ChevronRight className="w-4 h-4" />}
                      >
                        Review & Send
                      </Button>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Order History View */}
            {tableDetailTab === 'history' && (
              <div className="space-y-3">
                {activeTableOrders.length === 0 ? (
                  <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center text-xs text-slate-500">
                    No orders sent for this table yet.
                  </div>
                ) : (
                  activeTableOrders.map((ord) => {
                    const statusColors: Record<string, string> = {
                      Pending: 'bg-amber-50 text-amber-700 border-amber-200',
                      Preparing: 'bg-amber-100 text-amber-800 border-amber-300',
                      Ready: 'bg-emerald-100 text-emerald-800 border-emerald-300',
                      Delivered: 'bg-slate-100 text-slate-700 border-slate-200',
                    };

                    const orderRoundTotal = ord.items.reduce(
                      (sum, i) => sum + i.price * i.quantity,
                      0
                    );

                    return (
                      <div
                        key={ord.id}
                        className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs space-y-2.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900">
                            Order #{ord.orderNumber}
                          </span>
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                              statusColors[ord.status] || 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {ord.status}
                          </span>
                        </div>

                        <div className="divide-y divide-slate-100 text-xs">
                          {ord.items.map((it, idx) => (
                            <div key={idx} className="py-1 flex justify-between text-slate-700">
                              <span>
                                {it.quantity}x {it.name}
                              </span>
                              <span className="font-semibold text-slate-900">
                                {formatINR(it.price * it.quantity)}
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100 text-slate-500">
                          <span>{formatTimeFromIso(ord.createdAt)}</span>
                          <span className="font-bold text-slate-900">
                            Round Total: {formatINR(orderRoundTotal)}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}

                <Button
                  variant="primary"
                  className="w-full mt-2"
                  onClick={() => setActiveTab('menu')}
                  leftIcon={<Plus className="w-4 h-4" />}
                >
                  Add Next Round of Dishes
                </Button>
              </div>
            )}
          </div>
        )}

        {/* ================= TAB: CART (CUSTOMER PHONE & DETAILS COLLECTED HERE) ================= */}
        {activeTab === 'cart' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            {/* Header */}
            <div className="flex items-center justify-between bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-xs">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveTab('menu')}
                  className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Cart ({activeTable.name})</h2>
                  <p className="text-[11px] text-slate-400">
                    {currentTableCart.length} item{currentTableCart.length !== 1 ? 's' : ''}
                  </p>
                </div>
              </div>

              {currentTableCart.length > 0 && (
                <button
                  onClick={() => clearCart(activeTable.id)}
                  title="Clear Cart"
                  className="p-2 text-slate-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Items list */}
            {currentTableCart.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center space-y-3">
                <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto" />
                <p className="text-sm font-semibold text-slate-700">Your cart is empty</p>
                <Button variant="primary" size="sm" onClick={() => setActiveTab('menu')}>
                  Browse Menu
                </Button>
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  {currentTableCart.map((item) => (
                    <div
                      key={item.menuItemId}
                      className="bg-white p-3 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-12 h-12 rounded-xl object-cover border border-slate-100 shrink-0"
                        />
                        <div>
                          <h4 className="text-xs font-bold text-slate-900">{item.name}</h4>
                          <p className="text-xs font-semibold text-slate-500 mt-0.5">
                            {formatINR(item.price)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <QtyStepper
                          size="sm"
                          quantity={item.quantity}
                          onIncrement={() =>
                            updateCartQuantity(activeTable.id, item.menuItemId, 1)
                          }
                          onDecrement={() =>
                            updateCartQuantity(activeTable.id, item.menuItemId, -1)
                          }
                        />
                        <button
                          onClick={() => removeFromCart(activeTable.id, item.menuItemId)}
                          className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Customer Details for WhatsApp e-Bill - Collected Here After Selecting Menu! */}
                <div className="bg-white rounded-2xl p-4 border border-emerald-200/90 shadow-sm space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <MessageCircle className="w-4 h-4 text-emerald-600" />
                      Customer WhatsApp Details
                    </label>
                    <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      wa.me e-bill
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-500">
                    Collected now with menu orders so Cashier can send the itemized bill directly via WhatsApp.
                  </p>

                  <div className="space-y-2">
                    <input
                      type="text"
                      value={cartCustomerName}
                      onChange={(e) => setCartCustomerName(e.target.value)}
                      placeholder="Customer Name (e.g. Rahul Sharma)"
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                    />

                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-xs font-bold text-slate-400 pointer-events-none">+91</span>
                      <input
                        type="tel"
                        maxLength={10}
                        value={cartCustomerPhone}
                        onChange={(e) => setCartCustomerPhone(e.target.value.replace(/\D/g, ''))}
                        placeholder="10-digit WhatsApp Phone Number"
                        className="w-full pl-11 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Special instructions */}
                <div className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-xs">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                    <ClipboardList className="w-3.5 h-3.5 text-emerald-600" />
                    Special instructions for kitchen (optional)
                  </label>
                  <textarea
                    rows={2}
                    value={currentTableInstruction}
                    onChange={(e) => setCartInstruction(activeTable.id, e.target.value)}
                    placeholder="e.g. Less spicy, no garlic, serve with lemon..."
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                {/* Total amount bar */}
                <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-600">Total Order Amount</span>
                  <span className="text-lg font-bold text-slate-900">{formatINR(cartSubtotal)}</span>
                </div>

                {/* Proceed to Kitchen button */}
                <Button
                  variant="primary"
                  className="w-full py-3 text-sm font-semibold rounded-2xl shadow-md"
                  onClick={handleSendOrder}
                  rightIcon={<ChevronRight className="w-4 h-4" />}
                >
                  Send Order to Kitchen
                </Button>
              </>
            )}
          </div>
        )}

        {/* ================= TAB: SUCCESS ================= */}
        {activeTab === 'success' && (
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xl text-center space-y-6 my-auto animate-in zoom-in-95 duration-200">
            {/* Green glowing checkmark circle */}
            <div className="relative w-24 h-24 mx-auto flex items-center justify-center">
              <div className="absolute inset-0 rounded-full bg-emerald-100 animate-ping opacity-30" />
              <div className="w-20 h-20 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-lg shadow-emerald-600/30">
                <CheckCircle className="w-10 h-10" />
              </div>
            </div>

            <div className="space-y-1">
              <h2 className="text-xl font-bold text-slate-900">Order Sent to Kitchen!</h2>
              <p className="text-xs text-slate-500 font-medium">
                {lastSentOrder?.tableName} • Order #{lastSentOrder?.orderNumber} • {lastSentOrder?.items.length} Items •{' '}
                {formatINR(
                  lastSentOrder?.items.reduce((s, i) => s + i.price * i.quantity, 0) || 0
                )}
              </p>
            </div>

            {/* Preparation notice card */}
            <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl p-4 flex items-center gap-3 text-left">
              <div className="w-10 h-10 rounded-xl bg-white text-emerald-600 flex items-center justify-center shrink-0 shadow-2xs">
                <ChefHat className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-emerald-950">Kitchen ticket created</p>
                <p className="text-[11px] text-emerald-700">Order #{lastSentOrder?.orderNumber} is now live on the Kitchen display screen.</p>
              </div>
            </div>

            <div className="space-y-2.5 pt-2">
              <Button
                variant="primary"
                className="w-full py-3 rounded-xl font-semibold"
                onClick={() => setActiveTab('tables')}
              >
                Back to Tables
              </Button>
              <Button
                variant="outline"
                className="w-full py-3 rounded-xl font-semibold"
                onClick={() => {
                  setSelectedTableId(lastSentOrder?.tableId || null);
                  setTableDetailTab('history');
                  setActiveTab('table-detail');
                }}
              >
                View Order Details
              </Button>
            </div>
          </div>
        )}

        {/* ================= TAB 3: ORDERS ================= */}
        {activeTab === 'orders' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Kitchen & Service Orders</h3>
                <p className="text-xs text-slate-500">Live order pipeline & delivery history</p>
              </div>
              {readyOrdersCount > 0 && (
                <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-2.5 py-1 rounded-full animate-pulse border border-emerald-300">
                  {readyOrdersCount} Ready to Serve!
                </span>
              )}
            </div>

            {/* Switcher: Active Live Orders vs Recent Delivered Orders */}
            {(() => {
              const activeOrdersList = orders.filter((o) => o.status !== 'Delivered');
              const deliveredOrdersList = orders.filter((o) => o.status === 'Delivered');

              const filteredActiveOrders = activeOrdersList.filter((o) => {
                if (waiterOrderFilter === 'mine' && currentUser?.name) {
                  return o.createdBy === currentUser.name;
                }
                return true;
              });

              const filteredDeliveredOrders = deliveredOrdersList.filter((o) => {
                if (waiterOrderFilter === 'mine' && currentUser?.name) {
                  return o.createdBy === currentUser.name;
                }
                return true;
              });

              return (
                <>
                  <div className="flex bg-slate-200/70 p-1 rounded-2xl border border-slate-200 shadow-2xs text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => setOrdersViewTab('active')}
                      className={`flex-1 py-2 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                        ordersViewTab === 'active'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5 text-amber-600" />
                      Active ({activeOrdersList.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setOrdersViewTab('delivered')}
                      className={`flex-1 py-2 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                        ordersViewTab === 'delivered'
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-200" />
                      Recently Delivered ({deliveredOrdersList.length})
                    </button>
                  </div>

                  {/* Multi-Waiter Filter */}
                  <div className="flex items-center justify-between bg-white p-2 rounded-xl border border-slate-200 text-xs">
                    <span className="text-slate-500 font-medium">Filter by Waiter:</span>
                    <div className="flex gap-1.5 font-bold">
                      <button
                        type="button"
                        onClick={() => setWaiterOrderFilter('all')}
                        className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                          waiterOrderFilter === 'all'
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        All Waiters
                      </button>
                      <button
                        type="button"
                        onClick={() => setWaiterOrderFilter('mine')}
                        className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                          waiterOrderFilter === 'mine'
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        My Orders ({currentUser?.name || 'Me'})
                      </button>
                    </div>
                  </div>

                  {/* VIEW 1: ACTIVE LIVE ORDERS */}
                  {ordersViewTab === 'active' && (
                    <div className="space-y-3">
                      {filteredActiveOrders.length === 0 ? (
                        <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center space-y-3">
                          <ClipboardList className="w-10 h-10 text-slate-300 mx-auto" />
                          <p className="text-sm font-semibold text-slate-700">No active kitchen orders</p>
                          <p className="text-xs text-slate-400">
                            {waiterOrderFilter === 'mine'
                              ? `You have no active orders in the kitchen. Orders you send will appear here.`
                              : 'Select a table from the Tables tab and take food orders to see live tickets here.'}
                          </p>
                          <Button variant="primary" size="sm" onClick={() => setActiveTab('tables')}>
                            Go to Tables
                          </Button>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {filteredActiveOrders.map((ord) => {
                            const statusColors: Record<string, string> = {
                              Pending: 'bg-amber-50 text-amber-700 border-amber-200',
                              Preparing: 'bg-amber-100 text-amber-800 border-amber-300',
                              Ready: 'bg-emerald-100 text-emerald-800 border-emerald-300',
                              Delivered: 'bg-slate-100 text-slate-700 border-slate-200',
                            };

                            const orderTotal = ord.items.reduce(
                              (sum, i) => sum + i.price * i.quantity,
                              0
                            );

                            return (
                              <div
                                key={ord.id}
                                className={`bg-white rounded-2xl p-4 border shadow-xs space-y-3 ${
                                  ord.status === 'Ready'
                                    ? 'border-emerald-400 ring-2 ring-emerald-200'
                                    : 'border-slate-200/80'
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <div>
                                    <span className="text-xs font-bold text-slate-900">
                                      Order #{ord.orderNumber}
                                    </span>
                                    <span className="text-xs font-bold text-emerald-700 ml-2">
                                      {ord.tableName}
                                    </span>
                                  </div>
                                  <span
                                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                      statusColors[ord.status] || 'bg-slate-100 text-slate-700'
                                    }`}
                                  >
                                    {ord.status}
                                  </span>
                                </div>

                                <div className="flex items-center justify-between text-[11px] text-slate-500">
                                  <span>Waiter: <strong className="text-slate-800">{ord.createdBy}</strong></span>
                                  {ord.customerName && (
                                    <span>Guest: <strong className="text-slate-800">{ord.customerName}</strong></span>
                                  )}
                                </div>

                                <div className="divide-y divide-slate-100 text-xs bg-slate-50/70 p-2.5 rounded-xl border border-slate-100">
                                  {ord.items.map((it, idx) => (
                                    <div key={idx} className="py-1 flex justify-between text-slate-700">
                                      <span>
                                        {it.quantity}x {it.name}
                                      </span>
                                      <span className="font-semibold text-slate-900">
                                        {formatINR(it.price * it.quantity)}
                                      </span>
                                    </div>
                                  ))}
                                </div>

                                <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100 text-slate-500">
                                  <span>{formatTimeFromIso(ord.createdAt)}</span>
                                  <span className="font-bold text-slate-900">{formatINR(orderTotal)}</span>
                                </div>

                                {/* Ready to Deliver Action for Waiter */}
                                {ord.status === 'Ready' && (
                                  <Button
                                    variant="primary"
                                    size="sm"
                                    className="w-full bg-emerald-600 hover:bg-emerald-700 font-bold shadow-xs"
                                    onClick={() => updateOrderStatus(ord.id, 'Delivered')}
                                    leftIcon={<CheckCircle className="w-4 h-4" />}
                                  >
                                    Mark as Delivered to Table
                                  </Button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* VIEW 2: RECENT DELIVERED ORDERS */}
                  {ordersViewTab === 'delivered' && (
                    <div className="space-y-3">
                      {filteredDeliveredOrders.length === 0 ? (
                        <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center space-y-3">
                          <CheckCircle className="w-10 h-10 text-slate-300 mx-auto" />
                          <p className="text-sm font-semibold text-slate-700">No recently delivered orders</p>
                          <p className="text-xs text-slate-400">
                            {waiterOrderFilter === 'mine'
                              ? 'You have not delivered any orders yet in this session.'
                              : 'Orders marked delivered to tables will appear here for easy reference.'}
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {filteredDeliveredOrders.map((ord) => {
                            const orderTotal = ord.items.reduce(
                              (sum, i) => sum + i.price * i.quantity,
                              0
                            );

                            return (
                              <div
                                key={ord.id}
                                className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs space-y-2.5"
                              >
                                <div className="flex items-center justify-between">
                                  <div>
                                    <span className="text-xs font-bold text-slate-900">
                                      Order #{ord.orderNumber}
                                    </span>
                                    <span className="text-xs font-bold text-emerald-700 ml-2">
                                      {ord.tableName}
                                    </span>
                                  </div>
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                                    <CheckCircle className="w-3 h-3" /> Delivered
                                  </span>
                                </div>

                                <div className="flex items-center justify-between text-[11px] text-slate-500">
                                  <span>Served by: <strong className="text-slate-800">{ord.createdBy}</strong></span>
                                  <span>{formatTimeFromIso(ord.updatedAt || ord.createdAt)}</span>
                                </div>

                                <div className="divide-y divide-slate-100 text-xs bg-slate-50/70 p-2.5 rounded-xl border border-slate-100">
                                  {ord.items.map((it, idx) => (
                                    <div key={idx} className="py-1 flex justify-between text-slate-700">
                                      <span>
                                        {it.quantity}x {it.name}
                                      </span>
                                      <span className="font-semibold text-slate-900">
                                        {formatINR(it.price * it.quantity)}
                                      </span>
                                    </div>
                                  ))}
                                </div>

                                <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
                                  <span className="text-[11px] text-slate-400">
                                    {ord.customerName ? `Guest: ${ord.customerName}` : 'Dine-in'}
                                  </span>
                                  <span className="font-bold text-slate-900">{formatINR(orderTotal)}</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        )}
      </main>

      {/* SEATING MODAL: AS REQUESTED, ONLY ASKS FOR NUMBER OF GUESTS */}
      {seatingTable && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-end sm:items-center justify-center z-50 p-4">
          <div className="bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl border border-slate-200 animate-in slide-in-from-bottom duration-200 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Seat Guests</h3>
                <p className="text-xs text-slate-500">
                  {seatingTable.name} • {seatingTable.shape ? `${seatingTable.shape.toUpperCase()} • ` : ''}Max Capacity: {seatingTable.maxCapacity || seatingTable.capacity} Seats
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                <Users className="w-5 h-5" />
              </div>
            </div>

            {/* Guest Count Stepper with strict max capacity limit */}
            {(() => {
              const maxLimit = seatingTable.maxCapacity || seatingTable.capacity || 4;
              return (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-slate-700">
                      Number of People / Guests
                    </label>
                    <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                      Max: {maxLimit} Seats
                    </span>
                  </div>

                  <div className="flex items-center justify-between bg-slate-50 p-3 rounded-2xl border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setGuestCount((prev) => Math.max(1, prev - 1))}
                      className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-100 cursor-pointer shadow-xs"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <div className="text-center">
                      <span className="text-2xl font-bold text-slate-900">{guestCount}</span>
                      <span className="text-xs text-slate-400 block font-medium">Guests</span>
                    </div>
                    <button
                      type="button"
                      disabled={guestCount >= maxLimit}
                      onClick={() => setGuestCount((prev) => Math.min(maxLimit, prev + 1))}
                      className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-all ${
                        guestCount >= maxLimit
                          ? 'bg-slate-100 text-slate-300 border-slate-200 cursor-not-allowed'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer shadow-xs'
                      }`}
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  {guestCount >= maxLimit && (
                    <p className="text-[11px] text-amber-800 font-semibold bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-200 text-center">
                      ⚠️ Table capacity limit reached ({maxLimit} guests max). Cannot add more seats.
                    </p>
                  )}

                  {/* Quick count chips capped at maxLimit */}
                  <div className="flex gap-2 justify-center pt-1 flex-wrap">
                    {[1, 2, 4, 6, 8, 10, 12]
                      .filter((num) => num <= maxLimit)
                      .map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => setGuestCount(num)}
                          className={`px-3 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                            guestCount === num
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {num} Guests
                        </button>
                      ))}
                  </div>
                </div>
              );
            })()}

            {/* Optional Customer Name & WhatsApp Phone for E-Bill */}
            <div className="space-y-2 pt-1 border-t border-slate-100">
              <label className="block text-xs font-semibold text-slate-700">
                Customer Details (for WhatsApp E-Bill)
              </label>
              <input
                type="text"
                value={seatingCustomerName}
                onChange={(e) => setSeatingCustomerName(e.target.value)}
                placeholder="Customer Name (Optional)"
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
              />
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-xs font-bold text-slate-400 pointer-events-none">
                  +91
                </span>
                <input
                  type="tel"
                  maxLength={10}
                  value={seatingCustomerPhone}
                  onChange={(e) => setSeatingCustomerPhone(e.target.value.replace(/\D/g, ''))}
                  placeholder="10-digit WhatsApp Number (Optional)"
                  className="w-full pl-11 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setSeatingTable(null)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                className="flex-1"
                onClick={handleConfirmSeating}
              >
                Seat Table & Take Order
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white border-t border-slate-200/80 px-4 py-2 flex justify-around items-center z-30 shadow-lg">
        <button
          onClick={() => setActiveTab('tables')}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition-colors cursor-pointer ${
            activeTab === 'tables' || activeTab === 'table-detail'
              ? 'text-emerald-600 font-bold'
              : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <LayoutGrid className="w-5 h-5" />
          <span className="text-[10px]">Tables</span>
        </button>

        <button
          onClick={() => setActiveTab('menu')}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition-colors cursor-pointer ${
            activeTab === 'menu' || activeTab === 'cart'
              ? 'text-emerald-600 font-bold'
              : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <UtensilsCrossed className="w-5 h-5" />
          <span className="text-[10px]">Menu</span>
        </button>

        <button
          onClick={() => setActiveTab('orders')}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition-colors relative cursor-pointer ${
            activeTab === 'orders'
              ? 'text-emerald-600 font-bold'
              : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <ClipboardList className="w-5 h-5" />
          <span className="text-[10px]">Orders</span>
          {readyOrdersCount > 0 && (
            <span className="absolute top-0 right-2 w-4 h-4 bg-emerald-600 text-white rounded-full text-[9px] flex items-center justify-center font-bold">
              {readyOrdersCount}
            </span>
          )}
        </button>
      </nav>
    </div>
  );
};
