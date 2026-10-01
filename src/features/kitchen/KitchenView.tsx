import React, { useState, useEffect } from 'react';
import { useRestaurant } from '../../context/RestaurantContext';
import { Order, OrderStatus, StockCategory, StockItem } from '../../types';
import { formatINR, formatTimeFromIso } from '../../lib/formatters';
import {
  ChefHat,
  Boxes,
  Search,
  Plus,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Volume2,
  VolumeX,
  Radio,
  Edit2,
  Save,
  TriangleAlert,
  LogOut,
  Sparkle,
  Camera,
  Minus,
  Upload,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';

type KitchenScreen = 'orders' | 'order-details' | 'stock' | 'add-stock' | 'low-stock-alert';

export const KitchenView: React.FC = () => {
  const {
    currentUser,
    logout,
    orders,
    stock,
    updateOrderStatus,
    addStockItem,
    updateStockItem,
    updateStockQuantity,
    restockStockItem,
    deleteStockItem,
    useStockItem,
    loadStarterStock,
    settings,
    updateSettings,
    addToast,
  } = useRestaurant();

  // Kitchen has only Orders and Stock as requested!
  const [currentScreen, setCurrentScreen] = useState<KitchenScreen>('orders');
  const [ordersTab, setOrdersTab] = useState<'active' | 'delivered'>('active');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [orderFilter, setOrderFilter] = useState<'All' | OrderStatus>('All');

  // Stock state
  const [stockSearch, setStockSearch] = useState('');
  const [selectedStockCategory, setSelectedStockCategory] = useState<string>('All');
  const [editingStockId, setEditingStockId] = useState<string | null>(null);
  const [editQty, setEditQty] = useState<number>(0);

  // Stock Restock Modal state (Kitchen staff easily taps to restock)
  const [restockingStockItem, setRestockingStockItem] = useState<StockItem | null>(null);
  const [restockAmount, setRestockAmount] = useState<number>(10);
  const [restockUnitCost, setRestockUnitCost] = useState<number>(0);
  const [restockSupplier, setRestockSupplier] = useState<string>('');

  // Stock Delete Modal state
  const [stockToDelete, setStockToDelete] = useState<StockItem | null>(null);

  // Stock Usage Modal state (Kitchen staff enters how much they took)
  const [usingStockItem, setUsingStockItem] = useState<StockItem | null>(null);
  const [useAmount, setUseAmount] = useState<number>(1);
  const [useReason, setUseReason] = useState<string>('');

  // Add stock form state
  const [newStockName, setNewStockName] = useState('');
  const [newStockCategory, setNewStockCategory] = useState<StockCategory>('Vegetables');
  const [newStockQty, setNewStockQty] = useState<number>(10);
  const [newStockUnit, setNewStockUnit] = useState<string>('kg');
  const [customUnit, setCustomUnit] = useState<string>('');
  const [newStockAlert, setNewStockAlert] = useState<number>(3);
  const [newStockUnitPrice, setNewStockUnitPrice] = useState<number>(40);
  const [newStockPhoto, setNewStockPhoto] = useState<string>('');

  // Camera capture handler
  const handlePhotoCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewStockPhoto(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Quick sound alert toggle
  const soundEnabled = settings.soundAlerts;
  const toggleSound = () => {
    updateSettings({ soundAlerts: !soundEnabled });
    addToast({
      title: soundEnabled ? 'Sound alerts muted' : 'Sound alerts enabled',
      type: 'info',
    });
  };

  // Active Kitchen orders - Delivered orders are strictly excluded and removed from Kitchen Display!
  const activeKitchenOrders = orders.filter((o) => o.status !== 'Delivered');
  const deliveredOrders = orders.filter((o) => o.status === 'Delivered');

  // Orders counts strictly for active kitchen pipeline
  const pendingCount = activeKitchenOrders.filter((o) => o.status === 'Pending').length;
  const preparingCount = activeKitchenOrders.filter((o) => o.status === 'Preparing').length;
  const readyCount = activeKitchenOrders.filter((o) => o.status === 'Ready').length;
  const totalCount = activeKitchenOrders.length;

  // Filtered active kitchen orders
  const filteredOrders = activeKitchenOrders.filter((o) => {
    if (orderFilter === 'All') return true;
    return o.status === orderFilter;
  });

  // Low stock items
  const lowStockItems = stock.filter((s) => s.quantity <= s.alertLevel);

  // Filtered stock
  const filteredStock = stock.filter((s) => {
    const matchesCategory =
      selectedStockCategory === 'All' || s.category === selectedStockCategory;
    const matchesSearch = s.name.toLowerCase().includes(stockSearch.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const stockCategories = ['All', 'Vegetables', 'Meat', 'Dairy', 'Grains', 'Spices', 'Others'];

  // Handle Add Stock with photo and custom/standard unit
  const handleSaveStock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStockName.trim()) return;

    const finalUnit =
      newStockUnit === 'custom' ? customUnit.trim() || 'unit' : newStockUnit;

    const defaultImages: Record<string, string> = {
      Vegetables:
        'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=200&q=80',
      Meat: 'https://images.unsplash.com/photo-1604503468506-a8da13d82791?auto=format&fit=crop&w=200&q=80',
      Dairy: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=200&q=80',
      Grains: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=200&q=80',
      Spices: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=200&q=80',
      Others: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=200&q=80',
    };

    addStockItem({
      name: newStockName.trim(),
      category: newStockCategory,
      quantity: Number(newStockQty),
      unit: finalUnit,
      alertLevel: Number(newStockAlert) || 5,
      unitPrice: Number(newStockUnitPrice) || 0,
      image: newStockPhoto || defaultImages[newStockCategory] || defaultImages.Vegetables,
    });

    addToast({
      title: 'Stock Added',
      message: `${newStockName} (${newStockQty} ${finalUnit}) added to kitchen inventory.`,
      type: 'success',
    });

    setNewStockName('');
    setNewStockPhoto('');
    setCustomUnit('');
    setCurrentScreen('stock');
  };

  // Handle Kitchen Staff using stock
  const handleConfirmUseStock = () => {
    if (!usingStockItem) return;
    const success = useStockItem(usingStockItem.id, useAmount, useReason);
    if (success) {
      setUsingStockItem(null);
      setUseAmount(1);
      setUseReason('');
    }
  };

  // Handle Kitchen Staff restocking item
  const handleConfirmRestock = () => {
    if (!restockingStockItem) return;
    const success = restockStockItem(
      restockingStockItem.id,
      restockAmount,
      restockUnitCost,
      restockSupplier
    );
    if (success) {
      setRestockingStockItem(null);
      setRestockAmount(10);
      setRestockUnitCost(0);
      setRestockSupplier('');
    }
  };

  // Keep selectedOrder in sync with orders list
  useEffect(() => {
    if (selectedOrder) {
      const updated = orders.find((o) => o.id === selectedOrder.id);
      if (updated) setSelectedOrder(updated);
    }
  }, [orders, selectedOrder]);

  return (
    <div className="min-h-screen bg-[#F3FAF6] flex flex-col max-w-md mx-auto relative shadow-2xl overflow-x-hidden pb-20">
      {/* Top Header with Chef details and Logout button */}
      <header className="bg-white border-b border-slate-200/80 px-4 py-3 sticky top-0 z-30 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-700">
            <ChefHat className="w-4 h-4 text-emerald-600" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-slate-900 leading-tight">
              {currentScreen === 'stock' || currentScreen === 'add-stock' || currentScreen === 'low-stock-alert'
                ? 'Stock Management'
                : 'Incoming Orders'}
            </h1>
            <p className="text-[11px] text-emerald-600 font-medium">Chef {currentUser?.name || 'Suresh'} • Kitchen</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Sound Alert Toggle */}
          <button
            onClick={toggleSound}
            title={soundEnabled ? 'Mute Chimes' : 'Enable Chimes'}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-400" />
            )}
          </button>

          {/* User Avatar */}
          <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-bold shadow-xs">
            {currentUser?.name ? currentUser.name.charAt(0).toUpperCase() : 'K'}
          </div>

          {/* Logout Button (identical to Waiter portal) */}
          <button
            onClick={logout}
            title="Logout"
            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content Areas */}
      <main className="flex-1 p-4">
        {/* ================= SCREEN 1: ORDERS ================= */}
        {currentScreen === 'orders' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            {/* Orders Section Switcher: Active Kitchen vs Delivered to Waiters */}
            <div className="flex bg-slate-200/70 p-1 rounded-2xl border border-slate-200 shadow-2xs text-xs font-bold">
              <button
                type="button"
                onClick={() => setOrdersTab('active')}
                className={`flex-1 py-2 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  ordersTab === 'active'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                Active Kitchen ({activeKitchenOrders.length})
              </button>
              <button
                type="button"
                onClick={() => setOrdersTab('delivered')}
                className={`flex-1 py-2 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  ordersTab === 'delivered'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-200" />
                Delivered to Waiters ({deliveredOrders.length})
              </button>
            </div>

            {/* TAB A: ACTIVE KITCHEN PIPELINE (Pending, Preparing, Ready ONLY) */}
            {ordersTab === 'active' && (
              <div className="space-y-4">
                {/* Live Status Row */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                    </span>
                    <span className="text-xs font-bold text-slate-900">Live Kitchen Display</span>
                  </div>
                  <span className="text-[11px] text-slate-500 font-medium">
                    {activeKitchenOrders.length} active order{activeKitchenOrders.length !== 1 ? 's' : ''}
                  </span>
                </div>

                {/* 4 Summary Stat Tiles */}
                <div className="grid grid-cols-4 gap-2">
                  <button
                    onClick={() => setOrderFilter('Pending')}
                    className={`p-2.5 rounded-2xl border text-center transition-all cursor-pointer ${
                      orderFilter === 'Pending'
                        ? 'bg-amber-100/80 border-amber-400 ring-2 ring-amber-300'
                        : 'bg-white border-slate-200/90 hover:bg-amber-50/50'
                    }`}
                  >
                    <span className="text-lg font-bold text-amber-600 block leading-none mb-1">
                      {pendingCount}
                    </span>
                    <span className="text-[10px] font-bold text-slate-600 uppercase tracking-tight">Pending</span>
                  </button>

                  <button
                    onClick={() => setOrderFilter('Preparing')}
                    className={`p-2.5 rounded-2xl border text-center transition-all cursor-pointer ${
                      orderFilter === 'Preparing'
                        ? 'bg-amber-100/80 border-amber-400 ring-2 ring-amber-300'
                        : 'bg-white border-slate-200/90 hover:bg-amber-50/50'
                    }`}
                  >
                    <span className="text-lg font-bold text-amber-700 block leading-none mb-1">
                      {preparingCount}
                    </span>
                    <span className="text-[10px] font-bold text-slate-600 uppercase tracking-tight">Cooking</span>
                  </button>

                  <button
                    onClick={() => setOrderFilter('Ready')}
                    className={`p-2.5 rounded-2xl border text-center transition-all cursor-pointer ${
                      orderFilter === 'Ready'
                        ? 'bg-emerald-100/80 border-emerald-400 ring-2 ring-emerald-300'
                        : 'bg-white border-slate-200/90 hover:bg-emerald-50/50'
                    }`}
                  >
                    <span className="text-lg font-bold text-emerald-600 block leading-none mb-1">
                      {readyCount}
                    </span>
                    <span className="text-[10px] font-bold text-slate-600 uppercase tracking-tight">Ready</span>
                  </button>

                  <button
                    onClick={() => setOrderFilter('All')}
                    className={`p-2.5 rounded-2xl border text-center transition-all cursor-pointer ${
                      orderFilter === 'All'
                        ? 'bg-slate-100 border-slate-400 ring-2 ring-slate-300'
                        : 'bg-white border-slate-200/90 hover:bg-slate-50'
                    }`}
                  >
                    <span className="text-lg font-bold text-slate-800 block leading-none mb-1">
                      {totalCount}
                    </span>
                    <span className="text-[10px] font-bold text-slate-600 uppercase tracking-tight">Total</span>
                  </button>
                </div>

                {/* Filter Chips */}
                <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                  {(['All', 'Pending', 'Preparing', 'Ready'] as const).map((filter) => (
                    <button
                      key={filter}
                      onClick={() => setOrderFilter(filter)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                        orderFilter === filter
                          ? 'bg-slate-900 text-white shadow-xs font-semibold'
                          : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {filter} {filter === 'Pending' && pendingCount > 0 ? `(${pendingCount})` : ''}
                    </button>
                  ))}
                </div>

                {/* Active Orders List */}
                {filteredOrders.length === 0 ? (
                  <div className="bg-white rounded-3xl p-8 border border-slate-200 text-center space-y-3 shadow-xs">
                    <ChefHat className="w-12 h-12 text-slate-300 mx-auto" />
                    <h3 className="text-base font-bold text-slate-800">No Kitchen Orders</h3>
                    <p className="text-xs text-slate-400 max-w-xs mx-auto">
                      {orderFilter === 'All'
                        ? 'No incoming kitchen orders at the moment. As soon as a waiter sends an order from a table, it will appear here in real time.'
                        : `No orders currently matching status: ${orderFilter}.`}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredOrders.map((order) => {
                      const isPending = order.status === 'Pending';
                      const isPreparing = order.status === 'Preparing';
                      const isReady = order.status === 'Ready';

                      return (
                        <div
                          key={order.id}
                          className={`bg-white rounded-2xl p-4 border transition-all shadow-xs space-y-3 ${
                            isPending
                              ? 'border-amber-300 ring-1 ring-amber-200/70 bg-gradient-to-br from-amber-50/20 to-white'
                              : isPreparing
                              ? 'border-amber-200'
                              : 'border-slate-200/90'
                          }`}
                        >
                          {/* Top Bar: Table & Status */}
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-slate-900">
                                {order.tableName}
                              </span>
                              <span className="text-xs font-semibold text-slate-400">
                                #{order.orderNumber}
                              </span>
                            </div>
                            <Badge
                              variant={isReady ? 'success' : isPending ? 'warning' : 'info'}
                              size="sm"
                              dot
                            >
                              {order.status}
                            </Badge>
                          </div>

                          {/* Customer Info & Time */}
                          <div className="flex items-center justify-between text-[11px] text-slate-500">
                            <div className="flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-slate-400" />
                              <span>{formatTimeFromIso(order.createdAt)}</span>
                            </div>
                            {order.customerName && (
                              <span className="font-semibold text-slate-700">
                                Guest: {order.customerName}
                              </span>
                            )}
                            <span className="text-slate-400">By {order.createdBy}</span>
                          </div>

                          {/* Items List */}
                          <div className="bg-slate-50/80 rounded-xl p-3 divide-y divide-slate-200/60 text-xs">
                            {order.items.map((item, idx) => (
                              <div key={idx} className="py-1 flex justify-between items-center text-slate-800">
                                <span className="font-bold flex items-center gap-2">
                                  <span className="w-5 h-5 rounded-md bg-white border border-slate-200 flex items-center justify-center text-slate-700 text-[11px]">
                                    {item.quantity}x
                                  </span>
                                  <span>{item.name}</span>
                                </span>
                                <span className="text-[11px] text-slate-500">
                                  {formatINR(item.price * item.quantity)}
                                </span>
                              </div>
                            ))}
                          </div>

                          {/* Special instructions */}
                          {order.instructions && (
                            <div className="bg-amber-50/80 border border-amber-200/70 p-2.5 rounded-xl text-xs text-amber-900 flex items-start gap-2">
                              <span className="font-bold shrink-0">Note:</span>
                              <span className="italic">{order.instructions}</span>
                            </div>
                          )}

                          {/* Status Transition Action Buttons */}
                          <div className="flex gap-2 pt-1">
                            {isPending && (
                              <Button
                                variant="primary"
                                size="sm"
                                className="flex-1 bg-amber-600 hover:bg-amber-700 border-amber-600 font-semibold"
                                onClick={() => updateOrderStatus(order.id, 'Preparing')}
                                leftIcon={<ChefHat className="w-4 h-4" />}
                              >
                                Start Preparing
                              </Button>
                            )}

                            {isPreparing && (
                              <Button
                                variant="primary"
                                size="sm"
                                className="flex-1 bg-emerald-600 hover:bg-emerald-700 border-emerald-600 font-semibold"
                                onClick={() => updateOrderStatus(order.id, 'Ready')}
                                leftIcon={<CheckCircle2 className="w-4 h-4" />}
                              >
                                Mark as Ready
                              </Button>
                            )}

                            {isReady && (
                              <div className="flex-1 bg-emerald-50 border border-emerald-200 py-2 rounded-xl text-center text-xs font-bold text-emerald-800 flex items-center justify-center gap-1.5">
                                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                Ready for Waiter Delivery
                              </div>
                            )}

                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedOrder(order);
                                setCurrentScreen('order-details');
                              }}
                            >
                              View Details
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB B: RECENT DELIVERED ORDERS TO WAITERS */}
            {ordersTab === 'delivered' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Recent Orders Delivered to Waiters
                  </h3>
                  <span className="text-[11px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                    {deliveredOrders.length} Completed
                  </span>
                </div>

                {deliveredOrders.length === 0 ? (
                  <div className="bg-white rounded-3xl p-8 border border-slate-200 text-center space-y-3 shadow-xs">
                    <CheckCircle2 className="w-12 h-12 text-slate-300 mx-auto" />
                    <h3 className="text-base font-bold text-slate-800">No Delivered Orders Yet</h3>
                    <p className="text-xs text-slate-400 max-w-xs mx-auto">
                      When waiters deliver prepared dishes to customer tables, the delivered orders will be archived and displayed here.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {deliveredOrders.map((order) => {
                      const totalAmt = order.items.reduce((s, i) => s + i.price * i.quantity, 0);
                      return (
                        <div
                          key={order.id}
                          className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs space-y-3"
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <span className="text-sm font-bold text-slate-900">
                                {order.tableName}
                              </span>
                              <span className="text-xs font-semibold text-slate-400 ml-2">
                                #{order.orderNumber}
                              </span>
                            </div>
                            <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" /> Delivered
                            </span>
                          </div>

                          <div className="flex items-center justify-between text-[11px] text-slate-500">
                            <div className="flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-slate-400" />
                              <span>{formatTimeFromIso(order.updatedAt || order.createdAt)}</span>
                            </div>
                            <span className="text-slate-600 font-medium">Delivered by: <strong className="text-slate-800">{order.createdBy}</strong></span>
                            <span className="font-bold text-slate-900">{formatINR(totalAmt)}</span>
                          </div>

                          <div className="bg-slate-50 rounded-xl p-3 divide-y divide-slate-200/60 text-xs">
                            {order.items.map((item, idx) => (
                              <div key={idx} className="py-1 flex justify-between items-center text-slate-700">
                                <span>
                                  {item.quantity}x {item.name}
                                </span>
                                <span className="font-semibold text-slate-800">
                                  {formatINR(item.price * item.quantity)}
                                </span>
                              </div>
                            ))}
                          </div>

                          <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-100 text-slate-400">
                            <span>{order.customerName ? `Guest: ${order.customerName}` : 'Dine-in guest'}</span>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedOrder(order);
                                setCurrentScreen('order-details');
                              }}
                              className="text-emerald-700 hover:text-emerald-800 font-bold cursor-pointer"
                            >
                              View Summary &gt;
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ================= SCREEN 2: ORDER DETAILS ================= */}
        {currentScreen === 'order-details' && selectedOrder && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div className="flex items-center justify-between bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentScreen('orders')}
                  className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Order #{selectedOrder.orderNumber}
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    {selectedOrder.tableName} • {formatTimeFromIso(selectedOrder.createdAt)}
                  </p>
                </div>
              </div>
              <Badge
                variant={
                  selectedOrder.status === 'Ready'
                    ? 'success'
                    : selectedOrder.status === 'Pending'
                    ? 'warning'
                    : 'info'
                }
                size="sm"
              >
                {selectedOrder.status}
              </Badge>
            </div>

            {/* Customer Details */}
            {selectedOrder.customerName && (
              <div className="bg-white rounded-2xl p-4 border border-slate-200 space-y-1">
                <p className="text-xs text-slate-500 font-medium">Customer Contact</p>
                <p className="text-sm font-bold text-slate-900">{selectedOrder.customerName}</p>
                {selectedOrder.customerPhone && (
                  <p className="text-xs text-emerald-700 font-semibold">+91 {selectedOrder.customerPhone}</p>
                )}
              </div>
            )}

            {/* Items Breakdown */}
            <div className="bg-white rounded-2xl p-4 border border-slate-200 space-y-3">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Recipe Items & Quantities
              </h3>
              <div className="divide-y divide-slate-100">
                {selectedOrder.items.map((it, idx) => (
                  <div key={idx} className="py-2.5 flex justify-between items-center text-xs">
                    <div>
                      <span className="font-bold text-slate-900 block">{it.name}</span>
                      <span className="text-[11px] text-slate-400">Unit: {it.variant || 'Regular'}</span>
                    </div>
                    <span className="text-sm font-bold text-slate-900 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200">
                      {it.quantity} Portion{it.quantity > 1 ? 's' : ''}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Order Action Button */}
            <div className="pt-2">
              {selectedOrder.status === 'Pending' && (
                <Button
                  variant="primary"
                  className="w-full py-3 bg-amber-600 hover:bg-amber-700 border-amber-600"
                  onClick={() => {
                    updateOrderStatus(selectedOrder.id, 'Preparing');
                    setCurrentScreen('orders');
                  }}
                  leftIcon={<ChefHat className="w-5 h-5" />}
                >
                  Start Preparing Now
                </Button>
              )}

              {selectedOrder.status === 'Preparing' && (
                <Button
                  variant="primary"
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 border-emerald-600"
                  onClick={() => {
                    updateOrderStatus(selectedOrder.id, 'Ready');
                    setCurrentScreen('orders');
                  }}
                  leftIcon={<CheckCircle2 className="w-5 h-5" />}
                >
                  Mark Order as Ready
                </Button>
              )}

              {selectedOrder.status === 'Ready' && (
                <Button
                  variant="outline"
                  className="w-full py-3"
                  onClick={() => setCurrentScreen('orders')}
                >
                  Back to Orders List
                </Button>
              )}
            </div>
          </div>
        )}

        {/* ================= SCREEN 3: STOCK MANAGEMENT ================= */}
        {currentScreen === 'stock' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            {/* Low stock warning banner if any */}
            {lowStockItems.length > 0 && (
              <button
                onClick={() => setCurrentScreen('low-stock-alert')}
                className="w-full bg-rose-50 border border-rose-200 rounded-2xl p-3.5 flex items-center justify-between text-left cursor-pointer hover:bg-rose-100/60 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                    <TriangleAlert className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-rose-900">
                      {lowStockItems.length} Item{lowStockItems.length > 1 ? 's' : ''} Running Low!
                    </h4>
                    <p className="text-[11px] text-rose-600">
                      Ingredients below alert threshold.
                    </p>
                  </div>
                </div>
                <Badge variant="danger" size="sm">
                  View
                </Badge>
              </button>
            )}

            {/* Search Box & Add Stock Button */}
            <div className="flex gap-2">
              <div className="relative flex-1">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Search className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  value={stockSearch}
                  onChange={(e) => setStockSearch(e.target.value)}
                  placeholder="Search ingredients..."
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-2xs"
                />
              </div>

              <button
                onClick={() => setCurrentScreen('add-stock')}
                className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add</span>
              </button>
            </div>

            {/* Category Filter Chips */}
            <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {stockCategories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedStockCategory(cat)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                    selectedStockCategory === cat
                      ? 'bg-emerald-600 text-white shadow-xs font-semibold'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Stock Items List or Empty State */}
            {stock.length === 0 ? (
              <div className="bg-white rounded-3xl p-6 border border-slate-200 text-center space-y-4 shadow-xs">
                <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 mx-auto">
                  <Boxes className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Inventory is Empty</h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                    No dummy stock items are loaded. You can add ingredients or load starter restaurant ingredients to test recipe tracking.
                  </p>
                </div>
                <div className="flex flex-col gap-2 pt-2">
                  <Button
                    variant="primary"
                    size="sm"
                    className="w-full"
                    onClick={loadStarterStock}
                    leftIcon={<Sparkle className="w-4 h-4" />}
                  >
                    Load Essential Ingredients
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => setCurrentScreen('add-stock')}
                    leftIcon={<Plus className="w-4 h-4" />}
                  >
                    + Add New Stock Item
                  </Button>
                </div>
              </div>
            ) : filteredStock.length === 0 ? (
              <div className="bg-white rounded-2xl p-6 text-center text-xs text-slate-500 border border-slate-200">
                No stock items matching &quot;{stockSearch}&quot;.
              </div>
            ) : (
              <div className="space-y-3 pb-6">
                {filteredStock.map((item) => {
                  const isLow = item.quantity <= item.alertLevel;

                  return (
                    <div
                      key={item.id}
                      className={`bg-white p-3.5 rounded-2xl border transition-all shadow-xs space-y-3 ${
                        isLow ? 'border-rose-300 ring-1 ring-rose-200/60' : 'border-slate-200/90'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-12 h-12 rounded-xl object-cover border border-slate-100 shrink-0"
                          />
                          <div>
                            <div className="flex items-center gap-1.5">
                              <h4 className="text-sm font-bold text-slate-900">{item.name}</h4>
                              {isLow ? (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-rose-100 text-rose-700">
                                  Low Stock
                                </span>
                              ) : (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  Available
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-400 mt-0.5">{item.category}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-xs font-bold text-slate-900">
                                {item.quantity} {item.unit}
                              </span>
                              <span className="text-[11px] text-slate-400">
                                • Alert: ≤{item.alertLevel} {item.unit}
                              </span>
                              {item.unitPrice ? (
                                <span className="text-[11px] text-emerald-700 font-semibold">
                                  • {formatINR(item.unitPrice)}/{item.unit}
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </div>

                        <button
                          onClick={() => setStockToDelete(item)}
                          className="p-1.5 text-slate-300 hover:text-rose-500 rounded-lg transition-colors cursor-pointer"
                          title="Delete ingredient"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Touch-Friendly Phone Actions: + Restock, - Use */}
                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                        <button
                          onClick={() => {
                            setRestockingStockItem(item);
                            setRestockAmount(10);
                            setRestockUnitCost(item.unitPrice || 0);
                            setRestockSupplier('');
                          }}
                          className="w-full py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs active:scale-98"
                        >
                          <Plus className="w-4 h-4 text-emerald-600" />
                          <span>+ Restock</span>
                        </button>

                        <button
                          onClick={() => {
                            setUsingStockItem(item);
                            setUseAmount(1);
                            setUseReason('');
                          }}
                          className="w-full py-2 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs active:scale-98"
                        >
                          <Minus className="w-4 h-4 text-amber-600" />
                          <span>- Use Stock</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ================= SCREEN 4: ADD STOCK ================= */}
        {currentScreen === 'add-stock' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div className="flex items-center gap-2 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
              <button
                onClick={() => setCurrentScreen('stock')}
                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h2 className="text-base font-bold text-slate-900">Add Stock Item</h2>
                <p className="text-[11px] text-slate-400">Add kitchen ingredients with alert levels</p>
              </div>
            </div>

            <form
              onSubmit={handleSaveStock}
              className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-3.5"
            >
              {/* Photo of Stock - Camera capture or file upload */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Photo of Stock (Use Camera or Upload)
                </label>
                <div className="flex items-center gap-3">
                  {newStockPhoto ? (
                    <div className="relative w-16 h-16 rounded-2xl overflow-hidden border-2 border-emerald-500 shrink-0">
                      <img
                        src={newStockPhoto}
                        alt="Captured stock"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setNewStockPhoto('')}
                        className="absolute top-1 right-1 w-5 h-5 bg-rose-600 text-white rounded-full flex items-center justify-center text-[10px] font-bold cursor-pointer"
                        title="Remove photo"
                      >
                        ✕
                      </button>
                    </div>
                  ) : null}

                  <label className="flex-1 flex flex-col items-center justify-center p-3 bg-slate-50 border-2 border-dashed border-slate-300 rounded-2xl hover:bg-emerald-50/50 hover:border-emerald-400 cursor-pointer transition-colors text-center">
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handlePhotoCapture}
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Item / Ingredient Name
                </label>
                <input
                  type="text"
                  required
                  value={newStockName}
                  onChange={(e) => setNewStockName(e.target.value)}
                  placeholder="e.g. Tomatoes, Basmati Rice, Paneer, Milk"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    value={newStockCategory}
                    onChange={(e) => setNewStockCategory(e.target.value as StockCategory)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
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
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Unit of Measurement
                  </label>
                  <select
                    value={newStockUnit}
                    onChange={(e) => setNewStockUnit(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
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
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Custom Desired Unit
                  </label>
                  <input
                    type="text"
                    required
                    value={customUnit}
                    onChange={(e) => setCustomUnit(e.target.value)}
                    placeholder="e.g. cans, bunches, crates, boxes"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              )}

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Quantity
                  </label>
                  <input
                    type="number"
                    min={0.1}
                    step="any"
                    required
                    value={newStockQty}
                    onChange={(e) => setNewStockQty(Number(e.target.value))}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Alert Level
                  </label>
                  <input
                    type="number"
                    min={0.1}
                    step="any"
                    required
                    value={newStockAlert}
                    onChange={(e) => setNewStockAlert(Number(e.target.value))}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Price (₹/{newStockUnit === 'custom' ? customUnit || 'unit' : newStockUnit})
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={newStockUnitPrice}
                    onChange={(e) => setNewStockUnitPrice(Number(e.target.value))}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="pt-2 flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => setCurrentScreen('stock')}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" className="flex-1">
                  Save Stock Item
                </Button>
              </div>
            </form>
          </div>
        )}

        {/* ================= MODAL: RESTOCK STOCK (Kitchen staff quick restock) ================= */}
        {restockingStockItem && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in">
            <div className="bg-white rounded-3xl p-5 max-w-sm w-full shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-3">
                  <img
                    src={restockingStockItem.image}
                    alt={restockingStockItem.name}
                    className="w-10 h-10 rounded-xl object-cover border border-slate-100"
                  />
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Restock {restockingStockItem.name}</h3>
                    <p className="text-[11px] text-slate-500">
                      Current: <strong className="text-emerald-700">{restockingStockItem.quantity} {restockingStockItem.unit}</strong>
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setRestockingStockItem(null)}
                  className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Add Quantity ({restockingStockItem.unit})
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0.1}
                      step="any"
                      value={restockAmount}
                      onChange={(e) => setRestockAmount(Number(e.target.value))}
                      className="flex-1 p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <span className="text-xs font-bold text-slate-500 px-3 py-2.5 bg-slate-100 rounded-xl border border-slate-200">
                      {restockingStockItem.unit}
                    </span>
                  </div>

                  {/* Quick Preset Chips for phone */}
                  <div className="flex gap-1.5 mt-2 flex-wrap">
                    {[5, 10, 25, 50, 100].map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => setRestockAmount(q)}
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                          restockAmount === q
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        +{q} {restockingStockItem.unit}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Purchase Price (₹/{restockingStockItem.unit})
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={restockUnitCost}
                      onChange={(e) => setRestockUnitCost(Number(e.target.value))}
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Total Cost
                    </label>
                    <div className="p-2 bg-slate-100 rounded-xl text-xs font-bold text-emerald-800 flex items-center h-[38px]">
                      {formatINR(restockAmount * restockUnitCost)}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Supplier / Source (Optional)
                  </label>
                  <input
                    type="text"
                    value={restockSupplier}
                    onChange={(e) => setRestockSupplier(e.target.value)}
                    placeholder="e.g. City Market, Farm Direct"
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
                  />
                </div>

                <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-200 text-[11px] text-emerald-900 flex justify-between items-center">
                  <span>New Total Inventory:</span>
                  <strong>
                    {Number((restockingStockItem.quantity + restockAmount).toFixed(2))} {restockingStockItem.unit}
                  </strong>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setRestockingStockItem(null)}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                  onClick={handleConfirmRestock}
                >
                  Confirm Restock
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* ================= MODAL: DELETE CONFIRMATION (Custom modal, no iframe confirm) ================= */}
        {stockToDelete && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in">
            <div className="bg-white rounded-3xl p-5 max-w-xs w-full shadow-2xl border border-slate-200 space-y-3.5 text-center animate-in zoom-in-95">
              <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Delete {stockToDelete.name}?</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Are you sure you want to remove this ingredient from inventory?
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
                      title: 'Stock Deleted',
                      message: `${stockToDelete.name} removed from inventory.`,
                      type: 'info',
                    });
                    setStockToDelete(null);
                  }}
                >
                  Delete
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* ================= MODAL: STOCK USAGE (Kitchen staff logs usage) ================= */}
        {usingStockItem && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in">
            <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-3">
                  <img
                    src={usingStockItem.image}
                    alt={usingStockItem.name}
                    className="w-10 h-10 rounded-xl object-cover border border-slate-100"
                  />
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Use {usingStockItem.name}</h3>
                    <p className="text-[11px] text-slate-500">
                      Current stock: <strong className="text-emerald-700">{usingStockItem.quantity} {usingStockItem.unit}</strong>
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setUsingStockItem(null)}
                  className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    How much did you take / use? ({usingStockItem.unit})
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0.1}
                      max={usingStockItem.quantity}
                      step="any"
                      value={useAmount}
                      onChange={(e) => setUseAmount(Number(e.target.value))}
                      className="flex-1 p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                    <span className="text-xs font-bold text-slate-500 px-3 py-2.5 bg-slate-100 rounded-xl border border-slate-200">
                      {usingStockItem.unit}
                    </span>
                  </div>
                  <div className="flex gap-1.5 mt-2 flex-wrap">
                    {[0.5, 1, 2, 5]
                      .filter((q) => q <= usingStockItem.quantity)
                      .map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => setUseAmount(q)}
                          className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                            useAmount === q
                              ? 'bg-amber-600 text-white border-amber-600'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {q} {usingStockItem.unit}
                        </button>
                      ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Cooking Purpose / Dish Reason (Optional)
                  </label>
                  <input
                    type="text"
                    value={useReason}
                    onChange={(e) => setUseReason(e.target.value)}
                    placeholder="e.g. Biryani preparation, Gravy prep"
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-[11px] text-amber-900">
                  Remaining after deduction:{' '}
                  <strong>
                    {Math.max(0, Number((usingStockItem.quantity - useAmount).toFixed(2)))}{' '}
                    {usingStockItem.unit}
                  </strong>
                  {usingStockItem.quantity - useAmount <= usingStockItem.alertLevel && (
                    <p className="text-rose-700 font-bold mt-1">
                      ⚠️ Alert: Stock will drop to or below minimum threshold ({usingStockItem.alertLevel}{' '}
                      {usingStockItem.unit})!
                    </p>
                  )}
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setUsingStockItem(null)}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  className="flex-1 bg-amber-600 hover:bg-amber-700 text-white font-bold"
                  onClick={handleConfirmUseStock}
                >
                  Deduct from Stock
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* ================= SCREEN 5: LOW STOCK ALERT ================= */}
        {currentScreen === 'low-stock-alert' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div className="flex items-center gap-2 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
              <button
                onClick={() => setCurrentScreen('stock')}
                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h2 className="text-base font-bold text-rose-700">Low Stock Alert</h2>
                <p className="text-[11px] text-slate-400">
                  {lowStockItems.length} items below minimum safety levels
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              {lowStockItems.map((item) => (
                <div
                  key={item.id}
                  className="bg-white p-3.5 rounded-2xl border border-rose-300 shadow-xs flex items-center justify-between"
                >
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">{item.name}</h4>
                    <p className="text-[11px] text-rose-600 font-bold mt-0.5">
                      Current: {item.quantity} {item.unit} (Alert: ≤ {item.alertLevel} {item.unit})
                    </p>
                  </div>

                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      restockStockItem(item.id, 10, item.unitPrice || 0);
                    }}
                  >
                    +10 {item.unit}
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Bottom Navigation - ONLY Orders and Stock as explicitly requested! */}
      <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white border-t border-slate-200/80 px-4 py-2 flex justify-around items-center z-30 shadow-lg">
        <button
          onClick={() => setCurrentScreen('orders')}
          className={`flex flex-col items-center gap-1 py-1.5 px-6 rounded-xl transition-colors cursor-pointer ${
            currentScreen === 'orders' || currentScreen === 'order-details'
              ? 'text-emerald-600 font-bold'
              : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <div className="relative">
            <Clock className="w-5 h-5" />
            {pendingCount > 0 && (
              <span className="absolute -top-1 -right-2.5 min-w-[16px] h-4 bg-amber-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center px-1">
                {pendingCount}
              </span>
            )}
          </div>
          <span className="text-[11px]">Orders</span>
        </button>

        <button
          onClick={() => setCurrentScreen('stock')}
          className={`flex flex-col items-center gap-1 py-1.5 px-6 rounded-xl transition-colors cursor-pointer ${
            currentScreen === 'stock' || currentScreen === 'add-stock' || currentScreen === 'low-stock-alert'
              ? 'text-emerald-600 font-bold'
              : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <div className="relative">
            <Boxes className="w-5 h-5" />
            {lowStockItems.length > 0 && (
              <span className="absolute -top-1 -right-2.5 min-w-[16px] h-4 bg-rose-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center px-1">
                {lowStockItems.length}
              </span>
            )}
          </div>
          <span className="text-[11px]">Stock</span>
        </button>
      </nav>
    </div>
  );
};
