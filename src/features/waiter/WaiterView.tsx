import React, { useState, useEffect } from 'react';
import { useRestaurant } from '../../context/RestaurantContext';
import { Table, MenuItem, Order } from '../../types';
import { formatINR, formatDate, formatTime, formatTimeFromIso } from '../../lib/formatters';
import {
  Users,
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
  MessageCircle,
  Sparkle,
  Search,
  UtensilsCrossed,
  Check,
  CreditCard,
  UserPlus,
  Flame,
} from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { QtyStepper } from '../../components/common/QtyStepper';
import { BrandLogo } from '../../components/common/BrandLogo';
import { soundService } from '../../lib/sound';

type WaiterNavTab = 'tables' | 'timeline' | 'menu-picker' | 'orders';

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
    selectedPartyId,
    setSelectedPartyId,
    getCartKey,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    setCartInstruction,
    seatGuests,
    sendOrderToKitchen,
    updateOrderStatus,
    updateOrderItemStatus,
    markCustomerFinished,
    loadStarterMenu,
    addToast,
    settings,
    isCloudConnected,
    refreshServerSync,
  } = useRestaurant();

  // Navigation state
  const [navTab, setNavTab] = useState<WaiterNavTab>('tables');
  const [ordersViewTab, setOrdersViewTab] = useState<'active' | 'delivered'>('active');

  // Menu filter state
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Seating Modal state - ONLY asks for number of guests based on table capacity
  const [seatingTable, setSeatingTable] = useState<Table | null>(null);
  const [guestCount, setGuestCount] = useState<number>(2);
  const [isNewPartySeating, setIsNewPartySeating] = useState<boolean>(false);

  // Cart Customer details state - Captured in the timeline basket before sending to kitchen
  const [cartCustomerName, setCartCustomerName] = useState('');
  const [cartCustomerPhone, setCartCustomerPhone] = useState('');

  // Live clock
  const [currentTime, setCurrentTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const activeTable = tables.find((t) => t.id === selectedTableId) || tables[0];
  const activeParties = activeTable?.parties || [];
  const activeParty =
    activeParties.find((p) => p.id === selectedPartyId) ||
    activeParties[0] ||
    undefined;

  // Auto-sync selectedPartyId if invalid or table changes
  useEffect(() => {
    if (activeTable?.parties && activeTable.parties.length > 0) {
      const exists = activeTable.parties.some((p) => p.id === selectedPartyId);
      if (!exists) {
        setSelectedPartyId(activeTable.parties[0].id);
      }
    } else {
      setSelectedPartyId(null);
    }
  }, [activeTable?.id, activeTable?.parties, selectedPartyId, setSelectedPartyId]);

  // Cart scoped to active customer party on table
  const currentCartKey = activeTable
    ? getCartKey(activeTable.id, activeParty?.id)
    : '';
  const currentTableCart =
    (activeTable
      ? carts[currentCartKey] || (activeParty ? [] : carts[activeTable.id])
      : []) || [];
  const currentTableInstruction =
    (activeTable
      ? cartInstructions[currentCartKey] ||
        (activeParty ? '' : cartInstructions[activeTable.id])
      : '') || '';

  // Synchronize cart customer fields with active party / table
  useEffect(() => {
    if (activeParty) {
      setCartCustomerName(activeParty.customerName || '');
      setCartCustomerPhone(activeParty.customerPhone || '');
    } else if (activeTable) {
      setCartCustomerName(activeTable.customerName || '');
      setCartCustomerPhone(activeTable.customerPhone || '');
    }
  }, [activeTable?.id, activeParty?.id, activeParty?.customerName, activeParty?.customerPhone]);

  // Calculate cart subtotal
  const cartSubtotal = currentTableCart.reduce(
    (sum, item) => sum + (Number(item.price) || 0) * (Number(item.quantity) || 1),
    0
  );

  // Active open bill for the current customer party or table session
  const activeBill = activeParty
    ? bills.find(
        (b) =>
          ((activeParty.billId && b.id === activeParty.billId) ||
            (b.partyId === activeParty.id && b.tableId === activeTable?.id)) &&
          b.status === 'Open'
      )
    : bills.find((b) => b.tableId === activeTable?.id && b.status === 'Open');

  // Orders for active party/table
  const activeTableOrders = activeParty
    ? orders.filter(
        (o) =>
          o.tableId === activeTable?.id &&
          (o.partyId === activeParty.id ||
            (activeBill && (activeBill.orderIds || []).includes(o.id)) ||
            (activeParty.billId && o.billId === activeParty.billId)) &&
          (!o.billId || bills.find((b) => b.id === o.billId)?.status === 'Open')
      )
    : activeBill
    ? orders.filter(
        (o) =>
          ((activeBill.orderIds || []).includes(o.id) || o.billId === activeBill.id) &&
          (!o.billId || bills.find((b) => b.id === o.billId)?.status === 'Open')
      )
    : [];

  // Ready orders & individual ready dishes waiting for waiter delivery
  const readyOrdersCount = orders.filter((o) => o.status === 'Ready').length;
  const readyDishesCount = orders
    .filter((o) => o.status !== 'Delivered')
    .reduce(
      (sum, o) => sum + (o.items || []).filter((i) => i.status === 'Ready').length,
      0
    );

  // Sound Alert: Trigger loud alert chime when food items or whole orders become Ready in Kitchen
  const knownReadyItemsRef = React.useRef<Set<string>>(new Set());
  const isInitialMountRef = React.useRef(true);

  useEffect(() => {
    const currentReadyKeys = new Set<string>();
    const newlyReadyDishes: { tableName: string; dishName: string; quantity: number }[] = [];

    orders.forEach((ord) => {
      if (ord.status !== 'Delivered' && ord.status !== 'Cancelled') {
        if (ord.status === 'Ready') {
          currentReadyKeys.add(`order-${ord.id}`);
          if (!knownReadyItemsRef.current.has(`order-${ord.id}`) && !isInitialMountRef.current) {
            newlyReadyDishes.push({
              tableName: ord.tableName || 'Table',
              dishName: `Order #${ord.orderNumber} (All Items)`,
              quantity: ord.items.length,
            });
          }
        }
        (ord.items || []).forEach((item, idx) => {
          if (item.status === 'Ready') {
            const itemKey = `item-${ord.id}-${idx}-${item.name}`;
            currentReadyKeys.add(itemKey);
            if (!knownReadyItemsRef.current.has(itemKey) && !isInitialMountRef.current) {
              newlyReadyDishes.push({
                tableName: ord.tableName || 'Table',
                dishName: item.name,
                quantity: item.quantity,
              });
            }
          }
        });
      }
    });

    if (!isInitialMountRef.current && newlyReadyDishes.length > 0) {
      soundService.playAlert();
      newlyReadyDishes.forEach((d) => {
        addToast({
          title: `🔔 Food Ready: ${d.tableName}`,
          message: `${d.quantity}x ${d.dishName} is cooked & ready for delivery!`,
          type: 'success',
        });
      });
    }

    knownReadyItemsRef.current = currentReadyKeys;
    isInitialMountRef.current = false;
  }, [orders, addToast]);

  // Capacity calculation for seating modal
  const maxTableSeats = seatingTable ? (seatingTable.maxCapacity || seatingTable.capacity || 4) : 4;
  const currentSeatedCount = seatingTable
    ? (seatingTable.parties && seatingTable.parties.length > 0)
      ? seatingTable.parties.reduce((sum, p) => sum + (Number(p.guests) || 0), 0)
      : (seatingTable.currentGuests || 0)
    : 0;
  const availableSeatsCount = isNewPartySeating
    ? Math.max(1, maxTableSeats - currentSeatedCount)
    : maxTableSeats;

  // Generate guest count options from 1 to availableSeatsCount
  const guestOptions = Array.from({ length: availableSeatsCount }, (_, i) => i + 1);

  // Open Seating Modal - Quick tap guest count with accurate max capacity constraint
  const handleOpenSeatingModal = (table: Table, forceNewParty: boolean = false) => {
    setSelectedTableId(table.id);
    setSeatingTable(table);

    const maxCap = table.maxCapacity || table.capacity || 4;
    const seated = (table.parties && table.parties.length > 0)
      ? table.parties.reduce((sum, p) => sum + (Number(p.guests) || 0), 0)
      : (table.currentGuests || 0);
    const remaining = Math.max(1, maxCap - seated);

    if (table.status === 'Empty' && !forceNewParty) {
      setGuestCount(Math.min(2, maxCap));
      setIsNewPartySeating(false);
    } else {
      setGuestCount(Math.min(2, remaining));
      setIsNewPartySeating(true);
    }
  };

  const handleTableClick = (table: Table) => {
    setSelectedTableId(table.id);
    if (table.status === 'Empty') {
      handleOpenSeatingModal(table);
    } else {
      setNavTab('timeline');
    }
  };

  // Confirm seating with only guest count (no name/phone prompts)
  const handleConfirmSeating = () => {
    if (!seatingTable) return;
    const isOccupied = seatingTable.status !== 'Empty';
    const isNew = isOccupied ? isNewPartySeating : false;

    seatGuests(
      seatingTable.id,
      guestCount,
      '', // No initial customer name required at seating
      '', // No initial phone required at seating
      isNew
    );

    setSelectedTableId(seatingTable.id);
    setSeatingTable(null);

    // Seamlessly navigate to the Table Timeline
    setNavTab('timeline');
  };

  // Send Order to Kitchen from Timeline Basket (auto-consolidates rounds into 1 Order & 1 Bill)
  const handleSendOrder = () => {
    if (!activeTable) return;
    if (currentTableCart.length === 0) {
      addToast({
        title: 'Basket is empty',
        message: 'Please add dishes from the menu before sending.',
        type: 'warning',
      });
      return;
    }

    const order = sendOrderToKitchen(
      activeTable.id,
      {
        name: cartCustomerName.trim() || activeParty?.customerName || activeTable.customerName,
        phone: cartCustomerPhone.trim() || activeParty?.customerPhone || activeTable.customerPhone,
      },
      activeParty?.id
    );

    if (order) {
      setNavTab('timeline');
    }
  };

  // Finish dining and send bill to cashier
  const handleSendToBilling = () => {
    if (!activeTable) return;
    markCustomerFinished(activeTable.id, activeParty?.id);
    addToast({
      title: `${activeTable.name} Sent to Billing`,
      message: 'Dining completed. Bill ready at Cashier desk for settlement.',
      type: 'success',
    });
    setNavTab('tables');
  };

  const configuredCategories =
    settings.menuCategories && settings.menuCategories.length > 0
      ? settings.menuCategories
      : ['Starters', 'Main Course', 'Beverages', 'Desserts', 'Breads', 'Biryani', 'Snacks', 'Soups'];
  const menuCategoriesInUse = Array.from(new Set(menu.map((m) => m.category).filter(Boolean)));
  const combinedCategories = Array.from(new Set([...configuredCategories, ...menuCategoriesInUse]));
  const categories = ['All', ...combinedCategories];
  const filteredMenu = menu.filter((item) => {
    const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Calculate live dynamic total of this table (only active, unpaid orders for current seating session)
  const openTableBills = bills.filter((b) => b.tableId === activeTable?.id && b.status === 'Open');
  const openTableOrderIds = new Set(openTableBills.flatMap((b) => b.orderIds || []));
  const totalTableOrders = !activeTable || activeTable.status === 'Empty'
    ? []
    : orders.filter((o) => {
        if (o.tableId !== activeTable.id) return false;
        if (o.status === 'Cancelled') return false;
        if (openTableOrderIds.has(o.id)) return true;
        if (openTableBills.some((b) => b.id === o.billId)) return true;
        if (!o.billId && o.status !== 'Delivered') return true;
        if (activeTable.parties && activeTable.parties.some((p) => p.id === o.partyId)) {
          return !o.billId || bills.find((b) => b.id === o.billId)?.status === 'Open';
        }
        return false;
      });

  const totalTableSubtotal = totalTableOrders.reduce(
    (sum, o) =>
      sum + (o.items || []).reduce((s, it) => s + (Number(it.price) || 0) * (Number(it.quantity) || 1), 0),
    0
  );
  const totalTableTax = Math.round((totalTableSubtotal * (Number(settings.gstPercent) || 5)) / 100);
  const totalTableAmount = !activeTable || activeTable.status === 'Empty'
    ? 0
    : totalTableSubtotal > 0
    ? totalTableSubtotal + totalTableTax
    : (activeBill?.total || 0);

  // Active table seating capacity calculations for sharing
  const activeTableMaxCap = activeTable ? (activeTable.maxCapacity || activeTable.capacity || 4) : 4;
  const activeTableCurrentGuests = activeTable
    ? (activeTable.parties && activeTable.parties.length > 0)
      ? activeTable.parties.reduce((sum, p) => sum + (Number(p.guests) || 0), 0)
      : (activeTable.currentGuests || 0)
    : 0;
  const activeTableRemainingSeats = Math.max(0, activeTableMaxCap - activeTableCurrentGuests);

  return (
    <div className="min-h-screen bg-[#F3FAF6] flex flex-col w-full max-w-lg mx-auto relative shadow-2xl overflow-x-hidden pb-20 selection:bg-emerald-100 font-sans">
      {/* Top Header */}
      <header className="bg-white border-b border-slate-200/80 px-3.5 sm:px-4 py-2.5 sticky top-0 z-30 shadow-2xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <BrandLogo
              logoUrl={settings.logoUrl}
              alt={settings.restaurantName || 'Logo'}
              className="w-8 h-8 rounded-xl bg-emerald-100 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0 overflow-hidden shadow-2xs"
              fallbackIcon={<ChefHat className="w-4 h-4 text-emerald-600" />}
            />
            <div className="min-w-0">
              <h1 className="text-xs sm:text-sm font-black text-slate-900 leading-tight truncate">
                {settings.restaurantName}
              </h1>
              <p className="text-[10px] sm:text-[11px] font-semibold text-emerald-600 flex items-center gap-1 truncate">
                <span>Waiter: {currentUser?.name || 'Staff'}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => {
                refreshServerSync();
                addToast({
                  title: 'Live Sync',
                  message: 'Tables and orders updated from server.',
                  type: 'info',
                });
              }}
              title="Click to refresh tables from kitchen and server"
              className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-pointer"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>Live Sync</span>
            </button>
            <div className="w-7 h-7 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-bold">
              {currentUser?.name ? currentUser.name.charAt(0).toUpperCase() : 'W'}
            </div>
            <button
              onClick={logout}
              title="Logout"
              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Screen Content */}
      <main className="flex-1 p-3 sm:p-4">
        {/* Real-time Kitchen Ready Pickup Alert Banner */}
        {readyDishesCount > 0 && navTab !== 'orders' && (
          <div className="mb-3 p-3 bg-emerald-600 text-white rounded-2xl shadow-md flex items-center justify-between gap-3 animate-in slide-in-from-top-2 duration-150">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
                <ChefHat className="w-4 h-4 animate-bounce" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-black truncate">
                  🔔 {readyDishesCount} {readyDishesCount === 1 ? 'Dish' : 'Dishes'} Ready for Pickup from Kitchen!
                </p>
                <p className="text-[10px] text-emerald-100 truncate">
                  Chefs finished cooking dishes. Tap to pick up &amp; serve.
                </p>
              </div>
            </div>
            <button
              onClick={() => setNavTab('orders')}
              className="px-3 py-1.5 bg-white text-emerald-800 rounded-xl text-xs font-black hover:bg-emerald-50 transition-colors shadow-2xs shrink-0 cursor-pointer"
            >
              Pickup &amp; Serve →
            </button>
          </div>
        )}

        {/* ================= VIEW 1: RESTAURANT TABLES (FLOOR PLAN) ================= */}
        {navTab === 'tables' && (
          <div className="space-y-3.5 animate-in fade-in duration-150">
            {/* Greeting & Quick Floor Stats */}
            <div className="bg-white rounded-2xl p-3 sm:p-3.5 border border-slate-200/80 shadow-xs flex items-center justify-between">
              <div>
                <h2 className="text-xs sm:text-sm font-bold text-slate-900">Dining Floor Tables</h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Tap any table to seat guests, take orders, or add a shared group.
                </p>
              </div>
              <div className="text-right shrink-0">
                <span className="text-[10px] sm:text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200">
                  {tables.filter((t) => t.status === 'Active').length} Active
                </span>
              </div>
            </div>

            {/* Responsive Tables Grid (2 cols on small phones, 3 cols on tablet/desktop) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
              {tables.map((table) => {
                const isActive = table.status === 'Active';
                const isPending = table.status === 'Pending';
                const isEmpty = table.status === 'Empty';

                // Real-time table orders amount
                let tTotal = 0;
                if (!isEmpty) {
                  const openBills = bills.filter((b) => b.tableId === table.id && b.status === 'Open');
                  const openOrderIds = new Set(openBills.flatMap((b) => b.orderIds || []));
                  const tOrders = orders.filter(
                    (o) =>
                      (openOrderIds.has(o.id) || openBills.some((b) => b.id === o.billId)) &&
                      (!o.billId || bills.find((b) => b.id === o.billId)?.status === 'Open')
                  );
                  const tSub = tOrders.reduce(
                    (sum, o) =>
                      sum + (o.items || []).reduce((s, it) => s + (Number(it.price) || 0) * (Number(it.quantity) || 1), 0),
                    0
                  );
                  tTotal = tSub > 0 ? tSub + Math.round((tSub * 5) / 100) : 0;
                }

                const shapeBadge =
                  table.shape === 'long'
                    ? 'Long'
                    : table.shape === 'round'
                    ? 'Round'
                    : table.shape === 'rectangle'
                    ? 'Rect'
                    : table.shape === 'booth'
                    ? 'Booth'
                    : 'Square';

                const tableMax = table.maxCapacity || table.capacity || 4;
                const tableSeated = (table.parties && table.parties.length > 0)
                  ? table.parties.reduce((sum, p) => sum + (Number(p.guests) || 0), 0)
                  : (table.currentGuests || 0);
                const tableRem = Math.max(0, tableMax - tableSeated);

                return (
                  <button
                    key={table.id}
                    onClick={() => handleTableClick(table)}
                    className={`p-3 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center justify-between min-h-[125px] active:scale-98 ${
                      isActive
                        ? 'bg-emerald-50/90 border-emerald-500 shadow-sm ring-2 ring-emerald-400/40'
                        : isPending
                        ? 'bg-amber-50/90 border-amber-500 shadow-sm ring-2 ring-amber-400/40'
                        : 'bg-white border-slate-200/90 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-1 text-slate-700 text-xs font-bold mb-0.5">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      <span>{table.name}</span>
                    </div>

                    <div className="text-[10px] text-slate-400 font-semibold">
                      {shapeBadge} • Max {tableMax}p
                    </div>

                    <div className="text-[11px] text-slate-600 font-medium my-1">
                      {isActive
                        ? `${tableSeated} Guests`
                        : isPending
                        ? 'Bill Ready'
                        : `${table.capacity} Seats`}
                    </div>

                    {/* Shared table spare seats badge */}
                    {isActive && tableRem > 0 && (
                      <span className="text-[9px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.2 rounded-md mb-1">
                        +{tableRem} free
                      </span>
                    )}

                    {tTotal > 0 ? (
                      <div className="text-[11px] font-black text-emerald-800 mb-1">
                        {formatINR(tTotal)}
                      </div>
                    ) : null}

                    <Badge
                      variant={isActive ? 'active' : isPending ? 'pending' : 'empty'}
                      size="sm"
                      dot
                    >
                      {isPending ? 'Bill Ready' : table.status}
                    </Badge>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ================= VIEW 2: GUIDED TABLE ORDER TIMELINE ================= */}
        {navTab === 'timeline' && activeTable && (
          <div className="space-y-3.5 animate-in fade-in duration-150">
            {/* Table Header Bar with Back Button - Fully Mobile Responsive */}
            <div className="bg-white p-3 sm:p-3.5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  onClick={() => setNavTab('tables')}
                  className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h2 className="text-xs sm:text-sm font-black text-slate-900 truncate">
                      {activeTable.name}
                    </h2>
                    <Badge
                      variant={
                        activeTable.status === 'Active'
                          ? 'active'
                          : activeTable.status === 'Pending'
                          ? 'pending'
                          : 'empty'
                      }
                      size="sm"
                    >
                      {activeTable.status === 'Pending' ? 'Bill Ready' : activeTable.status}
                    </Badge>
                  </div>
                  <p className="text-[10px] sm:text-[11px] text-slate-500 font-medium truncate">
                    {activeTableCurrentGuests} of {activeTableMaxCap} Seats Seated
                    {activeTableRemainingSeats > 0 && (
                      <span className="text-blue-600 font-bold ml-1">
                        ({activeTableRemainingSeats} free)
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <div className="text-right shrink-0">
                <span className="text-[9px] sm:text-[10px] text-slate-400 font-semibold block">Table Total</span>
                <span className="text-xs sm:text-sm font-black text-emerald-700">
                  {formatINR(totalTableAmount)}
                </span>
              </div>
            </div>

            {/* Shared Table Section: Customer Groups & + Add New Group Button */}
            <div className="bg-white p-3 rounded-2xl border border-slate-200/80 shadow-2xs space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-emerald-600" />
                  Customer Parties (Separate Bills):
                </span>

                {/* + Add New Customer Group / Share Table Button */}
                {activeTableRemainingSeats > 0 && (
                  <button
                    onClick={() => handleOpenSeatingModal(activeTable, true)}
                    className="px-2 py-1 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-800 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors shrink-0"
                  >
                    <UserPlus className="w-3 h-3 text-emerald-700" />
                    <span>+ Add Group ({activeTableRemainingSeats} free)</span>
                  </button>
                )}
              </div>

              {/* Party Switcher Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                {activeParties.map((p) => {
                  const isSelected = activeParty?.id === p.id;
                  const pOrders = orders.filter(
                    (o) => o.tableId === activeTable.id && o.partyId === p.id
                  );
                  const pSub = pOrders.reduce(
                    (sum, o) =>
                      sum +
                      (o.items || []).reduce((s, it) => s + (Number(it.price) || 0) * (Number(it.quantity) || 1), 0),
                    0
                  );
                  const pTotal = pSub > 0 ? pSub + Math.round((pSub * 5) / 100) : 0;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedPartyId(p.id)}
                      className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                        isSelected
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <span>P{p.partyNumber}: {p.customerName || p.partyName} ({p.guests}p)</span>
                      {pTotal > 0 && (
                        <span
                          className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                            isSelected ? 'bg-emerald-700 text-white' : 'bg-emerald-100 text-emerald-900'
                          }`}
                        >
                          {formatINR(pTotal)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ================= STEP-BY-STEP ORDER TIMELINE ================= */}
            <div className="space-y-3">
              {/* TIMELINE STEP 1: GUESTS SEATED */}
              <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xs shrink-0">
                    <Check className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900">
                      Step 1: Guests Seated on Table
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      {activeParty ? `${activeParty.partyName} (${activeParty.guests} Guests)` : `${activeTableCurrentGuests} Guests`}
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-bold bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded-full border border-emerald-200">
                  Seated
                </span>
              </div>

              {/* TIMELINE STEP 2: CURRENT DRAFT ORDER & BASKET */}
              <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xs shrink-0">
                      2
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-xs font-bold text-slate-900 truncate">
                        Step 2: Food Order & Basket
                      </h3>
                      <p className="text-[10px] text-slate-400 truncate">
                        Select food items and send ticket to the kitchen
                      </p>
                    </div>
                  </div>

                  <Button
                    size="sm"
                    variant="primary"
                    className="bg-emerald-600 hover:bg-emerald-500 text-xs font-bold shrink-0"
                    onClick={() => setNavTab('menu-picker')}
                    leftIcon={<Plus className="w-3.5 h-3.5" />}
                  >
                    Add Dishes
                  </Button>
                </div>

                {/* Items in basket */}
                {currentTableCart.length > 0 ? (
                  <div className="space-y-2.5 pt-2 border-t border-slate-100">
                    <div className="divide-y divide-slate-100 bg-slate-50/70 p-2.5 rounded-xl border border-slate-100 max-h-48 overflow-y-auto">
                      {currentTableCart.map((item) => (
                        <div
                          key={item.menuItemId}
                          className="py-1.5 flex items-center justify-between text-xs gap-2"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {item.image && (
                              <img
                                src={item.image}
                                alt={item.name}
                                className="w-7 h-7 rounded-lg object-cover shrink-0"
                              />
                            )}
                            <span className="font-bold text-slate-800 truncate">{item.name}</span>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <QtyStepper
                              size="sm"
                              quantity={item.quantity}
                              onIncrement={() =>
                                updateCartQuantity(activeTable.id, item.menuItemId, 1, activeParty?.id)
                              }
                              onDecrement={() =>
                                updateCartQuantity(activeTable.id, item.menuItemId, -1, activeParty?.id)
                              }
                            />
                            <span className="font-black text-slate-900 min-w-[44px] text-right">
                              {formatINR(item.price * item.quantity)}
                            </span>
                            <button
                              onClick={() => removeFromCart(activeTable.id, item.menuItemId, activeParty?.id)}
                              className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Customer WhatsApp Details (Collected here before sending to Kitchen) */}
                    <div className="p-2.5 bg-emerald-50/60 rounded-xl border border-emerald-200/80 space-y-2">
                      <label className="text-[10px] font-bold text-emerald-950 flex items-center gap-1">
                        <MessageCircle className="w-3 h-3 text-emerald-700" />
                        Customer WhatsApp Details (for Digital e-Bill)
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={cartCustomerName}
                          onChange={(e) => setCartCustomerName(e.target.value)}
                          placeholder="Customer Name (optional)"
                          className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800"
                        />
                        <div className="relative">
                          <span className="absolute left-2 top-1.5 text-[10px] font-bold text-slate-400 pointer-events-none">+91</span>
                          <input
                            type="tel"
                            maxLength={10}
                            value={cartCustomerPhone}
                            onChange={(e) => setCartCustomerPhone(e.target.value.replace(/\D/g, ''))}
                            placeholder="10-digit WhatsApp Phone"
                            className="pl-8 pr-2 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-800"
                          />
                        </div>
                      </div>

                      {/* Special chef notes */}
                      <input
                        type="text"
                        value={currentTableInstruction}
                        onChange={(e) => setCartInstruction(activeTable.id, e.target.value, activeParty?.id)}
                        placeholder="Chef instructions (e.g. Less spicy, serve hot...)"
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800"
                      />
                    </div>

                    {/* Basket Send Action Button */}
                    <div className="flex items-center justify-between pt-1">
                      <div>
                        <span className="text-[9px] text-slate-400 font-semibold block">Order Total</span>
                        <span className="text-sm sm:text-base font-black text-slate-900">{formatINR(cartSubtotal)}</span>
                      </div>
                      <button
                        onClick={handleSendOrder}
                        className="py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-xl shadow-md flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all"
                      >
                        <ChefHat className="w-4 h-4" />
                        <span>Send to Kitchen</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-4 bg-slate-50/70 rounded-xl border border-dashed border-slate-200">
                    <ShoppingBag className="w-5 h-5 text-slate-300 mx-auto mb-1" />
                    <p className="text-xs text-slate-500 font-semibold">Basket is currently empty</p>
                    <button
                      onClick={() => setNavTab('menu-picker')}
                      className="text-xs text-emerald-600 font-bold hover:underline mt-1 cursor-pointer"
                    >
                      + Tap here to add dishes from menu
                    </button>
                  </div>
                )}
              </div>

              {/* TIMELINE STEP 3: KITCHEN ORDER TICKETS (LIVE STATUS - CONSOLIDATED INTO ONE ORDER) */}
              <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs">
                    3
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900">
                      Step 3: Kitchen Live Tickets ({activeTableOrders.length})
                    </h3>
                    <p className="text-[10px] text-slate-400">
                      Consolidated customer ticket cooking in kitchen
                    </p>
                  </div>
                </div>

                {activeTableOrders.length === 0 ? (
                  <p className="text-xs text-slate-400 italic bg-slate-50 p-3 rounded-xl text-center">
                    No orders sent to kitchen yet for this table.
                  </p>
                ) : (
                  <div className="space-y-2.5 pt-1">
                    {activeTableOrders.map((ord) => {
                      const isPending = ord.status === 'Pending';
                      const isPreparing = ord.status === 'Preparing';
                      const isReady = ord.status === 'Ready';

                      return (
                        <div
                          key={ord.id}
                          className={`p-3 rounded-xl border transition-all space-y-2 ${
                            isReady
                              ? 'bg-emerald-50 border-emerald-400 ring-2 ring-emerald-200 shadow-xs'
                              : isPreparing
                              ? 'bg-blue-50/60 border-blue-200'
                              : isPending
                              ? 'bg-amber-50/60 border-amber-200'
                              : 'bg-slate-50 border-slate-200'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-black text-slate-900">
                              Order #{ord.orderNumber}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                                isReady
                                  ? 'bg-emerald-600 text-white border-emerald-600 animate-pulse'
                                  : isPreparing
                                  ? 'bg-blue-600 text-white border-blue-600'
                                  : isPending
                                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                                  : 'bg-slate-200 text-slate-700 border-slate-300'
                              }`}
                            >
                              {isPreparing ? 'Cooking' : ord.status}
                            </span>
                          </div>

                          {/* Items in this order round with per-item status & serve actions */}
                          <div className="space-y-1.5 pt-1">
                            {(ord.items || []).map((it, idx) => {
                              const itStatus = it.status || ord.status;
                              const isItReady = itStatus === 'Ready';
                              const isItDelivered = itStatus === 'Delivered';
                              const isItPreparing = itStatus === 'Preparing';

                              return (
                                <div
                                  key={idx}
                                  className={`p-2 rounded-xl border flex items-center justify-between gap-2 text-xs transition-all ${
                                    isItReady
                                      ? 'bg-emerald-100/80 border-emerald-300 ring-1 ring-emerald-300'
                                      : isItDelivered
                                      ? 'bg-slate-50/80 border-slate-200 opacity-60'
                                      : 'bg-white border-slate-200'
                                  }`}
                                >
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5 font-bold text-slate-900">
                                      <span className="w-5 h-5 rounded-md bg-slate-100 text-slate-800 text-[10px] flex items-center justify-center font-black">
                                        {it.quantity}×
                                      </span>
                                      <span className="truncate">{it.name}</span>
                                    </div>
                                    <span className="text-[10px] text-slate-500 font-medium">
                                      {isItReady
                                        ? '🔔 Ready for pickup in kitchen'
                                        : isItPreparing
                                        ? '🔥 Cooking in kitchen'
                                        : isItDelivered
                                        ? '✓ Served to customer'
                                        : '⏳ Queued'}
                                    </span>
                                  </div>

                                  <div className="flex items-center gap-1.5 shrink-0">
                                    {isItReady && (
                                      <button
                                        onClick={() => {
                                          updateOrderItemStatus(ord.id, idx, 'Delivered');
                                          addToast({
                                            title: `Dish Delivered`,
                                            message: `${it.name} served to ${ord.tableName}.`,
                                            type: 'success',
                                          });
                                        }}
                                        className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-black text-[11px] shadow-xs flex items-center gap-1 cursor-pointer transition-all active:scale-95"
                                      >
                                        <Check className="w-3 h-3" />
                                        <span>Serve</span>
                                      </button>
                                    )}
                                    {isItDelivered && (
                                      <span className="text-[10px] font-bold text-slate-500 px-2 py-0.5 rounded-full bg-slate-100">
                                        Served
                                      </span>
                                    )}
                                    {!isItReady && !isItDelivered && (
                                      <span className="text-[10px] font-bold text-slate-400">
                                        {formatINR(it.price * it.quantity)}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          {/* Deliver all action if kitchen marked whole order ready */}
                          {isReady && (
                            <button
                              onClick={() => {
                                updateOrderStatus(ord.id, 'Delivered');
                                addToast({
                                  title: `Order #${ord.orderNumber} Delivered`,
                                  message: `Served all dishes to ${ord.tableName}.`,
                                  type: 'success',
                                });
                              }}
                              className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-xl shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <CheckCircle className="w-4 h-4" />
                              <span>Confirm Entire Order Delivered to Table</span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* TIMELINE STEP 4: TABLE ACTIONS (ORDER MORE OR SEND TO BILLING) */}
              <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-xs">
                    4
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900">
                      Step 4: Table Actions & Settlement
                    </h3>
                    <p className="text-[10px] text-slate-400">
                      Add extra food rounds (merges in 1 bill) or send bill to Cashier
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <button
                    onClick={() => setNavTab('menu-picker')}
                    className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Plus className="w-4 h-4 text-emerald-600" />
                    <span>Order More Dishes (Round 2)</span>
                  </button>

                  <button
                    onClick={handleSendToBilling}
                    className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-sm cursor-pointer transition-colors"
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>Send Bill to Cashier &gt;</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= VIEW 3: DISH PICKER DRAWER / MENU ================= */}
        {navTab === 'menu-picker' && activeTable && (
          <div className="space-y-3 animate-in fade-in duration-150">
            {/* Header with back to timeline */}
            <div className="bg-white p-3 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  onClick={() => setNavTab('timeline')}
                  className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="min-w-0">
                  <h2 className="text-xs sm:text-sm font-black text-slate-900 truncate">
                    Menu for {activeTable.name}
                  </h2>
                  <p className="text-[10px] sm:text-[11px] text-slate-400 font-semibold truncate">
                    Tap dishes to add to this table&apos;s basket
                  </p>
                </div>
              </div>

              {currentTableCart.length > 0 && (
                <button
                  onClick={() => setNavTab('timeline')}
                  className="px-2.5 py-1.5 bg-emerald-600 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer shrink-0"
                >
                  Basket ({currentTableCart.reduce((s, i) => s + i.quantity, 0)})
                </button>
              )}
            </div>

            {/* Search Box */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search dish by name or category..."
                className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-2xs"
              />
            </div>

            {/* Category Filter Pills */}
            <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Menu Items List */}
            {menu.length === 0 ? (
              <div className="bg-white rounded-2xl p-6 text-center space-y-3 border border-slate-200">
                <UtensilsCrossed className="w-10 h-10 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-slate-700">No dishes on menu</p>
                <Button variant="primary" size="sm" onClick={loadStarterMenu} leftIcon={<Sparkle className="w-4 h-4" />}>
                  Load Starter Menu
                </Button>
              </div>
            ) : filteredMenu.length === 0 ? (
              <div className="bg-white rounded-2xl p-6 text-center text-xs text-slate-500 border border-slate-200">
                No items found for &quot;{searchQuery}&quot;.
              </div>
            ) : (
              <div className="space-y-2">
                {filteredMenu.map((item) => {
                  const inCart = currentTableCart.find((c) => c.menuItemId === item.id);
                  return (
                    <div
                      key={item.id}
                      className="bg-white p-2.5 sm:p-3 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {item.image && (
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl object-cover border border-slate-100 shrink-0"
                          />
                        )}
                        <div className="min-w-0 truncate">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`w-2 h-2 rounded-full shrink-0 ${
                                item.isVeg ? 'bg-emerald-600' : 'bg-rose-600'
                              }`}
                            />
                            <h4 className="text-xs font-bold text-slate-900 truncate">{item.name}</h4>
                          </div>
                          <p className="text-[10px] text-slate-400 mt-0.5">{item.category}</p>
                          <p className="text-xs font-black text-slate-900 mt-0.5">{formatINR(item.price)}</p>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {inCart ? (
                          <QtyStepper
                            size="sm"
                            quantity={inCart.quantity}
                            onIncrement={() => updateCartQuantity(activeTable.id, item.id, 1, activeParty?.id)}
                            onDecrement={() => updateCartQuantity(activeTable.id, item.id, -1, activeParty?.id)}
                          />
                        ) : (
                          <button
                            onClick={() => addToCart(activeTable.id, item, 1, activeParty?.id)}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1 shadow-2xs transition-all active:scale-95 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Sticky Floating Basket Bar */}
            {currentTableCart.length > 0 && (
              <div className="sticky bottom-2 z-20 animate-in slide-in-from-bottom-2 duration-150">
                <button
                  onClick={() => setNavTab('timeline')}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 text-white p-3.5 rounded-2xl shadow-xl shadow-emerald-700/25 flex items-center justify-between font-bold text-xs sm:text-sm transition-all active:scale-99 cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-emerald-700 text-white flex items-center justify-center text-xs font-black">
                      {currentTableCart.reduce((sum, i) => sum + i.quantity, 0)}
                    </div>
                    <span>Review Basket & Send</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm sm:text-base font-extrabold">{formatINR(cartSubtotal)}</span>
                    <ChevronRight className="w-4 h-4" />
                  </div>
                </button>
              </div>
            )}
          </div>
        )}

        {/* ================= VIEW 4: WAITER ORDERS / KITCHEN TICKETS ================= */}
        {navTab === 'orders' && (
          <div className="space-y-3.5 animate-in fade-in duration-150">
            <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
              <div>
                <h2 className="text-xs sm:text-sm font-bold text-slate-900">Kitchen Orders</h2>
                <p className="text-[11px] text-slate-500">Track preparation status and serve dishes</p>
              </div>
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold">
                <button
                  onClick={() => setOrdersViewTab('active')}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                    ordersViewTab === 'active' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  Active ({orders.filter((o) => o.status !== 'Delivered').length})
                </button>
                <button
                  onClick={() => setOrdersViewTab('delivered')}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                    ordersViewTab === 'delivered' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  Delivered
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              {orders
                .filter((o) => (ordersViewTab === 'active' ? o.status !== 'Delivered' : o.status === 'Delivered'))
                .map((ord) => {
                  const isReady = ord.status === 'Ready';
                  const isPreparing = ord.status === 'Preparing';
                  const isPending = ord.status === 'Pending';

                  return (
                    <div
                      key={ord.id}
                      className={`bg-white p-3.5 rounded-2xl border transition-all space-y-2.5 ${
                        isReady
                          ? 'border-emerald-400 ring-2 ring-emerald-200 shadow-sm'
                          : 'border-slate-200/80 shadow-xs'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black text-slate-900">
                            #{ord.orderNumber}
                          </span>
                          <span className="text-xs font-bold text-slate-700">• {ord.tableName}</span>
                        </div>
                        <Badge
                          variant={isReady ? 'active' : isPreparing ? 'pending' : isPending ? 'pending' : 'empty'}
                          size="sm"
                        >
                          {ord.status}
                        </Badge>
                      </div>

                      {/* Order Items with Per-Dish Ready Status & Quick Serve Actions */}
                      <div className="space-y-1.5 pt-1">
                        {(ord.items || []).map((it, idx) => {
                          const itStatus = it.status || ord.status;
                          const isItReady = itStatus === 'Ready';
                          const isItDelivered = itStatus === 'Delivered';
                          const isItPreparing = itStatus === 'Preparing';

                          return (
                            <div
                              key={idx}
                              className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 text-xs transition-all ${
                                isItReady
                                  ? 'bg-emerald-50 border-emerald-300 ring-1 ring-emerald-300 shadow-2xs'
                                  : isItDelivered
                                  ? 'bg-slate-50 border-slate-200 opacity-60'
                                  : 'bg-white border-slate-200'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="w-5 h-5 rounded-md bg-slate-900 text-white font-black text-[10px] flex items-center justify-center shrink-0">
                                    {it.quantity}×
                                  </span>
                                  <span className="font-bold text-slate-900 truncate">
                                    {it.name}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1.5 mt-1">
                                  {isItReady && (
                                    <span className="text-[10px] font-black text-emerald-700 bg-emerald-100/90 px-2 py-0.5 rounded-md flex items-center gap-1 animate-pulse">
                                      <CheckCircle className="w-3 h-3 text-emerald-600" />
                                      Ready in kitchen!
                                    </span>
                                  )}
                                  {isItPreparing && (
                                    <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md flex items-center gap-1 border border-blue-200">
                                      <Flame className="w-3 h-3 text-blue-600" />
                                      Cooking...
                                    </span>
                                  )}
                                  {isItDelivered && (
                                    <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md flex items-center gap-1">
                                      <Check className="w-3 h-3 text-slate-500" />
                                      Served
                                    </span>
                                  )}
                                  {itStatus === 'Pending' && (
                                    <span className="text-[10px] text-amber-700 font-semibold bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                                      Queued
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                {isItReady && (
                                  <button
                                    onClick={() => {
                                      updateOrderItemStatus(ord.id, idx, 'Delivered');
                                      addToast({
                                        title: `Dish Served to Table`,
                                        message: `${it.name} (${it.quantity}x) served to ${ord.tableName}.`,
                                        type: 'success',
                                      });
                                    }}
                                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-xl shadow-xs flex items-center gap-1 cursor-pointer transition-all active:scale-95"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                    <span>Serve Dish</span>
                                  </button>
                                )}
                                {!isItReady && !isItDelivered && (
                                  <span className="text-xs font-bold text-slate-600">
                                    {formatINR(it.price * it.quantity)}
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Batch Deliver Action for whole order */}
                      {isReady && (
                        <button
                          onClick={() => {
                            updateOrderStatus(ord.id, 'Delivered');
                            addToast({
                              title: `Order #${ord.orderNumber} Delivered`,
                              message: `All dishes served to ${ord.tableName}.`,
                              type: 'success',
                            });
                          }}
                          className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-xl shadow-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-98"
                        >
                          <CheckCircle className="w-4 h-4" />
                          <span>Mark Entire Order Served &amp; Delivered</span>
                        </button>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        )}
      </main>

      {/* Bottom Main Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 max-w-lg mx-auto bg-white border-t border-slate-200 px-6 py-2 z-30 shadow-lg flex items-center justify-around">
        <button
          onClick={() => setNavTab('tables')}
          className={`flex flex-col items-center gap-1 cursor-pointer transition-colors ${
            navTab === 'tables' || navTab === 'timeline' || navTab === 'menu-picker'
              ? 'text-emerald-700 font-bold'
              : 'text-slate-400 font-medium'
          }`}
        >
          <Users className="w-5 h-5" />
          <span className="text-[10px]">Tables & Orders</span>
        </button>

        <button
          onClick={() => setNavTab('orders')}
          className={`flex flex-col items-center gap-1 cursor-pointer relative transition-colors ${
            navTab === 'orders' ? 'text-emerald-700 font-bold' : 'text-slate-400 font-medium'
          }`}
        >
          <ChefHat className="w-5 h-5" />
          <span className="text-[10px]">Kitchen Tickets</span>
          {readyOrdersCount > 0 && (
            <span className="w-2 h-2 rounded-full bg-emerald-500 absolute -top-0.5 right-3 animate-pulse" />
          )}
        </button>
      </nav>

      {/* ================= FAST SEATING POPUP (RESTRICTED TO EXACT AVAILABLE SEATS) ================= */}
      {seatingTable && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 sm:p-6 shadow-2xl border border-slate-200 text-center space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xs">
                  #{seatingTable.number}
                </div>
                <div className="text-left">
                  <h3 className="text-xs sm:text-sm font-black text-slate-900">
                    {isNewPartySeating ? `Add Group to ${seatingTable.name}` : `Seat ${seatingTable.name}`}
                  </h3>
                  <p className="text-[10px] text-slate-500">
                    {seatingTable.shape === 'long'
                      ? 'Long'
                      : seatingTable.shape === 'round'
                      ? 'Round'
                      : seatingTable.shape === 'rectangle'
                      ? 'Rect'
                      : seatingTable.shape === 'booth'
                      ? 'Booth'
                      : 'Square'} • Max {maxTableSeats} Seats ({availableSeatsCount} seats available)
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSeatingTable(null)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Quick Guest Count Selection - ONLY up to availableSeatsCount */}
            <div className="space-y-3">
              <p className="text-xs text-slate-600 font-medium">
                {isNewPartySeating
                  ? `Select number of guests for this new group (Max ${availableSeatsCount}p):`
                  : `How many guests are sitting at ${seatingTable.name} (Max ${maxTableSeats}p)?`}
              </p>

              {/* Fast Tap Guest Count Numbers (Constrained to actual available capacity) */}
              <div
                className={`grid gap-2 ${
                  guestOptions.length <= 2
                    ? 'grid-cols-2'
                    : guestOptions.length <= 4
                    ? 'grid-cols-4'
                    : 'grid-cols-4'
                }`}
              >
                {guestOptions.map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setGuestCount(num)}
                    className={`py-2.5 rounded-xl font-black text-sm transition-all cursor-pointer ${
                      guestCount === num
                        ? 'bg-emerald-600 text-white shadow-md scale-105'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                    }`}
                  >
                    {num}p
                  </button>
                ))}
              </div>

              {/* Fine stepper capped at availableSeatsCount */}
              <div className="flex items-center justify-center gap-3 pt-2">
                <span className="text-xs font-semibold text-slate-500">Or adjust count:</span>
                <QtyStepper
                  quantity={guestCount}
                  min={1}
                  max={availableSeatsCount}
                  onIncrement={() => setGuestCount((g) => Math.min(availableSeatsCount, g + 1))}
                  onDecrement={() => setGuestCount((g) => Math.max(1, g - 1))}
                />
              </div>
            </div>

            <Button
              variant="primary"
              className="w-full py-3 rounded-2xl font-bold bg-emerald-600 hover:bg-emerald-500 shadow-md mt-2"
              onClick={handleConfirmSeating}
            >
              {isNewPartySeating ? 'Seat Group & Take Order >' : 'Confirm & Start Taking Order >'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
