import React, { useState, useEffect, useCallback } from 'react';
import { useRestaurant } from '../../context/RestaurantContext';
import { Table, PaymentMode, MenuItem, Bill, Order } from '../../types';
import { formatINR, formatDate, formatTime, formatTimeFromIso } from '../../lib/formatters';
import {
  Sprout,
  Users,
  ChevronDown,
  Banknote,
  Percent,
  X,
  LogOut,
  Plus,
  Edit2,
  Check,
  Search,
  UtensilsCrossed,
  Printer,
  Copy,
  MessageCircle,
  Ban,
  ArrowRight,
  ShieldCheck,
  Flame,
  Clock,
  Sparkles,
  Split,
  CheckCircle2,
  Phone,
  AlertTriangle,
  Wallet,
  Smartphone,
  LayoutGrid,
  Receipt,
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { BrandLogo } from '../../components/common/BrandLogo';

export const BillingView: React.FC = () => {
  const {
    currentUser,
    logout,
    tables,
    orders,
    bills,
    menu,
    selectedTableId,
    payBill,
    applyDiscount,
    updateTableCustomer,
    createDirectBill,
    cancelOrder,
    cancelOrderItem,
    markBillWhatsAppSent,
    addToast,
    settings,
    refreshServerSync,
    isCloudConnected,
  } = useRestaurant();

  // Live Clock
  const [currentTime, setCurrentTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const [billingViewMode, setBillingViewMode] = useState<'desk' | 'grid'>('desk');
  const [activeTabTableId, setActiveTabTableId] = useState<string>(
    selectedTableId || 'table-1'
  );

  const [tableFilter, setTableFilter] = useState<'all' | 'active' | 'empty' | 'pending'>('all');

  // Modals
  const [showCashModal, setShowCashModal] = useState(false);
  const [showUpiModal, setShowUpiModal] = useState(false);
  const [showSplitModal, setShowSplitModal] = useState(false);
  const [showDiscountModal, setShowDiscountModal] = useState(false);
  const [showDirectBillModal, setShowDirectBillModal] = useState(false);
  const [showPostPaymentModal, setShowPostPaymentModal] = useState(false);
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  // Direct Counter Bill State
  const [directCustName, setDirectCustName] = useState('');
  const [directCustPhone, setDirectCustPhone] = useState('');
  const [directNotes, setDirectNotes] = useState('');
  const [directCategory, setDirectCategory] = useState('All');
  const [directSearch, setDirectSearch] = useState('');
  const [directItems, setDirectItems] = useState<
    { menuItemId: string; name: string; price: number; quantity: number; image?: string; variant?: string }[]
  >([]);
  const [directDiscountOpen, setDirectDiscountOpen] = useState(false);
  const [directDiscountType, setDirectDiscountType] = useState<'flat' | 'percentage'>('percentage');
  const [directDiscountVal, setDirectDiscountVal] = useState<number>(0);
  const [directDiscountAuthorizedBy, setDirectDiscountAuthorizedBy] = useState('');
  const [directDiscountReason, setDirectDiscountReason] = useState('');
  const [showDirectSplitModal, setShowDirectSplitModal] = useState(false);
  const [directSplitCashAmount, setDirectSplitCashAmount] = useState<number>(0);
  const [directSplitUpiAmount, setDirectSplitUpiAmount] = useState<number>(0);
  const [directSplitCashReceived, setDirectSplitCashReceived] = useState<number>(0);

  // Cash & UPI modal states
  const [cashReceived, setCashReceived] = useState<number>(0);
  const [upiReceived, setUpiReceived] = useState<number>(0);
  const [upiTxnRef, setUpiTxnRef] = useState<string>('');

  // Direct Counter Bill Modals & state
  const [showDirectCashModal, setShowDirectCashModal] = useState(false);
  const [showDirectUpiModal, setShowDirectUpiModal] = useState(false);
  const [directCashReceived, setDirectCashReceived] = useState<number>(0);
  const [directUpiReceived, setDirectUpiReceived] = useState<number>(0);
  const [directUpiTxnRef, setDirectUpiTxnRef] = useState<string>('');

  // Split Cash & UPI state
  const [splitCashAmount, setSplitCashAmount] = useState<number>(0);
  const [splitUpiAmount, setSplitUpiAmount] = useState<number>(0);
  const [splitCashReceived, setSplitCashReceived] = useState<number>(0);

  // Discount modal state
  const [discountCustName, setDiscountCustName] = useState('');
  const [discountAuthorizedBy, setDiscountAuthorizedBy] = useState('');
  const [discountType, setDiscountType] = useState<'flat' | 'percentage'>('percentage');
  const [discountVal, setDiscountVal] = useState<number>(10);
  const [discountReason, setDiscountReason] = useState('');

  // Customer info edit state
  const [editingCustomer, setEditingCustomer] = useState(false);
  const [customPhone, setCustomPhone] = useState('');
  const [customName, setCustomName] = useState('');

  // Post Payment Summary & WhatsApp State
  const [settledBillData, setSettledBillData] = useState<{
    billId: string;
    tableNumber?: number;
    tableName: string;
    customerName?: string;
    customerPhone?: string;
    amount: number;
    paymentMode: string;
    splitCash?: number;
    splitUpi?: number;
    items: { name: string; quantity: number; price: number; variant?: string }[];
    subtotal: number;
    discountAmount: number;
    discountAuthorizedBy?: string;
    taxAmount: number;
    taxPercent: number;
    paidAt: string;
  } | null>(null);

  const [whatsAppPhone, setWhatsAppPhone] = useState('');

  // Cancellation Modal State
  const [cancelType, setCancelType] = useState<'full_order' | 'specific_item'>('full_order');
  const [selectedCancelOrderId, setSelectedCancelOrderId] = useState<string>('');
  const [selectedCancelItemIndex, setSelectedCancelItemIndex] = useState<number>(0);
  const [cancelQuantity, setCancelQuantity] = useState<number>(1);
  const [cancelReason, setCancelReason] = useState<string>('Customer Changed Mind');
  const [cancelNotes, setCancelNotes] = useState<string>('');

  // Multi-party active selection
  const [activePartyId, setActivePartyId] = useState<string | null>(null);

  // Active table resolution
  const currentTable = tables.find((t) => t.id === activeTabTableId) || tables[0];
  const isCurrentTableEmpty = !currentTable || currentTable.status === 'Empty';
  const tableParties = (!isCurrentTableEmpty && currentTable?.parties) ? currentTable.parties : [];

  // Auto-sync activePartyId when table or parties change
  useEffect(() => {
    if (!isCurrentTableEmpty && tableParties.length > 0) {
      const exists = tableParties.some((p) => p.id === activePartyId);
      if (!exists) {
        // Prefer party with open bill
        const partyWithBill = tableParties.find((p) =>
          bills.some(
            (b) =>
              (b.id === p.billId || (b.partyId === p.id && b.tableId === currentTable.id)) &&
              b.status === 'Open'
          )
        );
        setActivePartyId(partyWithBill?.id || tableParties[0].id);
      }
    } else {
      setActivePartyId(null);
    }
  }, [activeTabTableId, tableParties, activePartyId, bills, currentTable?.id, isCurrentTableEmpty]);

  const activeParty = (!isCurrentTableEmpty && tableParties.length > 0)
    ? tableParties.find((p) => p.id === activePartyId) || tableParties[0]
    : undefined;

  // Resolve SEPARATE open bill for the selected customer party (or table fallback) ONLY if table is NOT Empty
  const currentBill: Bill | undefined = isCurrentTableEmpty
    ? undefined
    : activeParty
    ? bills.find(
        (b) =>
          ((activeParty.billId && b.id === activeParty.billId) ||
            (activeParty.id && b.partyId === activeParty.id && b.tableId === currentTable?.id)) &&
          b.status === 'Open'
      )
    : bills.find((b) => (b.id === currentTable?.currentBillId || b.tableId === currentTable?.id) && b.status === 'Open');

  // Customer phone / name resolution
  const detectedCustomerPhone =
    activeParty?.customerPhone ||
    currentBill?.customerPhone ||
    (!isCurrentTableEmpty ? currentTable?.customerPhone : '') ||
    '';
  const detectedCustomerName =
    activeParty?.customerName ||
    currentBill?.customerName ||
    (!isCurrentTableEmpty ? currentTable?.customerName : '') ||
    '';

  useEffect(() => {
    if (detectedCustomerPhone) {
      setCustomPhone(detectedCustomerPhone.replace(/\D/g, '').slice(-10));
    } else {
      setCustomPhone('');
    }
    if (detectedCustomerName) {
      setCustomName(detectedCustomerName);
    } else {
      setCustomName('');
    }
  }, [activeTabTableId, activePartyId, detectedCustomerPhone, detectedCustomerName]);

  const [cashierOverrideUnlock, setCashierOverrideUnlock] = useState(false);
  useEffect(() => {
    setCashierOverrideUnlock(false);
  }, [activeTabTableId, activePartyId]);

  // Retrieve ONLY orders belonging to the CURRENT OPEN BILL and active party
  const tableOrders = isCurrentTableEmpty
    ? []
    : activeParty
    ? orders.filter(
        (o) =>
          o.tableId === currentTable?.id &&
          (o.partyId === activeParty.id ||
            (currentBill && (currentBill.orderIds || []).includes(o.id)) ||
            (activeParty.billId && o.billId === activeParty.billId)) &&
          (!o.billId || bills.find((b) => b.id === o.billId)?.status === 'Open') &&
          o.status !== 'Cancelled'
      )
    : currentBill && currentBill.status === 'Open'
    ? orders.filter(
        (o) =>
          ((currentBill.orderIds || []).includes(o.id) ||
            o.billId === currentBill.id ||
            (o.tableId === currentTable?.id && (!o.billId || bills.find((b) => b.id === o.billId)?.status === 'Open'))) &&
          o.status !== 'Cancelled'
      )
    : [];

  // Collect and aggregate items across current active open orders for this table/party
  const aggregatedItemsMap = new Map<
    string,
    { key: string; name: string; variant?: string; price: number; quantity: number; image?: string; orderId: string; itemIndex: number }
  >();

  tableOrders.forEach((ord) => {
    (ord.items || []).forEach((it, idx) => {
      const key = `${it.menuItemId}-${it.price}`;
      const existing = aggregatedItemsMap.get(key);
      if (existing) {
        existing.quantity += Number(it.quantity) || 1;
      } else {
        aggregatedItemsMap.set(key, {
          key,
          name: it.name,
          variant: it.variant || 'Regular',
          price: Number(it.price) || 0,
          quantity: Number(it.quantity) || 1,
          image: it.image,
          orderId: ord.id,
          itemIndex: idx,
        });
      }
    });
  });

  const billItems = isCurrentTableEmpty ? [] : Array.from(aggregatedItemsMap.values());

  // Dynamic computation
  const itemsSubtotal = billItems.reduce((acc, it) => acc + it.price * it.quantity, 0);
  const computedSubtotal = isCurrentTableEmpty
    ? 0
    : itemsSubtotal > 0
    ? itemsSubtotal
    : Number(currentBill?.subtotal) || 0;

  const discountAmount = isCurrentTableEmpty || !currentBill
    ? 0
    : currentBill.discountType === 'percentage'
    ? Math.round((computedSubtotal * (Number(currentBill.discountValue) || 0)) / 100)
    : Number(currentBill.discountValue) || 0;

  const taxableAmount = Math.max(0, computedSubtotal - discountAmount);
  const effectiveGstPercent =
    Number(currentBill?.taxPercent) > 0
      ? Number(currentBill?.taxPercent)
      : Number(settings.gstPercent) > 0
      ? Number(settings.gstPercent)
      : 5;

  const computedTax = isCurrentTableEmpty
    ? 0
    : Math.round((taxableAmount * effectiveGstPercent) / 100);

  const computedTotal = isCurrentTableEmpty ? 0 : taxableAmount + computedTax;

  // Set default cash received when modal opens
  useEffect(() => {
    if (showCashModal) {
      setCashReceived(computedTotal);
    }
  }, [showCashModal, computedTotal]);

  // Set default split amounts when split modal opens
  useEffect(() => {
    if (showSplitModal) {
      const half = Math.floor(computedTotal / 2);
      setSplitCashAmount(half);
      setSplitUpiAmount(computedTotal - half);
      setSplitCashReceived(half);
    }
  }, [showSplitModal, computedTotal]);

  // Initialize discount modal defaults
  useEffect(() => {
    if (showDiscountModal) {
      setDiscountCustName(customName || detectedCustomerName || 'Valued Guest');
      const authorizers = settings.discountAuthorizers && settings.discountAuthorizers.length > 0
        ? settings.discountAuthorizers
        : ['Owner / Proprietor', 'General Manager', 'Restaurant Manager', 'Senior Admin'];
      setDiscountAuthorizedBy(currentBill?.discountAuthorizedBy || authorizers[0]);
      setDiscountType(currentBill?.discountType || 'percentage');
      setDiscountVal(currentBill?.discountValue || 10);
      setDiscountReason(currentBill?.discountReason || '');
    }
  }, [showDiscountModal, customName, detectedCustomerName, settings.discountAuthorizers, currentBill]);

  // DIRECT Print Bill Trigger: directly invokes window.print()
  const handlePrintBill = useCallback(() => {
    if (isCurrentTableEmpty && !currentBill && !settledBillData) {
      addToast({
        title: 'No Active Bill',
        message: 'This table is empty. Select an occupied table to print a bill.',
        type: 'warning',
      });
      return;
    }
    const origTitle = document.title;
    document.title = settings.restaurantName || 'Thermal Receipt';
    window.print();
    setTimeout(() => {
      document.title = origTitle;
    }, 1000);
  }, [isCurrentTableEmpty, currentBill, settledBillData, addToast, settings.restaurantName]);

  // Handle Ctrl+P / Cmd+P keyboard shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        if (!isCurrentTableEmpty && (computedTotal > 0 || currentBill)) {
          e.preventDefault();
          handlePrintBill();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCurrentTableEmpty, computedTotal, currentBill, handlePrintBill]);

  // Save edited customer details
  const handleSaveCustomer = () => {
    if (currentTable) {
      updateTableCustomer(currentTable.id, customName, customPhone, activeParty?.id);
      setEditingCustomer(false);
      addToast({
        title: 'Customer Details Updated',
        message: `${customName || 'Guest'} (${customPhone ? '+91 ' + customPhone : 'No Phone'}) saved to bill.`,
        type: 'success',
      });
    }
  };

  // Helper to construct clean text for WhatsApp sharing (free of broken symbols & perfectly formatted)
  const generateBillWhatsAppText = (billData: {
    billId: string;
    tableNumber?: number;
    tableName: string;
    customerName?: string;
    items: { name: string; quantity: number; price: number; variant?: string }[];
    subtotal: number;
    discountAmount: number;
    discountAuthorizedBy?: string;
    taxAmount: number;
    taxPercent: number;
    amount: number;
    paymentMode: string;
    splitCash?: number;
    splitUpi?: number;
    paidAt: string;
  }) => {
    const restaurantName = (settings.restaurantName || 'RESTAURANT').trim();
    const divider = '--------------------------------';
    const dateFormatted = new Date(billData.paidAt).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const timeFormatted = new Date(billData.paidAt).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

    const lines: string[] = [
      `*${restaurantName.toUpperCase()}*`,
      settings.tagline ? `${settings.tagline.trim()}` : '',
      settings.address ? `Address: ${settings.address.trim()}` : '',
      settings.phone || settings.gstin
        ? [settings.phone ? `Phone: ${settings.phone.trim()}` : '', settings.gstin ? `GSTIN: ${settings.gstin.trim()}` : '']
            .filter(Boolean)
            .join(' | ')
        : '',
      divider,
      `*Bill No:* #${billData.billId.slice(-6).toUpperCase()}`,
      `*Table / Order:* ${billData.tableName}`,
      `*Date & Time:* ${dateFormatted} at ${timeFormatted}`,
      `*Customer:* ${billData.customerName || 'Valued Guest'}`,
      divider,
      `*ITEMS ORDERED:*`,
      ...billData.items.map(
        (it) => `• ${it.quantity}x ${it.name}${it.variant && it.variant !== 'Regular' ? ` (${it.variant})` : ''} - Rs.${it.price * it.quantity}`
      ),
      divider,
      `Subtotal: Rs.${billData.subtotal}`,
      ...(billData.discountAmount > 0
        ? [`Discount: -Rs.${billData.discountAmount}${billData.discountAuthorizedBy ? ` (Auth: ${billData.discountAuthorizedBy})` : ''}`]
        : []),
      `GST (${billData.taxPercent}%): Rs.${billData.taxAmount}`,
      `*GRAND TOTAL: Rs.${billData.amount}*`,
      divider,
      `*Payment:* PAID via ${billData.paymentMode.toUpperCase()}${
        billData.paymentMode === 'Cash & UPI' && (billData.splitCash !== undefined || billData.splitUpi !== undefined)
          ? ` (Cash: Rs.${billData.splitCash || 0} + UPI: Rs.${billData.splitUpi || 0})`
          : ''
      }`,
      divider,
      settings.receiptFooter ? `${settings.receiptFooter.trim()}` : 'Thank you for dining with us! Please visit again.',
    ].filter(Boolean);

    return lines.join('\n');
  };

  // Payment Settlement Handler
  const handlePay = (
    mode: PaymentMode,
    details?: {
      cashReceived?: number;
      cashChange?: number;
      upiTxnId?: string;
      splitCashAmount?: number;
      splitUpiAmount?: number;
    }
  ) => {
    let billToSettle = currentBill;

    if (!billToSettle && currentTable && computedTotal > 0) {
      billToSettle = {
        id: `bill-${Date.now()}`,
        tableId: currentTable.id,
        tableName: activeParty ? `${currentTable.name} (${activeParty.partyName})` : currentTable.name,
        partyId: activeParty?.id,
        partyName: activeParty?.partyName,
        customerName: customName || detectedCustomerName,
        customerPhone: customPhone || detectedCustomerPhone,
        orderIds: tableOrders.map((o) => o.id),
        subtotal: computedSubtotal,
        discountType: 'flat',
        discountValue: 0,
        discountAmount: 0,
        taxPercent: effectiveGstPercent,
        taxAmount: computedTax,
        total: computedTotal,
        status: 'Open',
      };
    }

    if (!billToSettle) {
      addToast({
        title: 'No Bill to Settle',
        message: 'There is no open bill to pay for this table.',
        type: 'warning',
      });
      return;
    }

    const currentCustName = customName || detectedCustomerName || billToSettle.customerName;
    const currentCustPhone = customPhone || detectedCustomerPhone || billToSettle.customerPhone;

    const paymentResult = payBill(billToSettle.id, mode, details);
    if (paymentResult) {
      setShowCashModal(false);
      setShowUpiModal(false);
      setShowSplitModal(false);

      const snapData = {
        billId: billToSettle.id,
        tableNumber: currentTable?.number,
        tableName: activeParty ? `${currentTable.name} (${activeParty.partyName})` : currentTable.name,
        customerName: currentCustName,
        customerPhone: currentCustPhone,
        amount: computedTotal,
        paymentMode: mode,
        splitCash: details?.splitCashAmount,
        splitUpi: details?.splitUpiAmount,
        items: billItems.map((it) => ({
          name: it.name,
          quantity: it.quantity,
          price: it.price,
          variant: it.variant,
        })),
        subtotal: computedSubtotal,
        discountAmount,
        discountAuthorizedBy: billToSettle.discountAuthorizedBy || discountAuthorizedBy,
        taxAmount: computedTax,
        taxPercent: effectiveGstPercent,
        paidAt: new Date().toISOString(),
      };

      setSettledBillData(snapData);
      setWhatsAppPhone(currentCustPhone ? currentCustPhone.replace(/\D/g, '').slice(-10) : '');
      setShowPostPaymentModal(true);

      addToast({
        title: 'Bill Settled Successfully',
        message: `${formatINR(computedTotal)} settled via ${mode}.`,
        type: 'success',
      });
    }
  };

  // Direct Counter Bill Operations
  const handleAddDirectItem = (item: MenuItem) => {
    setDirectItems((prev) => {
      const idx = prev.findIndex((i) => i.menuItemId === item.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [
        ...prev,
        {
          menuItemId: item.id,
          name: item.name,
          price: item.price,
          quantity: 1,
          image: item.image,
          variant: item.variant || 'Regular',
        },
      ];
    });
  };

  const handleUpdateDirectQty = (menuItemId: string, delta: number) => {
    setDirectItems((prev) =>
      prev
        .map((i) => {
          if (i.menuItemId === menuItemId) {
            const nQty = i.quantity + delta;
            return nQty > 0 ? { ...i, quantity: nQty } : null;
          }
          return i;
        })
        .filter(Boolean) as {
        menuItemId: string;
        name: string;
        price: number;
        quantity: number;
        image?: string;
        variant?: string;
      }[]
    );
  };

  const handleCreateAndSettleDirect = (
    mode: PaymentMode,
    details?: {
      cashReceived?: number;
      cashChange?: number;
      upiTxnId?: string;
      splitCashAmount?: number;
      splitUpiAmount?: number;
    }
  ) => {
    if (directItems.length === 0) {
      addToast({
        title: 'No Items Selected',
        message: 'Add at least one menu dish for the direct counter bill.',
        type: 'warning',
      });
      return;
    }

    const discountDetails =
      directDiscountVal > 0
        ? {
            type: directDiscountType,
            value: directDiscountVal,
            amount: directDiscountAmount,
            authorizedBy: directDiscountAuthorizedBy || authorizerOptions[0],
            reason: directDiscountReason || 'Counter Discount',
          }
        : undefined;

    const created = createDirectBill(
      directCustName || 'Walk-in Guest',
      directCustPhone,
      directItems,
      directNotes,
      discountDetails
    );

    if (created) {
      payBill(created.id, mode, details);
      setShowDirectBillModal(false);
      setShowDirectSplitModal(false);

      const snapData = {
        billId: created.id,
        tableName: 'Direct Counter / Walk-in',
        customerName: directCustName || 'Walk-in Guest',
        customerPhone: directCustPhone,
        amount: created.total,
        paymentMode: mode,
        splitCash: details?.splitCashAmount,
        splitUpi: details?.splitUpiAmount,
        items: directItems.map((i) => ({
          name: i.name,
          quantity: i.quantity,
          price: i.price,
          variant: i.variant,
        })),
        subtotal: directSubtotal,
        discountAmount: directDiscountAmount,
        discountAuthorizedBy: discountDetails?.authorizedBy,
        taxAmount: directGst,
        taxPercent: effectiveGstPercent,
        paidAt: new Date().toISOString(),
      };

      setSettledBillData(snapData);
      setWhatsAppPhone(directCustPhone ? directCustPhone.replace(/\D/g, '').slice(-10) : '');
      setShowPostPaymentModal(true);

      setDirectItems([]);
      setDirectCustName('');
      setDirectCustPhone('');
      setDirectNotes('');
      setDirectDiscountVal(0);
      setDirectDiscountOpen(false);
      addToast({
        title: 'Direct Bill Settled',
        message: `Direct Bill #${created.id.slice(-6).toUpperCase()} settled via ${mode}.`,
        type: 'success',
      });
    }
  };

  // Order & Item Cancellation Action
  const handleExecuteCancellation = () => {
    if (cancelType === 'full_order') {
      if (!selectedCancelOrderId) {
        addToast({ title: 'Select Order', message: 'Please select an order to cancel.', type: 'warning' });
        return;
      }
      const success = cancelOrder(selectedCancelOrderId, cancelReason, cancelNotes);
      if (success) {
        setShowCancelModal(false);
        setCancelNotes('');
      }
    } else {
      if (!selectedCancelOrderId) {
        addToast({ title: 'Select Order', message: 'Please select an order item to void.', type: 'warning' });
        return;
      }
      const success = cancelOrderItem(
        selectedCancelOrderId,
        selectedCancelItemIndex,
        cancelQuantity,
        cancelReason,
        cancelNotes
      );
      if (success) {
        setShowCancelModal(false);
        setCancelNotes('');
      }
    }
  };

  // Helper to open Cancellation modal with prefill
  const handleOpenCancelModal = (orderId?: string, itemIdx?: number, maxQty?: number) => {
    if (tableOrders.length === 0) {
      addToast({
        title: 'No Active Orders',
        message: 'This table has no active kitchen orders to cancel.',
        type: 'warning',
      });
      return;
    }
    const targetOrdId = orderId || tableOrders[0].id;
    setSelectedCancelOrderId(targetOrdId);
    if (itemIdx !== undefined) {
      setCancelType('specific_item');
      setSelectedCancelItemIndex(itemIdx);
      setCancelQuantity(maxQty || 1);
    } else {
      setCancelType('full_order');
      setCancelQuantity(1);
    }
    setCancelReason('Customer Changed Mind');
    setCancelNotes('');
    setShowCancelModal(true);
  };

  // Helper function to compute what's happening at a table in real-time
  const getTableLiveKitchenStatus = (table: Table) => {
    if (table.status === 'Empty') {
      return {
        label: 'Empty Table',
        stage: 'empty',
        color: 'text-slate-400 bg-slate-100 border-slate-200',
        dotColor: 'bg-slate-300',
        icon: 'empty',
        dishProgress: '',
      };
    }

    const openBills = bills.filter((b) => b.tableId === table.id && b.status === 'Open');
    const openOrderIds = new Set(openBills.flatMap((b) => b.orderIds || []));
    
    // Only consider orders that belong to the current active open bill or active unbilled session
    const tOrders = orders.filter((o) => {
      if (o.tableId !== table.id || o.status === 'Cancelled') return false;
      if (openBills.length > 0) {
        return openOrderIds.has(o.id) || openBills.some((b) => b.id === o.billId);
      }
      return !o.billId || bills.find((b) => b.id === o.billId)?.status === 'Open';
    });

    if (tOrders.length === 0) {
      return {
        label: 'Seated • Awaiting Order',
        stage: 'seated',
        color: 'text-blue-700 bg-blue-50 border-blue-200',
        dotColor: 'bg-blue-500 animate-pulse',
        icon: 'clock',
        dishProgress: '0 orders',
      };
    }

    let totalItems = 0;
    let pendingItems = 0;
    let preparingItems = 0;
    let readyItems = 0;
    let deliveredItems = 0;

    tOrders.forEach((o) => {
      (o.items || []).forEach((it) => {
        const qty = Number(it.quantity) || 1;
        totalItems += qty;
        const s = it.status || o.status;
        if (s === 'Pending') pendingItems += qty;
        else if (s === 'Preparing') preparingItems += qty;
        else if (s === 'Ready') readyItems += qty;
        else if (s === 'Delivered') deliveredItems += qty;
      });
    });

    if (table.status === 'Pending') {
      return {
        label: 'Dining Done • Bill Requested',
        stage: 'pending_bill',
        color: 'text-amber-800 bg-amber-100 border-amber-300',
        dotColor: 'bg-amber-600 animate-ping',
        icon: 'bill',
        dishProgress: `${totalItems} items served`,
      };
    }

    if (readyItems > 0) {
      const isAllReady = readyItems === totalItems;
      return {
        label: isAllReady ? `All ${totalItems} Dishes Ready` : `${readyItems} of ${totalItems} Dishes Ready`,
        stage: 'ready',
        color: 'text-emerald-800 bg-emerald-100 border-emerald-300 ring-1 ring-emerald-400/50',
        dotColor: 'bg-emerald-500 animate-ping',
        icon: 'bell',
        dishProgress: `${readyItems} ready for waiter`,
      };
    }

    if (preparingItems > 0) {
      return {
        label: `Food Preparing in Kitchen (${preparingItems} item${preparingItems > 1 ? 's' : ''})`,
        stage: 'preparing',
        color: 'text-orange-800 bg-orange-50 border-orange-200',
        dotColor: 'bg-orange-500 animate-pulse',
        icon: 'flame',
        dishProgress: `${preparingItems} dishes cooking`,
      };
    }

    if (deliveredItems === totalItems && totalItems > 0) {
      return {
        label: `All Food Served (${totalItems} item${totalItems > 1 ? 's' : ''})`,
        stage: 'served',
        color: 'text-emerald-700 bg-emerald-50 border-emerald-200',
        dotColor: 'bg-emerald-500',
        icon: 'check',
        dishProgress: `${totalItems} dishes served`,
      };
    }

    return {
      label: `Order Sent to Kitchen (${totalItems} item${totalItems > 1 ? 's' : ''})`,
      stage: 'sent',
      color: 'text-indigo-700 bg-indigo-50 border-indigo-200',
      dotColor: 'bg-indigo-500 animate-pulse',
      icon: 'sent',
      dishProgress: `${totalItems} items queued`,
    };
  };

  // Filtered tables list
  const filteredTables = tables.filter((t) => {
    if (tableFilter === 'active') return t.status === 'Active';
    if (tableFilter === 'empty') return t.status === 'Empty';
    if (tableFilter === 'pending') return t.status === 'Pending';
    return true;
  });

  const configuredCategories =
    settings.menuCategories && settings.menuCategories.length > 0
      ? settings.menuCategories
      : ['Starters', 'Main Course', 'Beverages', 'Desserts', 'Breads', 'Biryani', 'Snacks', 'Soups'];
  const menuCategoriesInUse = Array.from(new Set(menu.map((m) => m.category).filter(Boolean)));
  const combinedCategories = Array.from(new Set([...configuredCategories, ...menuCategoriesInUse]));
  const categories = ['All', ...combinedCategories];
  const filteredDirectMenu = menu.filter((item) => {
    const matchesCat = directCategory === 'All' || item.category === directCategory;
    const matchesSearch =
      item.name.toLowerCase().includes(directSearch.toLowerCase()) ||
      item.category.toLowerCase().includes(directSearch.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const directSubtotal = directItems.reduce((acc, i) => acc + i.price * i.quantity, 0);
  const directDiscountAmount =
    directDiscountVal > 0
      ? directDiscountType === 'percentage'
        ? Math.round((directSubtotal * directDiscountVal) / 100)
        : directDiscountVal
      : 0;
  const directTaxable = Math.max(0, directSubtotal - directDiscountAmount);
  const directGst = Math.round((directTaxable * effectiveGstPercent) / 100);
  const directTotal = directTaxable + directGst;

  const receiptBillNumber = currentBill?.id
    ? currentBill.id.slice(-6).toUpperCase()
    : settledBillData
    ? settledBillData.billId.slice(-6).toUpperCase()
    : currentTable
    ? `${currentTable.number}01`
    : '1001';

  const authorizerOptions =
    settings.discountAuthorizers && settings.discountAuthorizers.length > 0
      ? settings.discountAuthorizers
      : ['Owner / Proprietor', 'General Manager', 'Restaurant Manager', 'Senior Admin', 'Partner'];

  const currentTableKitchenStatus = getTableLiveKitchenStatus(currentTable);

  return (
    <div className="min-h-screen bg-[#F3FAF6] flex flex-col font-sans selection:bg-emerald-100">
      {/* Top Header */}
      <header className="bg-[#0B3B24] text-white px-4 sm:px-6 py-3.5 flex items-center justify-between border-b border-emerald-900/60 shadow-md sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <BrandLogo
            logoUrl={settings.logoUrl}
            alt={settings.restaurantName || 'Logo'}
            className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 overflow-hidden shrink-0 shadow-xs"
            fallbackIcon={<Sprout className="w-6 h-6 text-emerald-400" />}
          />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-black tracking-wide text-white">
                {settings.restaurantName}
              </h1>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Billing Counter
              </span>
            </div>
            <p className="text-xs text-emerald-200/70">
              Cashier: <strong className="text-white">{currentUser?.name || 'Admin Desk'}</strong> • {formatDate(currentTime)} • {formatTime(currentTime)}
            </p>
          </div>
        </div>

        {/* Header Right Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Table View Toggle: Billing Desk vs Floor Map Grid */}
          <div className="flex items-center bg-emerald-950/60 p-1 rounded-xl border border-emerald-800/80">
            <button
              onClick={() => setBillingViewMode('desk')}
              title="Split View with Table List and Active Bill Desk"
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                billingViewMode === 'desk'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-emerald-300 hover:text-white'
              }`}
            >
              <Receipt className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Billing Desk</span>
            </button>
            <button
              onClick={() => setBillingViewMode('grid')}
              title="Full Floor Table Map Grid View"
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                billingViewMode === 'grid'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-emerald-300 hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Table Map Grid</span>
            </button>
          </div>

          {/* Live Multi-Device Sync Indicator */}
          <button
            onClick={() => {
              refreshServerSync();
              addToast({
                title: 'Live Sync',
                message: 'All bills, tables, and orders synchronized.',
                type: 'info',
              });
            }}
            title="Click to refresh tables and open bills from server"
            className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1.5 rounded-xl bg-emerald-900/60 hover:bg-emerald-900 border border-emerald-700/60 text-emerald-300 transition-colors cursor-pointer"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="hidden sm:inline">Live Sync</span>
          </button>

          {/* Direct Walk-in / Counter Order Button */}
          <button
            onClick={() => setShowDirectBillModal(true)}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Direct Walk-in Bill</span>
            <span className="sm:hidden">Counter Bill</span>
          </button>

          {/* User Profile / Logout */}
          <div className="relative">
            <button
              onClick={() => setUserDropdownOpen(!userDropdownOpen)}
              className="flex items-center gap-2 bg-emerald-900/60 hover:bg-emerald-900 px-3 py-1.5 rounded-xl border border-emerald-700/60 transition-colors cursor-pointer"
            >
              <div className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold">
                {currentUser?.name ? currentUser.name.charAt(0) : 'C'}
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-emerald-300" />
            </button>

            {userDropdownOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-white text-slate-800 rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 animate-in fade-in">
                <div className="px-3.5 py-2 border-b border-slate-100">
                  <p className="text-xs font-bold text-slate-900">{currentUser?.name}</p>
                  <p className="text-[10px] text-slate-500 capitalize">{currentUser?.role}</p>
                </div>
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

      {/* Main Split POS Billing Workspace or Full Table Map Grid */}
      {billingViewMode === 'grid' ? (
        <div className="flex-1 p-4 sm:p-6 overflow-y-auto bg-[#F3FAF6] flex flex-col space-y-4">
          {/* Top Filter and KPI Header */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-700">Filter Tables:</span>
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold">
                <button
                  onClick={() => setTableFilter('all')}
                  className={`px-3 py-1 rounded-lg cursor-pointer ${
                    tableFilter === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  All ({tables.length})
                </button>
                <button
                  onClick={() => setTableFilter('active')}
                  className={`px-3 py-1 rounded-lg cursor-pointer flex items-center gap-1.5 ${
                    tableFilter === 'active' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  Active ({tables.filter((t) => t.status === 'Active').length})
                </button>
                <button
                  onClick={() => setTableFilter('pending')}
                  className={`px-3 py-1 rounded-lg cursor-pointer flex items-center gap-1.5 ${
                    tableFilter === 'pending' ? 'bg-amber-600 text-white shadow-xs' : 'text-slate-600'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                  Bill Due ({tables.filter((t) => t.status === 'Pending').length})
                </button>
                <button
                  onClick={() => setTableFilter('empty')}
                  className={`px-3 py-1 rounded-lg cursor-pointer ${
                    tableFilter === 'empty' ? 'bg-slate-800 text-white shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Empty ({tables.filter((t) => t.status === 'Empty').length})
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowDirectBillModal(true)}
                className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Direct Counter Bill</span>
              </button>
            </div>
          </div>

          {/* Table Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {filteredTables.map((table) => {
              const statusInfo = getTableLiveKitchenStatus(table);
              const isEmpty = table.status === 'Empty';
              const isPending = table.status === 'Pending';
              const isActive = table.status === 'Active';

              let tableLiveTotal = 0;
              let tablePartiesCount = 0;

              if (!isEmpty) {
                const openBills = bills.filter((b) => b.tableId === table.id && b.status === 'Open');
                const openOrderIds = new Set(openBills.flatMap((b) => b.orderIds || []));
                const tOrders = orders.filter(
                  (o) =>
                    (openOrderIds.has(o.id) || openBills.some((b) => b.id === o.billId)) &&
                    (!o.billId || bills.find((b) => b.id === o.billId)?.status === 'Open') &&
                    o.status !== 'Cancelled'
                );
                const sub = tOrders.reduce(
                  (sum, o) =>
                    sum + (o.items || []).reduce((s, it) => s + (Number(it.price) || 0) * (Number(it.quantity) || 1), 0),
                  0
                );
                const openRecorded = openBills.reduce((sum, b) => sum + (Number(b.total) || 0), 0);
                tableLiveTotal = sub > 0 ? sub + Math.round((sub * effectiveGstPercent) / 100) : openRecorded;
                tablePartiesCount = table.parties ? table.parties.length : 0;
              }

              const tableMax = table.maxCapacity || table.capacity || 4;
              const tableSeated = (table.parties && table.parties.length > 0)
                ? table.parties.reduce((sum, p) => sum + (Number(p.guests) || 0), 0)
                : (table.currentGuests || 0);

              return (
                <div
                  key={table.id}
                  onClick={() => {
                    setActiveTabTableId(table.id);
                    setBillingViewMode('desk');
                  }}
                  className={`p-4 rounded-3xl border transition-all cursor-pointer flex flex-col justify-between hover:shadow-md ${
                    isPending
                      ? 'bg-amber-50/90 border-amber-400 ring-2 ring-amber-300 shadow-xs'
                      : isActive
                      ? 'bg-white border-emerald-300 ring-1 ring-emerald-200 shadow-xs'
                      : 'bg-white/80 border-slate-200 opacity-80 hover:opacity-100'
                  }`}
                >
                  <div>
                    {/* Top Table Badge & Status */}
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-xl bg-slate-900 text-white flex items-center justify-center text-xs font-black">
                          {table.number}
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900 text-sm leading-none">{table.name}</h4>
                          <span className="text-[10px] text-slate-400 font-medium">{table.section || 'Main Hall'}</span>
                        </div>
                      </div>
                      <Badge
                        variant={isActive ? 'active' : isPending ? 'pending' : 'empty'}
                        size="sm"
                        dot
                      >
                        {isPending ? 'Bill Due' : table.status}
                      </Badge>
                    </div>

                    {/* Kitchen Stage Progress */}
                    <div className="my-2">
                      <div className={`px-2.5 py-1 rounded-xl border flex items-center gap-1.5 text-[11px] font-bold ${statusInfo.color}`}>
                        <span className={`w-2 h-2 rounded-full ${statusInfo.dotColor} shrink-0`} />
                        <span className="truncate">{statusInfo.label}</span>
                      </div>
                    </div>

                    {/* Guests & Customer Info */}
                    <div className="flex items-center justify-between text-xs text-slate-500 py-1">
                      <span>{tableSeated} / {tableMax} Seats</span>
                      <span>{tablePartiesCount > 1 ? `${tablePartiesCount} Bills` : (table.customerName || 'Dine-in')}</span>
                    </div>
                  </div>

                  {/* Running Bill Total & Settle Action */}
                  <div className="pt-3 border-t border-slate-100 mt-3 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 font-medium block">Running Total</span>
                      <span className={`text-base font-black ${tableLiveTotal > 0 ? 'text-emerald-700' : 'text-slate-400'}`}>
                        {tableLiveTotal > 0 ? formatINR(tableLiveTotal) : '₹ 0'}
                      </span>
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveTabTableId(table.id);
                        setBillingViewMode('desk');
                      }}
                      className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-emerald-600 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
                    >
                      {isPending ? 'Settle Now' : 'Open Bill'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
      /* Main Split POS Billing Workspace */
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Left Sidebar Table List (Shows live kitchen status & table status) */}
        <div className="w-full md:w-84 lg:w-92 bg-white border-r border-slate-200/90 flex flex-col shrink-0">
          {/* Tables Filter Header */}
          <div className="p-3.5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-emerald-600" />
                Live Tables ({tables.length})
              </h2>
            </div>

            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-[10px] font-bold">
              <button
                onClick={() => setTableFilter('all')}
                className={`px-2 py-0.5 rounded-lg cursor-pointer ${
                  tableFilter === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                }`}
              >
                All
              </button>
              <button
                onClick={() => setTableFilter('active')}
                className={`px-2 py-0.5 rounded-lg cursor-pointer flex items-center gap-1 ${
                  tableFilter === 'active' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-500'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                Active
              </button>
              <button
                onClick={() => setTableFilter('pending')}
                className={`px-2 py-0.5 rounded-lg cursor-pointer flex items-center gap-1 ${
                  tableFilter === 'pending' ? 'bg-amber-600 text-white shadow-xs' : 'text-slate-500'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-amber-300" />
                Bill Due
              </button>
              <button
                onClick={() => setTableFilter('empty')}
                className={`px-2 py-0.5 rounded-lg cursor-pointer ${
                  tableFilter === 'empty' ? 'bg-slate-700 text-white shadow-xs' : 'text-slate-500'
                }`}
              >
                Empty
              </button>
            </div>
          </div>

          {/* Sidebar Tables List with Live Kitchen Status for each table */}
          <div className="flex-1 p-2.5 space-y-2.5 overflow-y-auto max-h-[calc(100vh-140px)]">
            {filteredTables.map((table) => {
              const isSelected = table.id === activeTabTableId;
              const statusInfo = getTableLiveKitchenStatus(table);
              const isEmpty = table.status === 'Empty';
              const isPending = table.status === 'Pending';
              const isActive = table.status === 'Active';

              let tableLiveTotal = 0;
              let tablePartiesCount = 0;

              if (!isEmpty) {
                const openBills = bills.filter((b) => b.tableId === table.id && b.status === 'Open');
                const openOrderIds = new Set(openBills.flatMap((b) => b.orderIds || []));
                const tOrders = orders.filter(
                  (o) =>
                    (openOrderIds.has(o.id) || openBills.some((b) => b.id === o.billId)) &&
                    (!o.billId || bills.find((b) => b.id === o.billId)?.status === 'Open') &&
                    o.status !== 'Cancelled'
                );
                const sub = tOrders.reduce(
                  (sum, o) =>
                    sum + (o.items || []).reduce((s, it) => s + (Number(it.price) || 0) * (Number(it.quantity) || 1), 0),
                  0
                );
                const openRecorded = openBills.reduce((sum, b) => sum + (Number(b.total) || 0), 0);
                tableLiveTotal = sub > 0 ? sub + Math.round((sub * effectiveGstPercent) / 100) : openRecorded;
                tablePartiesCount = table.parties ? table.parties.length : 0;
              }

              const tableMax = table.maxCapacity || table.capacity || 4;
              const tableSeated = (table.parties && table.parties.length > 0)
                ? table.parties.reduce((sum, p) => sum + (Number(p.guests) || 0), 0)
                : (table.currentGuests || 0);

              return (
                <div
                  key={table.id}
                  onClick={() => setActiveTabTableId(table.id)}
                  className={`p-3 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'bg-emerald-50/90 border-emerald-500 ring-2 ring-emerald-400/50 shadow-sm'
                      : isPending
                      ? 'bg-amber-50/90 border-amber-400 shadow-2xs'
                      : isActive
                      ? 'bg-white border-slate-200/90 hover:border-emerald-300 shadow-xs'
                      : 'bg-white border-slate-200/70 hover:border-slate-300 opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1.5">
                    <div className="flex items-center gap-1.5 font-black text-slate-900 text-xs">
                      <div className="w-5 h-5 rounded-md bg-slate-100 flex items-center justify-center text-[10px] text-slate-700 font-bold">
                        {table.number}
                      </div>
                      <span>{table.name}</span>
                    </div>
                    <Badge
                      variant={isActive ? 'active' : isPending ? 'pending' : 'empty'}
                      size="sm"
                      dot
                    >
                      {isPending ? 'Bill Due' : table.status}
                    </Badge>
                  </div>

                  {/* Live Table Stage / Kitchen Progress Pill */}
                  <div className="mb-2">
                    <div className={`px-2 py-1 rounded-xl border flex items-center gap-1.5 text-[10px] font-bold ${statusInfo.color}`}>
                      <span className={`w-2 h-2 rounded-full ${statusInfo.dotColor} shrink-0`} />
                      <span className="truncate">{statusInfo.label}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-500 font-medium mb-1.5">
                    <span>Max {tableMax}p • {table.section || 'Hall'}</span>
                    <span>
                      {isActive
                        ? `${tableSeated} Seated`
                        : isPending
                        ? 'Dining Done'
                        : 'Empty'}
                    </span>
                  </div>

                  {tablePartiesCount > 1 && (
                    <div className="mb-1.5">
                      <span className="text-[9px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200/60 px-2 py-0.5 rounded-md">
                        {tablePartiesCount} Separate Customer Bills
                      </span>
                    </div>
                  )}

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[10px] text-slate-400 font-medium">Current Bill</span>
                    <span
                      className={`text-xs font-black ${
                        tableLiveTotal > 0 ? 'text-emerald-700' : 'text-slate-400'
                      }`}
                    >
                      {tableLiveTotal > 0 ? formatINR(tableLiveTotal) : '₹ 0'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Main Billing Desk */}
        <div className="flex-1 bg-[#F3FAF6] p-4 sm:p-6 overflow-y-auto flex flex-col justify-between">
          {isCurrentTableEmpty ? (
            /* Empty Table State */
            <div className="my-auto max-w-md mx-auto text-center p-8 bg-white rounded-3xl border border-slate-200/90 shadow-sm space-y-4 animate-in fade-in">
              <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <UtensilsCrossed className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {currentTable.name} is Currently Empty
                </h3>
                <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                  All previous bills for this table have been settled. No pending orders or active bills.
                </p>
              </div>
              <div className="pt-2 flex justify-center">
                <button
                  onClick={() => setShowDirectBillModal(true)}
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  New Direct Walk-in Bill
                </button>
              </div>
            </div>
          ) : (
            /* Active Table Billing Desk */
            <div className="space-y-4 max-w-4xl mx-auto w-full">
              {/* Multi-Party Tabs */}
              {tableParties.length > 1 && (
                <div className="bg-white p-2.5 rounded-2xl border border-slate-200/90 shadow-xs flex items-center justify-between gap-2 overflow-x-auto">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-700 pl-2">Separate Bills:</span>
                    {tableParties.map((party) => {
                      const isPartySelected = party.id === activePartyId;
                      const pBill = bills.find(
                        (b) =>
                          (b.id === party.billId || (b.partyId === party.id && b.tableId === currentTable.id)) &&
                          b.status === 'Open'
                      );
                      const pOrders = orders.filter(
                        (o) =>
                          o.tableId === currentTable.id &&
                          o.partyId === party.id &&
                          (!o.billId || bills.find((b) => b.id === o.billId)?.status === 'Open') &&
                          o.status !== 'Cancelled'
                      );
                      const pSub = pOrders.reduce(
                        (sum, ord) =>
                          sum +
                          (ord.items || []).reduce((s, it) => s + (Number(it.price) || 0) * (Number(it.quantity) || 1), 0),
                        0
                      );
                      const pTotal = pSub > 0 ? pSub + Math.round((pSub * effectiveGstPercent) / 100) : Number(pBill?.total) || 0;

                      return (
                        <button
                          key={party.id}
                          onClick={() => setActivePartyId(party.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                            isPartySelected
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                          }`}
                        >
                          <span>{party.partyName} ({party.customerName || `${party.guests} Guests`})</span>
                          <span
                            className={`text-[10px] px-1.5 py-0.2 rounded-md ${
                              isPartySelected ? 'bg-emerald-700 text-white' : 'bg-slate-200 text-slate-700 font-bold'
                            }`}
                          >
                            {formatINR(pTotal)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Customer Info Header with Live Table Kitchen Progress */}
              <div className="bg-white p-4 rounded-3xl border border-slate-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-black text-base border border-emerald-200">
                    {currentTable.number}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-black text-slate-900">
                        {currentTable.name}
                        {activeParty ? ` • ${activeParty.partyName}` : ''}
                      </h3>
                      <Badge variant="active" size="sm">
                        Bill #{currentBill?.id ? currentBill.id.slice(-6).toUpperCase() : 'NEW'}
                      </Badge>
                    </div>
                    {editingCustomer ? (
                      <div className="flex items-center gap-2 mt-1">
                        <input
                          type="text"
                          value={customName}
                          onChange={(e) => setCustomName(e.target.value)}
                          placeholder="Customer Name"
                          className="px-2 py-0.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-semibold"
                        />
                        <input
                          type="tel"
                          value={customPhone}
                          onChange={(e) => setCustomPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                          placeholder="Phone Number"
                          className="px-2 py-0.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-semibold w-28"
                        />
                        <button
                          onClick={handleSaveCustomer}
                          className="p-1 text-emerald-600 hover:bg-emerald-50 rounded-md cursor-pointer"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-2">
                        <span>{customName || detectedCustomerName || 'Guest'}</span>
                        {customPhone || detectedCustomerPhone ? (
                          <span className="font-semibold text-slate-700">
                            • +91 {customPhone || detectedCustomerPhone}
                          </span>
                        ) : null}
                        <button
                          onClick={() => setEditingCustomer(true)}
                          className="text-[11px] text-emerald-600 hover:underline font-semibold cursor-pointer ml-1"
                        >
                          Edit
                        </button>
                      </p>
                    )}
                  </div>
                </div>

                {/* Live Kitchen & Order Status Pill for this Table */}
                <div className="flex items-center gap-2">
                  <div className={`px-3 py-1.5 rounded-2xl border text-xs font-bold flex items-center gap-2 ${currentTableKitchenStatus.color}`}>
                    <span className={`w-2.5 h-2.5 rounded-full ${currentTableKitchenStatus.dotColor}`} />
                    <span>{currentTableKitchenStatus.label}</span>
                  </div>

                  {/* Cashier Order Cancel / Void Button */}
                  {tableOrders.length > 0 && (
                    <button
                      onClick={() => handleOpenCancelModal()}
                      className="px-3 py-1.5 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                      title="Cancel Order or Void Specific Items (Cashier Only)"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      <span>Cancel / Void</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Status Banner: Food in Kitchen vs Bill Sent by Waiter */}
              {currentTable && currentTable.status === 'Active' && !cashierOverrideUnlock && tableOrders.length > 0 && (
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs">
                  <div className="flex items-center gap-2.5">
                    <Clock className="w-5 h-5 text-amber-600 shrink-0" />
                    <div>
                      <h4 className="text-xs font-bold text-amber-950">Food in Kitchen / Table Dining</h4>
                      <p className="text-[11px] text-amber-800">
                        Dishes are currently being prepared or served. Billing unlocks once waiter delivers items and clicks <strong>&ldquo;Send Bill to Cashier&rdquo;</strong>.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCashierOverrideUnlock(true)}
                    className="px-3 py-1.5 rounded-xl bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold shrink-0 cursor-pointer shadow-2xs transition-colors"
                  >
                    Unlock &amp; Settle Now
                  </button>
                </div>
              )}

              {currentTable && currentTable.status === 'Pending' && tableOrders.length > 0 && (
                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 flex items-center gap-2.5 shadow-2xs">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div>
                    <h4 className="text-xs font-bold text-emerald-950">🔔 Bill Ready for Settlement (Sent by Waiter)</h4>
                    <p className="text-[11px] text-emerald-800">
                      All food items delivered. Waiter has sent the bill to the counter for settlement.
                    </p>
                  </div>
                </div>
              )}

              {/* Order Items Table */}
              <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-bold text-slate-900">
                      Dishes & Items ({billItems.length} items)
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Live synced from Kitchen & Waiter tickets
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {tableOrders.length > 0 && (
                      <span className="text-[11px] font-bold text-slate-500 font-mono bg-slate-100 px-2 py-0.5 rounded-lg">
                        {tableOrders.length} Order Round{tableOrders.length > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>
                </div>

                {billItems.length === 0 ? (
                  <div className="p-8 text-center space-y-2">
                    <UtensilsCrossed className="w-8 h-8 text-slate-300 mx-auto" />
                    <p className="text-xs font-semibold text-slate-600">No active orders placed yet</p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 max-h-[320px] overflow-y-auto">
                    <div className="grid grid-cols-12 px-4 py-2.5 bg-slate-50/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider sticky top-0 z-10 backdrop-blur-xs">
                      <span className="col-span-5">Item Description</span>
                      <span className="col-span-2 text-center">Qty</span>
                      <span className="col-span-2 text-right">Price</span>
                      <span className="col-span-2 text-right">Amount</span>
                      <span className="col-span-1 text-center">Void</span>
                    </div>

                    {billItems.map((item, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-12 px-4 py-3 items-center text-xs text-slate-800 hover:bg-slate-50/50 transition-colors"
                      >
                        <div className="col-span-5 flex items-center gap-2.5 min-w-0">
                          {item.image && (
                            <img
                              src={item.image}
                              alt={item.name}
                              className="w-8 h-8 rounded-lg object-cover border border-slate-100 shrink-0"
                            />
                          )}
                          <div className="truncate">
                            <span className="font-bold text-slate-900 block truncate">
                              {item.name}
                            </span>
                            {item.variant && item.variant !== 'Regular' && (
                              <span className="text-[10px] text-slate-400">({item.variant})</span>
                            )}
                          </div>
                        </div>

                        <div className="col-span-2 text-center font-bold text-slate-900">
                          {item.quantity}×
                        </div>

                        <div className="col-span-2 text-right text-slate-500">
                          {formatINR(item.price)}
                        </div>

                        <div className="col-span-2 text-right font-bold text-slate-900">
                          {formatINR(item.price * item.quantity)}
                        </div>

                        <div className="col-span-1 text-center">
                          <button
                            onClick={() => handleOpenCancelModal(item.orderId, item.itemIndex, item.quantity)}
                            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Void this specific item (Cashier only)"
                          >
                            <Ban className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Billing Summary & 3 Payment Options: Cash, UPI, and Cash & UPI (Card Removed) */}
              <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-md space-y-4">
                {/* Summary Breakdown Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b border-slate-100 items-center">
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between text-slate-500">
                      <span>Items Subtotal:</span>
                      <span className="font-bold text-slate-900">{formatINR(computedSubtotal)}</span>
                    </div>

                    <div className="flex justify-between items-center text-slate-500">
                      <div className="flex items-center gap-1.5">
                        <span>Discount:</span>
                        <button
                          onClick={() => setShowDiscountModal(true)}
                          className="text-[10px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded-lg cursor-pointer flex items-center gap-1"
                        >
                          <Percent className="w-3 h-3" />
                          {discountAmount > 0 ? 'Edit Discount' : '+ Add Discount'}
                        </button>
                      </div>
                      <div className="text-right">
                        <span className={discountAmount > 0 ? 'text-emerald-600 font-bold block' : 'text-slate-400'}>
                          {discountAmount > 0 ? `- ${formatINR(discountAmount)}` : '₹ 0'}
                        </span>
                        {discountAmount > 0 && currentBill?.discountAuthorizedBy && (
                          <span className="text-[10px] text-slate-400 block">
                            Auth: {currentBill.discountAuthorizedBy}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex justify-between text-slate-500">
                      <span>GST ({effectiveGstPercent}%):</span>
                      <span className="font-bold text-slate-900">{formatINR(computedTax)}</span>
                    </div>
                  </div>

                  {/* Emerald Total Box */}
                  <div className="bg-emerald-50/90 p-4 rounded-2xl border border-emerald-200 flex flex-col justify-between">
                    <div className="flex items-center justify-between text-xs font-bold text-emerald-950 uppercase tracking-wider">
                      <span>Total Amount Due</span>
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                        GST Included
                      </span>
                    </div>
                    <div className="text-2xl sm:text-3xl font-black text-emerald-900 mt-1">
                      {formatINR(computedTotal)}
                    </div>
                  </div>
                </div>

                {/* 3 Settlement Buttons (Cash, UPI, Cash & UPI) + Direct Thermal Print Button */}
                {(() => {
                  const isTableBillingLocked = Boolean(
                    currentTable && currentTable.status === 'Active' && !cashierOverrideUnlock && tableOrders.length > 0
                  );

                  return (
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {/* Button 1: Cash */}
                        <button
                          type="button"
                          disabled={computedTotal <= 0 || isTableBillingLocked}
                          onClick={() => setShowCashModal(true)}
                          className="py-3 px-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-all active:scale-98 cursor-pointer"
                        >
                          <Banknote className="w-4 h-4" />
                          <span>Pay Cash</span>
                        </button>

                        {/* Button 2: UPI */}
                        <button
                          type="button"
                          disabled={computedTotal <= 0 || isTableBillingLocked}
                          onClick={() => {
                            setUpiReceived(computedTotal);
                            setUpiTxnRef('');
                            setShowUpiModal(true);
                          }}
                          className="py-3 px-3 rounded-2xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-all active:scale-98 cursor-pointer"
                        >
                          <Smartphone className="w-4 h-4" />
                          <span>Pay UPI</span>
                        </button>

                        {/* Button 3: Cash & UPI (Split) */}
                        <button
                          type="button"
                          disabled={computedTotal <= 0 || isTableBillingLocked}
                          onClick={() => setShowSplitModal(true)}
                          className="py-3 px-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-all active:scale-98 cursor-pointer"
                        >
                          <Split className="w-4 h-4" />
                          <span>Cash &amp; UPI</span>
                        </button>

                        {/* Button 4: Direct Thermal Print */}
                        <button
                          type="button"
                          onClick={handlePrintBill}
                          className="py-3 px-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-2 border border-slate-800 transition-all active:scale-98 cursor-pointer"
                          title="Direct Print Bill (Ctrl+P)"
                        >
                          <Printer className="w-4 h-4 text-emerald-400" />
                          <span>Print Bill</span>
                        </button>
                      </div>

                      {isTableBillingLocked && (
                        <div className="pt-1.5 text-center">
                          <p className="text-xs font-semibold text-amber-700 flex items-center justify-center gap-1.5">
                            <Clock className="w-3.5 h-3.5" />
                            <span>Table is dining. Cashier payment unlocks after waiter delivers dishes and sends bill.</span>
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>
          )}
        </div>
      </div>
      )}

      {/* ================= HIDDEN PRINTABLE THERMAL RECEIPT (80MM / 58MM STANDARD) ================= */}
      <div id="printable-receipt" className="hidden print:block font-mono text-xs leading-relaxed text-slate-900">
        {/* Restaurant Header */}
        <div className="text-center pb-2.5 border-b border-dashed border-slate-400">
          <h2 className="text-base font-black uppercase tracking-wider text-black">
            {settings.restaurantName}
          </h2>
          <p className="text-[11px] text-black mt-0.5">{settings.tagline}</p>
          <p className="text-[10px] text-black mt-0.5 max-w-[240px] mx-auto">{settings.address}</p>
          <p className="text-[10px] text-black">Ph: {settings.phone}</p>
          <p className="text-[10px] text-black font-bold mt-0.5">GSTIN: {settings.gstin}</p>
        </div>

        {/* Bill Meta */}
        <div className="py-2 border-b border-dashed border-slate-400 text-[11px] space-y-1">
          <div className="flex justify-between font-bold">
            <span>Bill No: #{receiptBillNumber}</span>
            <span>Table: {settledBillData?.tableName || (activeParty ? `${currentTable?.name} (${activeParty.partyName})` : currentTable?.name || 'Counter')}</span>
          </div>
          <div className="flex justify-between">
            <span>Date: {new Date().toLocaleDateString('en-IN')}</span>
            <span>Time: {formatTimeFromIso(settledBillData?.paidAt || currentBill?.paidAt || new Date().toISOString())}</span>
          </div>
          <div className="flex justify-between">
            <span>Customer: {customName || detectedCustomerName || settledBillData?.customerName || 'Guest'}</span>
            <span>Cashier: {currentUser?.name || 'Cashier'}</span>
          </div>
        </div>

        {/* Items Table */}
        <div className="py-2.5 border-b border-dashed border-slate-400">
          <div className="flex justify-between font-bold text-[11px] pb-1 border-b border-slate-300">
            <span className="w-1/2">ITEM</span>
            <span className="w-1/6 text-center">QTY</span>
            <span className="w-1/6 text-right">RATE</span>
            <span className="w-1/6 text-right">AMT</span>
          </div>
          <div className="divide-y divide-slate-200 py-1">
            {(settledBillData?.items || billItems).map((item, idx) => (
              <div key={idx} className="flex justify-between py-1 text-[11px]">
                <span className="w-1/2 font-medium truncate pr-1">
                  {item.name}
                  {item.variant && item.variant !== 'Regular' ? ` (${item.variant})` : ''}
                </span>
                <span className="w-1/6 text-center font-bold">{item.quantity}</span>
                <span className="w-1/6 text-right">{item.price}</span>
                <span className="w-1/6 text-right font-bold">{item.price * item.quantity}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Totals & Tax */}
        <div className="py-2 space-y-1 text-[11px]">
          <div className="flex justify-between">
            <span>Sub Total:</span>
            <span>{formatINR(settledBillData?.subtotal || computedSubtotal)}</span>
          </div>

          {(settledBillData?.discountAmount || discountAmount) > 0 && (
            <div className="flex justify-between font-semibold">
              <span>
                Discount ({settledBillData?.discountAuthorizedBy || currentBill?.discountAuthorizedBy || 'Admin'}):
              </span>
              <span>- {formatINR(settledBillData?.discountAmount || discountAmount)}</span>
            </div>
          )}

          <div className="flex justify-between">
            <span>CGST ({(effectiveGstPercent / 2).toFixed(1)}%):</span>
            <span>{formatINR((settledBillData?.taxAmount || computedTax) / 2)}</span>
          </div>
          <div className="flex justify-between">
            <span>SGST ({(effectiveGstPercent / 2).toFixed(1)}%):</span>
            <span>{formatINR((settledBillData?.taxAmount || computedTax) / 2)}</span>
          </div>

          <div className="flex justify-between text-sm font-black pt-1.5 border-t border-dashed border-slate-400">
            <span>GRAND TOTAL:</span>
            <span>{formatINR(settledBillData?.amount || computedTotal)}</span>
          </div>

          {/* Payment Mode info */}
          <div className="flex justify-between pt-1 text-[10px] font-bold">
            <span>Payment Mode:</span>
            <span className="uppercase">
              {settledBillData?.paymentMode || currentBill?.paymentMode || 'PAID'}
              {settledBillData?.paymentMode === 'Cash & UPI' && settledBillData.splitCash && settledBillData.splitUpi
                ? ` (Cash: ₹${settledBillData.splitCash} + UPI: ₹${settledBillData.splitUpi})`
                : ''}
            </span>
          </div>
        </div>

        {/* Thermal Footer */}
        <div className="text-center pt-2.5 border-t border-dashed border-slate-400 text-[10px] text-slate-600 space-y-1">
          <p>{settings.receiptFooter}</p>
          <p className="font-bold text-[9px] tracking-wider text-slate-800">
            --- {settings.restaurantName.toUpperCase()} ---
          </p>
        </div>
      </div>

      {/* ================= CASH PAYMENT MODAL ================= */}
      {showCashModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 animate-in zoom-in-95 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                  <Banknote className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">Cash Payment Settlement</h3>
              </div>
              <button
                onClick={() => setShowCashModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-emerald-50 p-4 rounded-2xl border border-emerald-200 text-center">
              <p className="text-xs font-bold text-emerald-800">Total Bill Amount</p>
              <p className="text-2xl font-black text-emerald-950 mt-0.5">{formatINR(computedTotal)}</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Cash Received from Customer (₹)
              </label>
              <input
                type="number"
                value={cashReceived || ''}
                onChange={(e) => setCashReceived(Number(e.target.value) || 0)}
                placeholder="Enter amount"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-base font-bold text-slate-900"
              />
            </div>

            {/* Quick Currency Presets */}
            <div className="grid grid-cols-4 gap-1.5">
              {[computedTotal, 500, 1000, 2000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setCashReceived(amt)}
                  className="py-1.5 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
                >
                  ₹{amt}
                </button>
              ))}
            </div>

            {/* Change Due Calculation */}
            <div className="p-3 rounded-xl bg-slate-100 flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-600">Change Due to Customer:</span>
              <span className={`font-black text-sm ${cashReceived >= computedTotal ? 'text-emerald-700' : 'text-rose-600'}`}>
                {cashReceived >= computedTotal ? formatINR(cashReceived - computedTotal) : 'Short Amount'}
              </span>
            </div>

            <div className="pt-2 flex gap-2">
              <button
                type="button"
                onClick={() => setShowCashModal(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={cashReceived < computedTotal}
                onClick={() =>
                  handlePay('Cash', {
                    cashReceived,
                    cashChange: Math.max(0, cashReceived - computedTotal),
                  })
                }
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs cursor-pointer shadow-sm"
              >
                Complete Payment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= UPI PAYMENT SETTLEMENT MODAL (NO QR) ================= */}
      {showUpiModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 animate-in zoom-in-95 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">UPI Payment Settlement</h3>
                  <p className="text-[11px] text-slate-500">Google Pay • PhonePe • Paytm • BHIM</p>
                </div>
              </div>
              <button
                onClick={() => setShowUpiModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-blue-50 p-4 rounded-2xl border border-blue-200 text-center">
              <p className="text-xs font-bold text-blue-800">Total Bill Amount</p>
              <p className="text-2xl font-black text-blue-950 mt-0.5">{formatINR(computedTotal)}</p>
              {settings.upiId && (
                <p className="text-[11px] text-blue-700 mt-1 font-mono font-medium">
                  UPI VPA: {settings.upiId} ({settings.upiName || settings.restaurantName})
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                UPI Amount Received (₹)
              </label>
              <input
                type="number"
                value={upiReceived || ''}
                onChange={(e) => setUpiReceived(Number(e.target.value) || 0)}
                placeholder="Enter amount"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-base font-bold text-slate-900"
              />
            </div>

            {/* Quick Currency Presets */}
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setUpiReceived(computedTotal)}
                className="py-1.5 px-2 rounded-lg bg-blue-100 hover:bg-blue-200 text-blue-800 text-xs font-bold transition-colors cursor-pointer text-center"
              >
                Exact Amount: {formatINR(computedTotal)}
              </button>
              <button
                type="button"
                onClick={() => setUpiTxnRef(`UPI-${Date.now().toString().slice(-6)}`)}
                className="py-1.5 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer text-center truncate"
              >
                Auto Reference ID
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                UPI Reference / UTR Number (Optional)
              </label>
              <input
                type="text"
                value={upiTxnRef}
                onChange={(e) => setUpiTxnRef(e.target.value)}
                placeholder="e.g. 12-digit UTR or App Txn ID"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-medium text-slate-800"
              />
            </div>

            <div className="pt-2 flex gap-2">
              <button
                type="button"
                onClick={() => setShowUpiModal(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={upiReceived < computedTotal}
                onClick={() =>
                  handlePay('UPI', {
                    upiTxnId: upiTxnRef.trim() || `UPI-${Date.now().toString().slice(-6)}`,
                  })
                }
                className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold text-xs cursor-pointer shadow-sm"
              >
                Complete Payment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= CASH & UPI SPLIT MODAL (NEW) ================= */}
      {showSplitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-in zoom-in-95 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
                  <Split className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Cash &amp; UPI Split Payment</h3>
                  <p className="text-[11px] text-slate-500">Pay partly by Cash and partly by UPI</p>
                </div>
              </div>
              <button
                onClick={() => setShowSplitModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-indigo-50/80 p-3.5 rounded-2xl border border-indigo-200 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider block">Total Bill Amount</span>
                <span className="text-2xl font-black text-indigo-950">{formatINR(computedTotal)}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const half = Math.floor(computedTotal / 2);
                  setSplitCashAmount(half);
                  setSplitUpiAmount(computedTotal - half);
                  setSplitCashReceived(half);
                }}
                className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
              >
                50 / 50 Split
              </button>
            </div>

            {/* Cash & UPI Input Boxes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Cash Portion */}
              <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-2">
                <label className="block text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                  <Banknote className="w-3.5 h-3.5 text-emerald-600" />
                  Cash Portion (₹)
                </label>
                <input
                  type="number"
                  value={splitCashAmount || ''}
                  onChange={(e) => {
                    const c = Math.max(0, Number(e.target.value) || 0);
                    setSplitCashAmount(c);
                    setSplitUpiAmount(Math.max(0, computedTotal - c));
                    setSplitCashReceived(c);
                  }}
                  className="w-full px-3 py-2 bg-white border border-emerald-300 rounded-xl text-sm font-bold text-slate-900"
                />
                <div>
                  <span className="text-[10px] font-semibold text-slate-600 block">Cash Received:</span>
                  <input
                    type="number"
                    value={splitCashReceived || ''}
                    onChange={(e) => setSplitCashReceived(Number(e.target.value) || 0)}
                    placeholder="Received"
                    className="w-full px-2 py-1 bg-white border border-emerald-200 rounded-lg text-xs font-semibold text-slate-800 mt-0.5"
                  />
                  {splitCashReceived > splitCashAmount && (
                    <span className="text-[10px] font-bold text-emerald-700 block mt-1">
                      Change: {formatINR(splitCashReceived - splitCashAmount)}
                    </span>
                  )}
                </div>
              </div>

              {/* UPI Portion */}
              <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-2xl space-y-2">
                <label className="block text-xs font-bold text-blue-900 flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-blue-600" />
                  UPI Portion (₹)
                </label>
                <input
                  type="number"
                  value={splitUpiAmount || ''}
                  onChange={(e) => {
                    const u = Math.max(0, Number(e.target.value) || 0);
                    setSplitUpiAmount(u);
                    setSplitCashAmount(Math.max(0, computedTotal - u));
                  }}
                  className="w-full px-3 py-2 bg-white border border-blue-300 rounded-xl text-sm font-bold text-slate-900"
                />
                <div className="text-[10px] text-slate-500 font-medium pt-1">
                  Customer scans QR for <strong className="text-blue-700 font-bold">{formatINR(splitUpiAmount)}</strong>
                </div>
              </div>
            </div>

            {/* Validation Check */}
            <div className={`p-2.5 rounded-xl text-xs font-bold flex items-center justify-between ${
              splitCashAmount + splitUpiAmount === computedTotal
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-rose-50 text-rose-800 border border-rose-200'
            }`}>
              <span>Split Sum: {formatINR(splitCashAmount + splitUpiAmount)}</span>
              {splitCashAmount + splitUpiAmount === computedTotal ? (
                <span className="flex items-center gap-1 text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" /> Perfect Match
                </span>
              ) : (
                <span>Difference: {formatINR(Math.abs(computedTotal - (splitCashAmount + splitUpiAmount)))}</span>
              )}
            </div>

            <div className="pt-2 flex gap-2">
              <button
                type="button"
                onClick={() => setShowSplitModal(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  splitCashAmount + splitUpiAmount !== computedTotal ||
                  splitCashReceived < splitCashAmount
                }
                onClick={() =>
                  handlePay('Cash & UPI', {
                    splitCashAmount,
                    splitUpiAmount,
                    cashReceived: splitCashReceived,
                    cashChange: Math.max(0, splitCashReceived - splitCashAmount),
                    upiTxnId: `SPLIT-${Date.now().toString().slice(-6)}`,
                  })
                }
                className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold text-xs cursor-pointer shadow-sm"
              >
                Complete Split Payment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= POST-PAYMENT SUCCESS DIALOG (ASKS PRINT BILL OR WHATSAPP) ================= */}
      {showPostPaymentModal && settledBillData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-slate-200 animate-in zoom-in-95 text-center space-y-5">
            <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                Payment Completed
              </span>
              <h3 className="text-xl font-black text-slate-900 mt-2">
                {formatINR(settledBillData.amount)} Settled!
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Bill <strong className="text-slate-800">#{settledBillData.billId.slice(-6).toUpperCase()}</strong> • {settledBillData.tableName} • Paid via <strong className="uppercase text-slate-800">{settledBillData.paymentMode}</strong>
              </p>
            </div>

            {/* Split Breakdown Details if Cash & UPI */}
            {settledBillData.paymentMode === 'Cash & UPI' && settledBillData.splitCash && settledBillData.splitUpi && (
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 text-xs flex items-center justify-around font-semibold text-slate-700">
                <span>💵 Cash: {formatINR(settledBillData.splitCash)}</span>
                <span>📱 UPI: {formatINR(settledBillData.splitUpi)}</span>
              </div>
            )}

            {/* Primary Action Buttons: Print Bill or Send to WhatsApp */}
            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  handlePrintBill();
                }}
                className="w-full py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-black text-sm flex items-center justify-center gap-2 shadow-md transition-all active:scale-98 cursor-pointer"
              >
                <Printer className="w-5 h-5 text-emerald-400" />
                <span>Print Thermal Receipt</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowPostPaymentModal(false);
                  setShowWhatsAppModal(true);
                }}
                className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm flex items-center justify-center gap-2 shadow-md transition-all active:scale-98 cursor-pointer"
              >
                <MessageCircle className="w-5 h-5" />
                <span>Send Bill to WhatsApp</span>
              </button>
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={() => {
                  setShowPostPaymentModal(false);
                  setSettledBillData(null);
                }}
                className="text-xs text-slate-500 hover:text-slate-800 font-bold py-1 cursor-pointer"
              >
                Done &amp; Continue Billing
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= WHATSAPP SHARING MODAL ================= */}
      {showWhatsAppModal && settledBillData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95">
            {/* Header */}
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-emerald-50/80">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    Send Bill via WhatsApp
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Direct redirection to wa.me with formatted receipt
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowWhatsAppModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 p-4 sm:p-5 overflow-y-auto space-y-4">
              {/* Phone Input */}
              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
                <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-emerald-600" />
                  Customer WhatsApp Number
                </label>
                <div className="flex items-center gap-2">
                  <span className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-600">
                    +91
                  </span>
                  <input
                    type="tel"
                    value={whatsAppPhone}
                    onChange={(e) => setWhatsAppPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="Enter 10-digit mobile number"
                    className="flex-1 px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-900"
                  />
                </div>
              </div>

              {/* Formatted Receipt Visual Preview */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-bold text-slate-700">Receipt Message Preview</span>
                  <button
                    type="button"
                    onClick={() => {
                      const text = generateBillWhatsAppText(settledBillData);
                      navigator.clipboard.writeText(text);
                      addToast({
                        title: 'Receipt Copied!',
                        message: 'Formatted bill text copied to clipboard.',
                        type: 'success',
                      });
                    }}
                    className="text-xs font-bold text-emerald-700 hover:bg-emerald-50 px-2 py-1 rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Text</span>
                  </button>
                </div>

                <div className="p-4 bg-slate-900 text-emerald-300 rounded-2xl font-mono text-[11px] leading-relaxed max-h-56 overflow-y-auto whitespace-pre-wrap select-all border border-slate-800">
                  {generateBillWhatsAppText(settledBillData)}
                </div>
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  handlePrintBill();
                }}
                className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 hover:bg-slate-100 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print Also</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowWhatsAppModal(false)}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const digits = whatsAppPhone.replace(/\D/g, '');
                    const cleanPhone = digits.length >= 10 ? digits.slice(-10) : '';
                    if (cleanPhone.length !== 10) {
                      addToast({
                        title: 'Invalid Mobile Number',
                        message: 'Please enter a valid 10-digit customer mobile number.',
                        type: 'warning',
                      });
                      return;
                    }
                    const billMsg = generateBillWhatsAppText(settledBillData);
                    const waUrl = `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(billMsg)}`;
                    markBillWhatsAppSent(settledBillData.billId);
                    window.open(waUrl, '_blank');
                    addToast({
                      title: 'Redirecting to WhatsApp',
                      message: `Opening WhatsApp chat with +91 ${cleanPhone}`,
                      type: 'success',
                    });
                    setShowWhatsAppModal(false);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Send via WhatsApp</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= DISCOUNT MODAL WITH CUSTOMER NAME & AUTHORIZED BY ================= */}
      {showDiscountModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-in zoom-in-95 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                  <Percent className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Authorize Customer Discount</h3>
                  <p className="text-[11px] text-slate-500">Requires Admin / Owner approval</p>
                </div>
              </div>
              <button
                onClick={() => setShowDiscountModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Customer Name */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Customer Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={discountCustName}
                onChange={(e) => setDiscountCustName(e.target.value)}
                placeholder="Enter customer name"
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900"
              />
            </div>

            {/* Authorized Person Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                Who Authorized this Discount? <span className="text-rose-500">*</span>
              </label>
              <select
                value={discountAuthorizedBy}
                onChange={(e) => setDiscountAuthorizedBy(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800"
              >
                {authorizerOptions.map((authName) => (
                  <option key={authName} value={authName}>
                    {authName}
                  </option>
                ))}
              </select>
            </div>

            {/* Discount Type Toggle */}
            <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => setDiscountType('percentage')}
                className={`py-1.5 rounded-lg cursor-pointer transition-colors ${
                  discountType === 'percentage' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                }`}
              >
                Percentage (%)
              </button>
              <button
                type="button"
                onClick={() => setDiscountType('flat')}
                className={`py-1.5 rounded-lg cursor-pointer transition-colors ${
                  discountType === 'flat' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                }`}
              >
                Flat Amount (₹)
              </button>
            </div>

            {/* Discount Value */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {discountType === 'percentage' ? 'Discount Percentage (%)' : 'Discount Amount (₹)'}
              </label>
              <input
                type="number"
                value={discountVal || ''}
                onChange={(e) => setDiscountVal(Number(e.target.value) || 0)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900"
              />
            </div>

            {/* Quick Presets */}
            <div className="grid grid-cols-4 gap-1.5">
              {(discountType === 'percentage' ? [5, 10, 15, 20] : [50, 100, 200, 500]).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setDiscountVal(v)}
                  className="py-1.5 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
                >
                  {discountType === 'percentage' ? `${v}%` : `₹${v}`}
                </button>
              ))}
            </div>

            {/* Optional Reason */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Reason / Approval Notes
              </label>
              <input
                type="text"
                value={discountReason}
                onChange={(e) => setDiscountReason(e.target.value)}
                placeholder="e.g. VIP Guest, Regular Loyalty, Owner Guest"
                className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800"
              />
            </div>

            {/* Live Calculation Preview */}
            <div className="p-3 bg-emerald-50/80 rounded-xl border border-emerald-200 text-xs space-y-1">
              <div className="flex justify-between text-slate-600">
                <span>Items Subtotal:</span>
                <span>{formatINR(computedSubtotal)}</span>
              </div>
              <div className="flex justify-between text-emerald-700 font-bold">
                <span>Calculated Discount:</span>
                <span>
                  - {formatINR(discountType === 'percentage' ? (computedSubtotal * discountVal) / 100 : discountVal)}
                </span>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  if (currentBill) {
                    applyDiscount(currentBill.id, 'flat', 0);
                  }
                  setShowDiscountModal(false);
                }}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-rose-600 font-bold text-xs cursor-pointer"
              >
                Remove
              </button>
              <button
                type="button"
                onClick={() => {
                  if (currentBill) {
                    applyDiscount(
                      currentBill.id,
                      discountType,
                      discountVal,
                      discountCustName,
                      discountAuthorizedBy,
                      discountReason
                    );
                  }
                  setShowDiscountModal(false);
                  addToast({
                    title: 'Discount Applied',
                    message: `${discountType === 'percentage' ? `${discountVal}%` : formatINR(discountVal)} authorized by ${discountAuthorizedBy}`,
                    type: 'success',
                  });
                }}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer shadow-sm"
              >
                Apply Discount
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= CASHIER-ONLY ORDER CANCELLATION & VOID MODAL ================= */}
      {showCancelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-in zoom-in-95 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center font-bold">
                  <Ban className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Order / Item Cancellation</h3>
                  <p className="text-[11px] text-slate-500">Cashier desk authorized void</p>
                </div>
              </div>
              <button
                onClick={() => setShowCancelModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Cancel Type Selector */}
            <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => setCancelType('full_order')}
                className={`py-1.5 rounded-lg cursor-pointer transition-colors ${
                  cancelType === 'full_order' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                }`}
              >
                Cancel Full Order
              </button>
              <button
                type="button"
                onClick={() => setCancelType('specific_item')}
                className={`py-1.5 rounded-lg cursor-pointer transition-colors ${
                  cancelType === 'specific_item' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                }`}
              >
                Void Specific Item
              </button>
            </div>

            {/* Order Round Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Select Order Round
              </label>
              <select
                value={selectedCancelOrderId}
                onChange={(e) => setSelectedCancelOrderId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800"
              >
                {tableOrders.map((ord) => (
                  <option key={ord.id} value={ord.id}>
                    Order #{ord.orderNumber} ({ord.items.length} items • ₹{ord.items.reduce((s, i) => s + i.price * i.quantity, 0)})
                  </option>
                ))}
              </select>
            </div>

            {/* If Void Specific Item: Item & Qty Selector */}
            {cancelType === 'specific_item' && (() => {
              const targetOrder = tableOrders.find((o) => o.id === selectedCancelOrderId) || tableOrders[0];
              const itemsList = targetOrder?.items || [];
              const currentItem = itemsList[selectedCancelItemIndex] || itemsList[0];

              return (
                <div className="space-y-3 p-3 bg-slate-50 rounded-2xl border border-slate-200/80">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Select Item to Void
                    </label>
                    <select
                      value={selectedCancelItemIndex}
                      onChange={(e) => {
                        const idx = Number(e.target.value);
                        setSelectedCancelItemIndex(idx);
                        setCancelQuantity(itemsList[idx]?.quantity || 1);
                      }}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800"
                    >
                      {itemsList.map((it, idx) => (
                        <option key={idx} value={idx}>
                          {it.quantity}x {it.name} (₹{it.price * it.quantity})
                        </option>
                      ))}
                    </select>
                  </div>

                  {currentItem && (
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Quantity to Void (Max: {currentItem.quantity})
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={currentItem.quantity}
                        value={cancelQuantity}
                        onChange={(e) => setCancelQuantity(Math.min(currentItem.quantity, Math.max(1, Number(e.target.value) || 1)))}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-900"
                      />
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Cancellation Reason Text Input with Quick Preset Chips */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Reason for Cancellation <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Type cancellation reason here..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {[
                  'Customer Changed Mind',
                  'Wrong Item Ordered',
                  'Delayed Preparation',
                  'Customer Left',
                  'Quality Issue',
                  'Item Out of Stock',
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setCancelReason(preset)}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold border transition-colors cursor-pointer ${
                      cancelReason === preset
                        ? 'bg-rose-100 text-rose-800 border-rose-300'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-600 border-slate-200'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2 flex gap-2">
              <button
                type="button"
                onClick={() => setShowCancelModal(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleExecuteCancellation}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs cursor-pointer shadow-sm"
              >
                {cancelType === 'full_order' ? 'Cancel Order' : 'Void Item'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= DIRECT COUNTER / WALK-IN BILL MODAL ================= */}
      {showDirectBillModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95">
            {/* Modal Header */}
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <Plus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    Direct Walk-in / Counter Order
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Quick ordering &amp; instant settlement for walk-in or takeaway guests
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowDirectBillModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 p-4 overflow-y-auto space-y-4">
              {/* Customer details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-emerald-50/50 p-3 rounded-2xl border border-emerald-200/70">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Customer Name
                  </label>
                  <input
                    type="text"
                    value={directCustName}
                    onChange={(e) => setDirectCustName(e.target.value)}
                    placeholder="e.g. Rahul Sharma"
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Customer Phone (Optional)
                  </label>
                  <input
                    type="tel"
                    value={directCustPhone}
                    onChange={(e) => setDirectCustPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="10-digit number"
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
                  />
                </div>
              </div>

              {/* Menu Selection */}
              <div>
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 mb-2.5">
                  <span className="text-xs font-bold text-slate-900">Select Menu Dishes</span>
                  <div className="flex items-center gap-1.5 w-full sm:w-auto">
                    <div className="relative flex-1 sm:w-44">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={directSearch}
                        onChange={(e) => setDirectSearch(e.target.value)}
                        placeholder="Search menu..."
                        className="w-full pl-8 pr-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                      />
                    </div>
                  </div>
                </div>

                {/* Categories */}
                <div className="flex items-center gap-1 overflow-x-auto pb-2">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setDirectCategory(cat)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold shrink-0 transition-colors cursor-pointer ${
                        directCategory === cat
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {/* Dishes Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto p-1 border border-slate-100 rounded-2xl">
                  {filteredDirectMenu.map((item) => {
                    const inCart = directItems.find((i) => i.menuItemId === item.id);
                    return (
                      <div
                        key={item.id}
                        onClick={() => handleAddDirectItem(item)}
                        className={`p-2 rounded-xl border text-left cursor-pointer transition-all flex items-center justify-between ${
                          inCart
                            ? 'bg-emerald-50 border-emerald-400 ring-1 ring-emerald-300'
                            : 'bg-white border-slate-200/80 hover:border-slate-300'
                        }`}
                      >
                        <div className="truncate pr-1">
                          <p className="text-xs font-bold text-slate-900 truncate">{item.name}</p>
                          <p className="text-[11px] font-semibold text-emerald-700">{formatINR(item.price)}</p>
                        </div>
                        {inCart ? (
                          <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                            {inCart.quantity}
                          </span>
                        ) : (
                          <Plus className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Selected Dishes summary & Discount in Direct Bill */}
              {directItems.length > 0 && (
                <div className="space-y-3">
                  <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800">
                        Selected Items ({directItems.length})
                      </span>
                      <span className="text-xs font-bold text-emerald-700 font-mono">
                        Subtotal: {formatINR(directSubtotal)}
                      </span>
                    </div>
                    <div className="space-y-1.5 max-h-28 overflow-y-auto">
                      {directItems.map((item) => (
                        <div
                          key={item.menuItemId}
                          className="flex items-center justify-between text-xs text-slate-700 py-1 border-b border-slate-200/50"
                        >
                          <span className="font-semibold truncate">{item.name}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-slate-500 font-mono">
                              {item.quantity} × {formatINR(item.price)}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleUpdateDirectQty(item.menuItemId, -1)}
                                className="w-5 h-5 rounded bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold flex items-center justify-center text-xs cursor-pointer"
                              >
                                -
                              </button>
                              <span className="text-xs font-bold w-4 text-center">{item.quantity}</span>
                              <button
                                type="button"
                                onClick={() => handleUpdateDirectQty(item.menuItemId, 1)}
                                className="w-5 h-5 rounded bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold flex items-center justify-center text-xs cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Direct Bill Customer Discount Accordion */}
                  <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-2xl space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                        <Percent className="w-3.5 h-3.5 text-amber-600" />
                        <span>Counter Bill Discount</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDirectDiscountOpen(!directDiscountOpen)}
                        className="text-[11px] font-bold text-amber-800 bg-amber-100 hover:bg-amber-200 px-2 py-0.5 rounded-lg cursor-pointer"
                      >
                        {directDiscountOpen ? 'Hide' : directDiscountVal > 0 ? 'Edit Discount' : '+ Add Discount'}
                      </button>
                    </div>

                    {directDiscountOpen && (
                      <div className="space-y-2 pt-1 border-t border-amber-200/60">
                        <div className="grid grid-cols-2 gap-1 bg-white p-1 rounded-xl text-xs font-bold border border-amber-200">
                          <button
                            type="button"
                            onClick={() => setDirectDiscountType('percentage')}
                            className={`py-1 rounded-lg cursor-pointer ${
                              directDiscountType === 'percentage' ? 'bg-amber-600 text-white' : 'text-slate-600'
                            }`}
                          >
                            Percentage (%)
                          </button>
                          <button
                            type="button"
                            onClick={() => setDirectDiscountType('flat')}
                            className={`py-1 rounded-lg cursor-pointer ${
                              directDiscountType === 'flat' ? 'bg-amber-600 text-white' : 'text-slate-600'
                            }`}
                          >
                            Flat Amount (₹)
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                              {directDiscountType === 'percentage' ? 'Discount Percentage (%)' : 'Discount Amount (₹)'}
                            </label>
                            <input
                              type="number"
                              value={directDiscountVal || ''}
                              onChange={(e) => setDirectDiscountVal(Number(e.target.value) || 0)}
                              placeholder="0"
                              className="w-full px-2.5 py-1.5 bg-white border border-amber-300 rounded-xl text-xs font-bold text-slate-900"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                              Authorized By
                            </label>
                            <select
                              value={directDiscountAuthorizedBy || authorizerOptions[0]}
                              onChange={(e) => setDirectDiscountAuthorizedBy(e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-white border border-amber-300 rounded-xl text-xs font-bold text-slate-800"
                            >
                              {authorizerOptions.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                            Reason for Discount
                          </label>
                          <input
                            type="text"
                            value={directDiscountReason}
                            onChange={(e) => setDirectDiscountReason(e.target.value)}
                            placeholder="e.g. VIP Walk-in, Special Promo"
                            className="w-full px-2.5 py-1.5 bg-white border border-amber-200 rounded-xl text-xs font-medium text-slate-800"
                          />
                        </div>
                      </div>
                    )}

                    {directDiscountAmount > 0 && (
                      <div className="flex justify-between text-xs font-bold text-emerald-800 pt-1">
                        <span>Discount Applied:</span>
                        <span>- {formatINR(directDiscountAmount)}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer Settle Buttons (Cash, UPI, Cash & UPI Split) */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-left w-full sm:w-auto">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Total (GST {effectiveGstPercent}%)</span>
                  {directDiscountAmount > 0 && (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-1.5 rounded">
                      Saved {formatINR(directDiscountAmount)}
                    </span>
                  )}
                </div>
                <span className="text-xl font-black text-emerald-900">{formatINR(directTotal)}</span>
              </div>

              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  disabled={directItems.length === 0}
                  onClick={() => handleCreateAndSettleDirect('Cash')}
                  className="flex-1 sm:flex-initial px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Banknote className="w-4 h-4" />
                  Cash Settle
                </button>
                <button
                  type="button"
                  disabled={directItems.length === 0}
                  onClick={() => {
                    setDirectUpiReceived(directTotal);
                    setDirectUpiTxnRef('');
                    setShowDirectUpiModal(true);
                  }}
                  className="flex-1 sm:flex-initial px-3.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Smartphone className="w-4 h-4" />
                  UPI Settle
                </button>
                <button
                  type="button"
                  disabled={directItems.length === 0}
                  onClick={() => {
                    const half = Math.floor(directTotal / 2);
                    setDirectSplitCashAmount(half);
                    setDirectSplitUpiAmount(directTotal - half);
                    setDirectSplitCashReceived(half);
                    setShowDirectSplitModal(true);
                  }}
                  className="flex-1 sm:flex-initial px-3.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Split className="w-4 h-4" />
                  Cash &amp; UPI
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= DIRECT BILL CASH & UPI SPLIT MODAL ================= */}
      {showDirectSplitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-in zoom-in-95 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
                  <Split className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Direct Bill Cash &amp; UPI Split</h3>
                  <p className="text-[11px] text-slate-500">Split payment for walk-in / takeaway customer</p>
                </div>
              </div>
              <button
                onClick={() => setShowDirectSplitModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-indigo-50/80 p-3.5 rounded-2xl border border-indigo-200 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider block">Total Bill Amount</span>
                <span className="text-2xl font-black text-indigo-950">{formatINR(directTotal)}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const half = Math.floor(directTotal / 2);
                  setDirectSplitCashAmount(half);
                  setDirectSplitUpiAmount(directTotal - half);
                  setDirectSplitCashReceived(half);
                }}
                className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
              >
                50 / 50 Split
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-2">
                <label className="block text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                  <Banknote className="w-3.5 h-3.5 text-emerald-600" />
                  Cash Portion (₹)
                </label>
                <input
                  type="number"
                  value={directSplitCashAmount || ''}
                  onChange={(e) => {
                    const c = Math.max(0, Number(e.target.value) || 0);
                    setDirectSplitCashAmount(c);
                    setDirectSplitUpiAmount(Math.max(0, directTotal - c));
                    setDirectSplitCashReceived(c);
                  }}
                  className="w-full px-3 py-2 bg-white border border-emerald-300 rounded-xl text-sm font-bold text-slate-900"
                />
                <div>
                  <span className="text-[10px] font-semibold text-slate-600 block">Cash Received:</span>
                  <input
                    type="number"
                    value={directSplitCashReceived || ''}
                    onChange={(e) => setDirectSplitCashReceived(Number(e.target.value) || 0)}
                    placeholder="Received"
                    className="w-full px-2 py-1 bg-white border border-emerald-200 rounded-lg text-xs font-semibold text-slate-800 mt-0.5"
                  />
                  {directSplitCashReceived > directSplitCashAmount && (
                    <span className="text-[10px] font-bold text-emerald-700 block mt-1">
                      Change: {formatINR(directSplitCashReceived - directSplitCashAmount)}
                    </span>
                  )}
                </div>
              </div>

              <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-2xl space-y-2">
                <label className="block text-xs font-bold text-blue-900 flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-blue-600" />
                  UPI Portion (₹)
                </label>
                <input
                  type="number"
                  value={directSplitUpiAmount || ''}
                  onChange={(e) => {
                    const u = Math.max(0, Number(e.target.value) || 0);
                    setDirectSplitUpiAmount(u);
                    setDirectSplitCashAmount(Math.max(0, directTotal - u));
                  }}
                  className="w-full px-3 py-2 bg-white border border-blue-300 rounded-xl text-sm font-bold text-slate-900"
                />
                <div className="text-[10px] text-slate-500 font-medium pt-1">
                  UPI settlement for <strong className="text-blue-700 font-bold">{formatINR(directSplitUpiAmount)}</strong>
                </div>
              </div>
            </div>

            <div className={`p-2.5 rounded-xl text-xs font-bold flex items-center justify-between ${
              directSplitCashAmount + directSplitUpiAmount === directTotal
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-rose-50 text-rose-800 border border-rose-200'
            }`}>
              <span>Split Sum: {formatINR(directSplitCashAmount + directSplitUpiAmount)}</span>
              {directSplitCashAmount + directSplitUpiAmount === directTotal ? (
                <span className="flex items-center gap-1 text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" /> Validated
                </span>
              ) : (
                <span>Difference: {formatINR(Math.abs(directTotal - (directSplitCashAmount + directSplitUpiAmount)))}</span>
              )}
            </div>

            <div className="pt-2 flex gap-2">
              <button
                type="button"
                onClick={() => setShowDirectSplitModal(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  directSplitCashAmount + directSplitUpiAmount !== directTotal ||
                  directSplitCashReceived < directSplitCashAmount
                }
                onClick={() =>
                  handleCreateAndSettleDirect('Cash & UPI', {
                    splitCashAmount: directSplitCashAmount,
                    splitUpiAmount: directSplitUpiAmount,
                    cashReceived: directSplitCashReceived,
                    cashChange: Math.max(0, directSplitCashReceived - directSplitCashAmount),
                    upiTxnId: `SPLIT-${Date.now().toString().slice(-6)}`,
                  })
                }
                className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold text-xs cursor-pointer shadow-sm"
              >
                Complete Split Payment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= DIRECT BILL UPI SETTLEMENT MODAL (NO QR) ================= */}
      {showDirectUpiModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 animate-in zoom-in-95 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Direct Bill UPI Settle</h3>
                  <p className="text-[11px] text-slate-500">Walk-in / Takeaway counter settlement</p>
                </div>
              </div>
              <button
                onClick={() => setShowDirectUpiModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-blue-50 p-4 rounded-2xl border border-blue-200 text-center">
              <p className="text-xs font-bold text-blue-800">Total Bill Amount</p>
              <p className="text-2xl font-black text-blue-950 mt-0.5">{formatINR(directTotal)}</p>
              {settings.upiId && (
                <p className="text-[11px] text-blue-700 mt-1 font-mono font-medium">
                  UPI VPA: {settings.upiId} ({settings.upiName || settings.restaurantName})
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                UPI Amount Received (₹)
              </label>
              <input
                type="number"
                value={directUpiReceived || ''}
                onChange={(e) => setDirectUpiReceived(Number(e.target.value) || 0)}
                placeholder="Enter amount"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-base font-bold text-slate-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setDirectUpiReceived(directTotal)}
                className="py-1.5 px-2 rounded-lg bg-blue-100 hover:bg-blue-200 text-blue-800 text-xs font-bold transition-colors cursor-pointer text-center"
              >
                Exact: {formatINR(directTotal)}
              </button>
              <button
                type="button"
                onClick={() => setDirectUpiTxnRef(`UPI-${Date.now().toString().slice(-6)}`)}
                className="py-1.5 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer text-center truncate"
              >
                Auto Ref ID
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                UPI Reference / UTR Number (Optional)
              </label>
              <input
                type="text"
                value={directUpiTxnRef}
                onChange={(e) => setDirectUpiTxnRef(e.target.value)}
                placeholder="e.g. 12-digit UTR or App Txn ID"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-medium text-slate-800"
              />
            </div>

            <div className="pt-2 flex gap-2">
              <button
                type="button"
                onClick={() => setShowDirectUpiModal(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={directUpiReceived < directTotal}
                onClick={() => {
                  setShowDirectUpiModal(false);
                  handleCreateAndSettleDirect('UPI', {
                    upiTxnId: directUpiTxnRef.trim() || `UPI-${Date.now().toString().slice(-6)}`,
                  });
                }}
                className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold text-xs cursor-pointer shadow-sm"
              >
                Complete Payment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
