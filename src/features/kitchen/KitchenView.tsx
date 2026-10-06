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
              <span>Live Sync</span>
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
                  className={`bg-white rounded-2xl border transition-all flex flex-col justify-between overflow-hidden shadow-xs ${
                    isPending
                      ? 'border-amber-400 ring-2 ring-amber-200/60'
                      : isPreparing
                      ? 'border-blue-400 ring-2 ring-blue-200/60'
                      : isReady
                      ? 'border-emerald-500 ring-2 ring-emerald-300/60'
                      : 'border-slate-200 opacity-80'
                  }`}
                >
                  {/* Card Header: Table, Order #, Status & Timer */}
                  <div
                    className={`p-3 border-b flex items-center justify-between ${
                      isPending
                        ? 'bg-amber-50/90 border-amber-100'
                        : isPreparing
                        ? 'bg-blue-50/90 border-blue-100'
                        : isReady
                        ? 'bg-emerald-50/90 border-emerald-100'
                        : 'bg-slate-50 border-slate-100'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs sm:text-sm font-black text-slate-900 truncate">
                          {order.tableName}
                        </span>
                        <span className="text-[11px] font-mono font-bold text-slate-600">
                          #{order.orderNumber}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-500 mt-0.5">
                        <span className="flex items-center gap-1 font-mono">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {formatTimeFromIso(order.createdAt)}
                        </span>
                        <span className="text-slate-300">•</span>
                        <span>{order.createdBy || 'Waiter'}</span>
                      </div>
                    </div>

                    <div className="text-right flex flex-col items-end shrink-0">
                      <span
                        className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-md border tracking-wider ${
                          isPending
                            ? 'bg-amber-400 text-slate-950 border-amber-500'
                            : isPreparing
                            ? 'bg-blue-600 text-white border-blue-600'
                            : isReady
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-slate-200 text-slate-700 border-slate-300'
                        }`}
                      >
                        {isPreparing ? 'Cooking' : order.status}
                      </span>
                      <span
                        className={`text-[10px] font-bold font-mono mt-0.5 ${
                          isDelayed ? 'text-rose-600 animate-pulse' : 'text-slate-500'
                        }`}
                      >
                        {elapsed}m ago
                      </span>
                    </div>
                  </div>

                  {/* Customer / Party Note if provided */}
                  {order.customerName && (
                    <div className="px-3 py-1 bg-slate-50/80 border-b border-slate-100 text-[10px] text-slate-600 flex items-center justify-between">
                      <span>Customer: <strong className="text-slate-900">{order.customerName}</strong></span>
                      {order.partyName && (
                        <span className="text-emerald-700 font-semibold">{order.partyName}</span>
                      )}
                    </div>
                  )}

                  {/* Special Chef Instructions */}
                  {order.instructions && (
                    <div className="mx-3 my-1.5 p-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-semibold flex items-start gap-1.5">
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
                        <div className="mx-3 my-1.5 p-2 rounded-xl bg-emerald-600 text-white text-[11px] font-bold flex items-center justify-between shadow-2xs animate-pulse">
                          <span className="flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-200" />
                            <span>{readyItems} of {totalItems} Ready!</span>
                          </span>
                          <span className="text-[9px] font-mono bg-emerald-800 px-1.5 py-0.2 rounded-md">
                            Waiters alerted
                          </span>
                        </div>
                      );
                    }
                    return null;
                  })()}

                  {/* Itemized Dish Checklist with Individual Status & Ready Actions */}
                  <div className="p-3 flex-1 space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 pb-0.5">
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
                          className={`p-2 rounded-xl border transition-all ${
                            isItemReady
                              ? 'bg-emerald-50/90 border-emerald-300 ring-1 ring-emerald-200 shadow-2xs'
                              : isItemDelivered
                              ? 'bg-slate-50 border-slate-200 opacity-60'
                              : isItemPreparing
                              ? 'bg-blue-50/70 border-blue-200'
                              : 'bg-white border-slate-200/90'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="w-5 h-5 rounded-md bg-slate-900 text-white font-black text-[10px] flex items-center justify-center shrink-0">
                                {item.quantity}×
                              </span>
                              <div className="min-w-0">
                                <p className="font-bold text-slate-900 text-xs truncate">
                                  {item.name}
                                </p>
                                <div className="flex items-center gap-1">
                                  {item.round && item.round > 1 && (
                                    <span className="text-[9px] font-black px-1.5 py-0.2 rounded bg-purple-100 text-purple-800">
                                      Round {item.round}
                                    </span>
                                  )}
                                  {item.variant && item.variant !== 'Regular' && (
                                    <span className="text-[9px] text-slate-400 font-medium">
                                      {item.variant}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Status Pill */}
                            <div className="flex items-center gap-1 shrink-0">
                              {isItemReady && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white font-black text-[9px] flex items-center gap-1 animate-pulse">
                                  <CheckCircle2 className="w-2.5 h-2.5" />
                                  <span>READY</span>
                                </span>
                              )}
                              {isItemPreparing && (
                                <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 font-bold text-[9px] flex items-center gap-1 border border-blue-200">
                                  <Flame className="w-2.5 h-2.5 text-blue-600" />
                                  <span>Cooking</span>
                                </span>
                              )}
                              {isItemPending && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 font-bold text-[9px] border border-amber-200">
                                  Queued
                                </span>
                              )}
                              {isItemDelivered && (
                                <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold text-[9px] flex items-center gap-1">
                                  <Check className="w-2.5 h-2.5 text-slate-500" />
                                  <span>Served</span>
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Item Action Controls */}
                          {!isItemDelivered && (
                            <div className="mt-1.5 pt-1.5 border-t border-slate-100 flex items-center justify-between gap-1">
                              <span className="text-[9px] text-slate-400 font-medium">
                                {isItemReady
                                  ? 'Waiter alerted'
                                  : isItemPreparing
                                  ? 'Cooking'
                                  : 'Queued'}
                              </span>

                              <div className="flex items-center gap-1">
                                {isItemPending && (
                                  <button
                                    onClick={() => updateOrderItemStatus(order.id, idx, 'Preparing')}
                                    className="px-2 py-0.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-[10px] border border-blue-200 flex items-center gap-1 cursor-pointer"
                                  >
                                    <Flame className="w-2.5 h-2.5" />
                                    <span>Cook</span>
                                  </button>
                                )}

                                {!isItemReady ? (
                                  <button
                                    onClick={() => updateOrderItemStatus(order.id, idx, 'Ready')}
                                    className="px-2 py-0.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[10px] shadow-2xs flex items-center gap-1 cursor-pointer active:scale-95"
                                  >
                                    <CheckCircle2 className="w-3 h-3" />
                                    <span>Ready for Waiter</span>
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => updateOrderItemStatus(order.id, idx, 'Preparing')}
                                    className="px-1.5 py-0.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-[9px] font-semibold cursor-pointer"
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

                  {/* Batch Actions & Overall Ticket Actions */}
                  <div className="p-2.5 border-t border-slate-100 bg-slate-50/70 space-y-1.5">
                    <div className="flex items-center gap-1.5">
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
                          className="flex-1 py-1.5 px-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center justify-center gap-1 shadow-2xs cursor-pointer active:scale-98"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Mark All Ready</span>
                        </button>
                      )}

                      {isPending && (
                        <button
                          onClick={() => {
                            (order.items || []).forEach((_, i) => updateOrderItemStatus(order.id, i, 'Preparing'));
                            updateOrderStatus(order.id, 'Preparing');
                          }}
                          className="py-1.5 px-2.5 rounded-xl bg-blue-100 hover:bg-blue-200 text-blue-800 font-bold text-xs flex items-center gap-1 cursor-pointer"
                        >
                          <Flame className="w-3 h-3 text-blue-600" />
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
                        className="w-full py-2 px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center justify-center gap-1 border border-slate-700 active:scale-98 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Confirm All Delivered</span>
                      </button>
                    )}

                    {isDelivered && (
                      <div className="w-full py-0.5 text-center text-[11px] text-slate-500 font-semibold flex items-center justify-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        <span>Order Complete &amp; Delivered</span>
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
