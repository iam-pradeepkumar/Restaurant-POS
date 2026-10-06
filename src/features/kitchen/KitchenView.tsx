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

  // Live clock
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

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
    <div className="min-h-screen bg-[#F3FAF6] text-slate-800 flex flex-col font-sans selection:bg-emerald-100">
      {/* Top Header - Matches Vaa Nanba Restaurant dashboard styling */}
      <header className="bg-[#0B3B24] text-white px-4 sm:px-6 py-3.5 sticky top-0 z-30 shadow-md flex items-center justify-between border-b border-emerald-900/60">
        <div className="flex items-center gap-3">
          <BrandLogo
            logoUrl={settings.logoUrl}
            alt={settings.restaurantName || 'Logo'}
            className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 overflow-hidden shrink-0 shadow-xs"
            fallbackIcon={<ChefHat className="w-6 h-6 text-amber-400" />}
          />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-black text-white tracking-wide">
                {settings.restaurantName || 'Kitchen Display System'}
              </h1>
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
                className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 transition-colors cursor-pointer"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Live Sync
              </button>
            </div>
            <p className="text-xs text-slate-400">
              Chef <strong className="text-slate-200">{currentUser?.name || 'Kitchen Desk'}</strong> • Real-Time Order Queue
            </p>
          </div>
        </div>

        {/* Status Counters & Controls */}
        <div className="flex items-center gap-2 sm:gap-4">
          {/* Status Quick Counts */}
          <div className="hidden md:flex items-center gap-2 text-xs font-bold">
            <span className="px-2.5 py-1 rounded-xl bg-amber-500/20 border border-amber-500/30 text-amber-300">
              {pendingCount} Pending
            </span>
            <span className="px-2.5 py-1 rounded-xl bg-blue-500/20 border border-blue-500/30 text-blue-300">
              {preparingCount} Cooking
            </span>
            <span className="px-2.5 py-1 rounded-xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-300">
              {readyCount} Ready
            </span>
          </div>

          {/* Sound Toggle */}
          <button
            onClick={toggleSound}
            title={soundEnabled ? 'Mute Chimes' : 'Enable Chimes'}
            className="p-2 rounded-xl text-slate-300 hover:text-white bg-slate-800/90 hover:bg-slate-800 border border-slate-700 transition-colors cursor-pointer"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-emerald-400" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-400" />
            )}
          </button>

          {/* Sign Out */}
          <button
            onClick={logout}
            title="Sign Out"
            className="p-2 rounded-xl text-slate-300 hover:text-rose-400 bg-slate-800/90 hover:bg-slate-800 border border-slate-700 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Filter and Search Bar (Clean Light Theme) */}
      <div className="bg-white border-b border-slate-200/80 px-4 sm:px-6 py-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shadow-2xs">
        {/* Status Filter Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setOrderFilter('All')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              orderFilter === 'All'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Active Queue ({activeOrders.length})
          </button>

          <button
            onClick={() => setOrderFilter('Pending')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              orderFilter === 'Pending'
                ? 'bg-amber-500 text-slate-950 shadow-xs'
                : 'bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            Pending ({pendingCount})
          </button>

          <button
            onClick={() => setOrderFilter('Preparing')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              orderFilter === 'Preparing'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-blue-50 text-blue-900 border border-blue-200 hover:bg-blue-100'
            }`}
          >
            <Flame className="w-3.5 h-3.5 text-blue-600" />
            Cooking ({preparingCount})
          </button>

          <button
            onClick={() => setOrderFilter('Ready')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              orderFilter === 'Ready'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-emerald-50 text-emerald-900 border border-emerald-200 hover:bg-emerald-100'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Ready ({readyCount})
          </button>

          <button
            onClick={() => setOrderFilter('Delivered')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              orderFilter === 'Delivered'
                ? 'bg-slate-700 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Delivered ({deliveredOrders.length})
          </button>
        </div>

        {/* Search */}
        <div className="relative min-w-[200px] sm:w-64">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search order #, table, dish..."
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
          />
        </div>
      </div>

      {/* Main Order Cards Grid */}
      <main className="flex-1 p-4 sm:p-6 overflow-y-auto">
        {displayedOrders.length === 0 ? (
          <div className="max-w-md mx-auto my-16 bg-white rounded-3xl p-8 border border-slate-200 shadow-sm text-center space-y-3">
            <UtensilsCrossed className="w-12 h-12 text-slate-300 mx-auto" />
            <h3 className="text-base font-bold text-slate-800">No Orders in this View</h3>
            <p className="text-xs text-slate-500">
              {orderFilter === 'All'
                ? 'The kitchen queue is clear. As soon as a waiter sends an order, it will appear here in real time.'
                : `No orders currently matching status: ${orderFilter}.`}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {displayedOrders.map((order) => {
              const elapsed = getElapsedMinutes(order.createdAt);
              const isPending = order.status === 'Pending';
              const isPreparing = order.status === 'Preparing';
              const isReady = order.status === 'Ready';
              const isDelivered = order.status === 'Delivered';

              // Alert for orders waiting > 15 mins
              const isDelayed = !isDelivered && elapsed >= 15;

              return (
                <div
                  key={order.id}
                  className={`bg-white rounded-3xl border transition-all flex flex-col justify-between overflow-hidden shadow-sm ${
                    isPending
                      ? 'border-amber-400 ring-2 ring-amber-200'
                      : isPreparing
                      ? 'border-blue-400 ring-2 ring-blue-200'
                      : isReady
                      ? 'border-emerald-500 ring-2 ring-emerald-300'
                      : 'border-slate-200 opacity-80'
                  }`}
                >
                  {/* Card Header: Table, Order #, Status & Timer */}
                  <div
                    className={`p-3.5 border-b flex items-center justify-between ${
                      isPending
                        ? 'bg-amber-50/80 border-amber-100'
                        : isPreparing
                        ? 'bg-blue-50/80 border-blue-100'
                        : isReady
                        ? 'bg-emerald-50/80 border-emerald-100'
                        : 'bg-slate-50 border-slate-100'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-black text-slate-900">
                          {order.tableName}
                        </span>
                        <span className="text-xs font-mono font-bold text-slate-500">
                          #{order.orderNumber}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                        <span className="flex items-center gap-1 font-mono">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {formatTimeFromIso(order.createdAt)}
                        </span>
                        <span className="text-slate-300">•</span>
                        <span>By {order.createdBy || 'Waiter'}</span>
                      </div>
                    </div>

                    <div className="text-right flex flex-col items-end">
                      <span
                        className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md border tracking-wider ${
                          isPending
                            ? 'bg-amber-400 text-slate-950 border-amber-500 font-bold'
                            : isPreparing
                            ? 'bg-blue-600 text-white border-blue-600'
                            : isReady
                            ? 'bg-emerald-600 text-white border-emerald-600 font-bold'
                            : 'bg-slate-200 text-slate-700 border-slate-300'
                        }`}
                      >
                        {isPreparing ? 'Cooking' : order.status}
                      </span>
                      <span
                        className={`text-[11px] font-bold font-mono mt-1 ${
                          isDelayed ? 'text-rose-600 animate-pulse' : 'text-slate-500'
                        }`}
                      >
                        {elapsed}m ago
                      </span>
                    </div>
                  </div>

                  {/* Customer WhatsApp Note if provided */}
                  {order.customerName && (
                    <div className="px-3.5 py-1.5 bg-slate-50 border-b border-slate-100 text-[11px] text-slate-600 flex items-center justify-between">
                      <span>Customer: <strong className="text-slate-900">{order.customerName}</strong></span>
                      {order.partyName && (
                        <span className="text-emerald-700 font-semibold">{order.partyName}</span>
                      )}
                    </div>
                  )}

                  {/* Special Chef Instructions */}
                  {order.instructions && (
                    <div className="mx-3.5 my-2 p-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold flex items-start gap-1.5">
                      <span className="text-amber-700 font-bold shrink-0">Note:</span>
                      <span>{order.instructions}</span>
                    </div>
                  )}

                  {/* Partial Readiness Progress Banner */}
                  {(() => {
                    const totalItems = order.items?.length || 0;
                    const readyItems = (order.items || []).filter((i) => i.status === 'Ready').length;
                    const deliveredItems = (order.items || []).filter((i) => i.status === 'Delivered').length;
                    if (readyItems > 0 && readyItems + deliveredItems < totalItems) {
                      return (
                        <div className="mx-3.5 my-1.5 p-2 rounded-xl bg-emerald-500 text-white text-xs font-bold flex items-center justify-between shadow-xs animate-pulse">
                          <span className="flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4 text-emerald-200" />
                            <span>{readyItems} of {totalItems} Dishes Ready for Waiter!</span>
                          </span>
                          <span className="text-[10px] font-mono bg-emerald-700/80 px-2 py-0.5 rounded-full">
                            Waiters notified
                          </span>
                        </div>
                      );
                    }
                    return null;
                  })()}

                  {/* Itemized Dish Checklist with Individual Status & Ready Actions */}
                  <div className="p-3.5 flex-1 space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 pb-1">
                      <span>Order Items ({order.items?.length || 0})</span>
                      <span className="text-[10px] text-slate-400">Mark ready per dish</span>
                    </div>

                    {(order.items || []).map((item, idx) => {
                      const itemStatus: OrderStatus =
                        item.status ||
                        (order.status === 'Ready'
                          ? 'Ready'
                          : order.status === 'Delivered'
                          ? 'Delivered'
                          : order.status === 'Preparing'
                          ? 'Preparing'
                          : 'Pending');
                      const isItemReady = itemStatus === 'Ready';
                      const isItemDelivered = itemStatus === 'Delivered';
                      const isItemPreparing = itemStatus === 'Preparing';
                      const isItemPending = itemStatus === 'Pending';

                      return (
                        <div
                          key={idx}
                          className={`p-2.5 rounded-xl border transition-all ${
                            isItemReady
                              ? 'bg-emerald-50/90 border-emerald-300 ring-1 ring-emerald-200 shadow-2xs'
                              : isItemDelivered
                              ? 'bg-slate-50 border-slate-200 opacity-60'
                              : isItemPreparing
                              ? 'bg-blue-50/70 border-blue-200'
                              : 'bg-white border-slate-200/90 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="w-6 h-6 rounded-lg bg-slate-900 text-white font-black text-xs flex items-center justify-center shrink-0">
                                {item.quantity}×
                              </span>
                              <div className="min-w-0">
                                <p className="font-bold text-slate-900 text-xs truncate">
                                  {item.name}
                                </p>
                                {item.variant && item.variant !== 'Regular' && (
                                  <span className="text-[10px] text-slate-400 font-medium">
                                    {item.variant}
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Status Pill */}
                            <div className="flex items-center gap-1 shrink-0">
                              {isItemReady && (
                                <span className="px-2 py-0.5 rounded-md bg-emerald-600 text-white font-black text-[10px] flex items-center gap-1 animate-pulse shadow-2xs">
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>READY</span>
                                </span>
                              )}
                              {isItemPreparing && (
                                <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 font-bold text-[10px] flex items-center gap-1 border border-blue-200">
                                  <Flame className="w-3 h-3 text-blue-600" />
                                  <span>Cooking</span>
                                </span>
                              )}
                              {isItemPending && (
                                <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 font-bold text-[10px] border border-amber-200">
                                  Queued
                                </span>
                              )}
                              {isItemDelivered && (
                                <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-semibold text-[10px] flex items-center gap-1">
                                  <Check className="w-3 h-3 text-slate-500" />
                                  <span>Served</span>
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Item Action Controls */}
                          {!isItemDelivered && (
                            <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between gap-1.5">
                              <span className="text-[10px] text-slate-400 font-medium">
                                {isItemReady
                                  ? 'Notified waiter for pickup'
                                  : isItemPreparing
                                  ? 'Dish cooking on stove'
                                  : 'Waiting to start'}
                              </span>

                              <div className="flex items-center gap-1.5">
                                {isItemPending && (
                                  <button
                                    onClick={() => updateOrderItemStatus(order.id, idx, 'Preparing')}
                                    className="px-2 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-[11px] border border-blue-200 flex items-center gap-1 cursor-pointer transition-colors"
                                  >
                                    <Flame className="w-3 h-3" />
                                    <span>Cook</span>
                                  </button>
                                )}

                                {!isItemReady ? (
                                  <button
                                    onClick={() => updateOrderItemStatus(order.id, idx, 'Ready')}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[11px] shadow-xs flex items-center gap-1 cursor-pointer transition-all active:scale-95"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>Ready for Waiter</span>
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => updateOrderItemStatus(order.id, idx, 'Preparing')}
                                    className="px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-[10px] font-semibold cursor-pointer"
                                  >
                                    Undo
                                  </button>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Action Buttons: Batch Updates & Overall Ticket Actions */}
                  <div className="p-3 border-t border-slate-100 bg-slate-50/70 space-y-2">
                    <div className="flex items-center gap-2">
                      {!isReady && !isDelivered && (
                        <button
                          onClick={() => {
                            (order.items || []).forEach((_, i) => updateOrderItemStatus(order.id, i, 'Ready'));
                            updateOrderStatus(order.id, 'Ready');
                            addToast({
                              title: `All Items Ready!`,
                              message: `All dishes for ${order.tableName} marked ready for waiter pickup.`,
                              type: 'success',
                            });
                          }}
                          className="flex-1 py-2 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-xs cursor-pointer transition-all active:scale-98"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Mark All Dishes Ready</span>
                        </button>
                      )}

                      {isPending && (
                        <button
                          onClick={() => {
                            (order.items || []).forEach((_, i) => updateOrderItemStatus(order.id, i, 'Preparing'));
                            updateOrderStatus(order.id, 'Preparing');
                          }}
                          className="py-2 px-3 rounded-xl bg-blue-100 hover:bg-blue-200 text-blue-800 font-bold text-xs flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Flame className="w-3.5 h-3.5 text-blue-600" />
                          <span>Cook All</span>
                        </button>
                      )}
                    </div>

                    {isReady && (
                      <button
                        onClick={() => {
                          updateOrderStatus(order.id, 'Delivered');
                          addToast({
                            title: `Order #${order.orderNumber} Delivered`,
                            message: `Order marked served to ${order.tableName}.`,
                            type: 'info',
                          });
                        }}
                        className="w-full py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 border border-slate-700 transition-all active:scale-98 cursor-pointer"
                      >
                        <Check className="w-4 h-4 text-emerald-400" />
                        <span>Confirm All Delivered to Table</span>
                      </button>
                    )}

                    {isDelivered && (
                      <div className="w-full py-1 text-center text-xs text-slate-500 font-semibold flex items-center justify-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Order Complete & Delivered</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};
