import React, { useState, useEffect } from 'react';
import { useRestaurant } from '../../context/RestaurantContext';
import { Order, OrderStatus } from '../../types';
import { formatINR, formatTimeFromIso } from '../../lib/formatters';
import {
  ChefHat,
  Search,
  CheckCircle2,
  Clock,
  Volume2,
  VolumeX,
  LogOut,
  Flame,
  Check,
  UtensilsCrossed,
  Filter,
  Sparkles,
  X,
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { BrandLogo } from '../../components/common/BrandLogo';

export const KitchenView: React.FC = () => {
  const {
    currentUser,
    logout,
    orders,
    updateOrderStatus,
    updateOrderItemStatus,
    settings,
    updateSettings,
    addToast,
    isCloudConnected,
    refreshServerSync,
  } = useRestaurant();

  // Core Kitchen view state
  const [orderFilter, setOrderFilter] = useState<'All' | OrderStatus>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentTime, setCurrentTime] = useState(new Date());
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Live clock
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const getStatusColor = (status: OrderStatus) => {
    switch (status) {
      case 'Pending': return 'border-amber-400 ring-2 ring-amber-200/60 bg-white';
      case 'Preparing': return 'border-blue-400 ring-2 ring-blue-200/60 bg-white';
      case 'Ready': return 'border-emerald-500 ring-2 ring-emerald-300/60 bg-white';
      case 'Delivered': return 'border-slate-200 opacity-80 bg-white';
      default: return 'border-slate-200 bg-white';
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

  // Kitchen pipeline: active orders (Pending, Preparing, Ready) and delivered
  const activeOrders = orders.filter((o) => o.status !== 'Delivered');
  const deliveredOrders = orders.filter((o) => o.status === 'Delivered');

  const pendingCount = orders.filter((o) => o.status === 'Pending').length;
  const preparingCount = orders.filter((o) => o.status === 'Preparing').length;
  const readyCount = orders.filter((o) => o.status === 'Ready').length;

  // Filter orders
  const displayedOrders = orders.filter((o) => {
    if (orderFilter !== 'All' && o.status !== orderFilter) return false;
    if (orderFilter === 'All' && o.status === 'Delivered') return false; // Default 'All' shows active queue
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchNum = o.orderNumber?.toString().includes(q);
      const matchTable = o.tableName.toLowerCase().includes(q);
      const matchParty = o.partyName?.toLowerCase().includes(q);
      const matchItem = (o.items || []).some((i) => i.name?.toLowerCase().includes(q));
      if (!matchNum && !matchTable && !matchParty && !matchItem) return false;
    }
    return true;
  });

  // Calculate elapsed minutes since order creation
  const getElapsedMinutes = (isoString: string): number => {
    try {
      const created = new Date(isoString).getTime();
      const now = currentTime.getTime();
      return Math.max(0, Math.floor((now - created) / 60000));
    } catch {
      return 0;
    }
  };

  return (
    <div className="min-h-screen bg-[#F3FAF6] flex flex-col w-full max-w-lg sm:max-w-xl md:max-w-2xl mx-auto relative shadow-2xl overflow-x-hidden pb-20 selection:bg-emerald-100 font-sans">
      {/* Top Header - Mobile Friendly Matching Waiter Dashboard */}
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
                {settings.restaurantName || 'Kitchen Display'}
              </h1>
              <p className="text-[10px] sm:text-[11px] font-semibold text-emerald-600 flex items-center gap-1 truncate">
                <ChefHat className="w-3 h-3 text-emerald-600" />
                <span>Chef: {currentUser?.name || 'Kitchen Staff'}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Live Sync button */}
            <button
              onClick={() => {
                refreshServerSync();
                addToast({
                  title: 'Live Sync',
                  message: 'Kitchen tickets refreshed from server.',
                  type: 'info',
                });
              }}
              title="Click to refresh kitchen queue from server"
              className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-pointer"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>Live KDS Sync</span>
            </button>

            {/* Sound Toggle */}
            <button
              onClick={toggleSound}
              title={soundEnabled ? 'Mute Chimes' : 'Enable Chimes'}
              className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-emerald-600" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" />
              )}
            </button>

            {/* Chef Avatar Initial */}
            <div className="w-7 h-7 rounded-full bg-emerald-700 text-white flex items-center justify-center text-xs font-bold">
              {currentUser?.name ? currentUser.name.charAt(0).toUpperCase() : 'K'}
            </div>

            {/* Logout */}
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
      <main className="flex-1 p-3 sm:p-4 space-y-3">
        {/* Quick Kitchen Stats Header */}
        <div className="bg-white rounded-2xl p-3 sm:p-3.5 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <h2 className="text-xs sm:text-sm font-bold text-slate-900">Kitchen Display (KDS)</h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Live orders from waiters. Mark cooked dishes ready.
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[10px] sm:text-[11px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-200">
              {pendingCount} Pending
            </span>
            <span className="text-[10px] sm:text-[11px] font-bold text-blue-800 bg-blue-50 px-2 py-0.5 rounded-lg border border-blue-200">
              {preparingCount} Cooking
            </span>
          </div>
        </div>

        {/* Filter Pills & Search Box */}
        <div className="space-y-2">
          {/* Status Filter Buttons */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            <button
              onClick={() => setOrderFilter('All')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                orderFilter === 'All'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              Active Queue ({activeOrders.length})
            </button>

            <button
              onClick={() => setOrderFilter('Pending')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 shrink-0 ${
                orderFilter === 'Pending'
                  ? 'bg-amber-500 text-slate-950 shadow-xs font-black'
                  : 'bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
              Pending ({pendingCount})
            </button>

            <button
              onClick={() => setOrderFilter('Preparing')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 shrink-0 ${
                orderFilter === 'Preparing'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-blue-50 text-blue-900 border border-blue-200 hover:bg-blue-100'
              }`}
            >
              <Flame className="w-3 h-3 text-blue-600" />
              Cooking ({preparingCount})
            </button>

            <button
              onClick={() => setOrderFilter('Ready')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 shrink-0 ${
                orderFilter === 'Ready'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-emerald-50 text-emerald-900 border border-emerald-200 hover:bg-emerald-100'
              }`}
            >
              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              Ready ({readyCount})
            </button>

            <button
              onClick={() => setOrderFilter('Delivered')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                orderFilter === 'Delivered'
                  ? 'bg-slate-700 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              Delivered ({deliveredOrders.length})
            </button>
          </div>

          {/* Search Box */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search order #, table, dish..."
              className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium shadow-2xs"
            />
          </div>
        </div>

        {/* Order Tickets Grid */}
        {displayedOrders.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 border border-slate-200/80 shadow-xs text-center space-y-3">
            <UtensilsCrossed className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="text-sm font-bold text-slate-800">No Orders in this View</h3>
            <p className="text-xs text-slate-500">
              {orderFilter === 'All'
                ? 'The kitchen queue is clear. As soon as a waiter sends an order, it will appear here in real time.'
                : `No orders currently matching status: ${orderFilter}.`}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {displayedOrders.map((order) => (
              <div
                key={order.id}
                onClick={() => setSelectedOrder(order)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer hover:shadow-md ${getStatusColor(order.status)}`}
              >
                <div className="flex justify-between items-start mb-2">
                  <span className="text-sm font-black text-slate-900">#{order.orderNumber}</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-white/50 border border-black/5">{order.status}</span>
                </div>
                <div className="text-xs font-bold text-slate-700 mb-1">{order.tableName}</div>
                <div className="text-[11px] text-slate-500 mb-2">{order.items?.length} items • {getElapsedMinutes(order.createdAt)} mins</div>
                <div className="space-y-1 mt-2">
                  {order.items?.map((it, idx) => {
                    const itemStatus = it.status || order.status;
                    return (
                      <div key={idx} className="flex items-center justify-between text-[11px] bg-white/80 px-2 py-1.5 rounded-xl border border-slate-200/80">
                        <span className="font-bold text-slate-800 truncate pr-2">{it.quantity}× {it.name}</span>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          itemStatus === 'Ready' ? 'bg-emerald-100 text-emerald-800' :
                          itemStatus === 'Preparing' ? 'bg-blue-100 text-blue-800' :
                          itemStatus === 'Delivered' ? 'bg-slate-200 text-slate-700' :
                          'bg-amber-100 text-amber-800'
                        }`}>
                          {itemStatus}
                        </span>
                      </div>
                    );
                  })}
                </div>
                {order.instructions && (
                  <div className="mt-2.5 p-2 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-1.5 text-amber-900 text-[11px]">
                    <ChefHat className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-black">Instructions:</span> {order.instructions}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Order Details Modal with Timeline & Status Update Buttons */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-6 w-full max-w-md space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-black text-slate-900">Order #{selectedOrder.orderNumber} Timeline &amp; Items</h3>
                <p className="text-xs text-emerald-700 font-semibold">{selectedOrder.tableName}</p>
              </div>
              <button onClick={() => setSelectedOrder(null)} className="p-1 rounded-full text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {selectedOrder.instructions && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-2 text-amber-900 text-xs">
                <ChefHat className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-black block uppercase tracking-wider text-[10px] text-amber-800">Chef Instructions / Notes</span>
                  <p className="font-medium mt-0.5">{selectedOrder.instructions}</p>
                </div>
              </div>
            )}

            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {selectedOrder.items?.map((it, i) => {
                const itemStatus = it.status || selectedOrder.status;
                return (
                  <div key={i} className="p-3 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 text-xs">{it.quantity}× {it.name}</span>
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        itemStatus === 'Ready' ? 'bg-emerald-100 text-emerald-800' :
                        itemStatus === 'Preparing' ? 'bg-blue-100 text-blue-800' :
                        'bg-amber-100 text-amber-800'
                      }`}>
                        {itemStatus}
                      </span>
                    </div>

                    {/* Timeline & Update Buttons */}
                    <div className="flex items-center justify-between pt-1 border-t border-slate-200/60">
                      <div className="text-[10px] text-slate-500 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-400" />
                        <span>Timeline: {it.cookingStartedAt ? 'Prep started' : 'In Queue'}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => {
                            updateOrderItemStatus(selectedOrder.id, i, 'Preparing');
                            setSelectedOrder({
                              ...selectedOrder,
                              items: selectedOrder.items.map((item, idx) => idx === i ? { ...item, status: 'Preparing', cookingStartedAt: item.cookingStartedAt || new Date().toISOString() } : item)
                            });
                            addToast({ title: 'Item Preparing', message: `${it.name} marked as Preparing`, type: 'info' });
                          }}
                          className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                            itemStatus === 'Preparing' ? 'bg-blue-600 text-white shadow-xs' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          Preparing
                        </button>
                        <button
                          onClick={() => {
                            updateOrderItemStatus(selectedOrder.id, i, 'Ready');
                            setSelectedOrder({
                              ...selectedOrder,
                              items: selectedOrder.items.map((item, idx) => idx === i ? { ...item, status: 'Ready', readyAt: item.readyAt || new Date().toISOString() } : item)
                            });
                            addToast({ title: 'Item Ready!', message: `${it.name} marked as Ready`, type: 'success' });
                          }}
                          className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                            itemStatus === 'Ready' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          Ready
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-2">
              <button
                onClick={() => setSelectedOrder(null)}
                className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-bold text-xs cursor-pointer shadow-sm"
              >
                Close &amp; Return
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
