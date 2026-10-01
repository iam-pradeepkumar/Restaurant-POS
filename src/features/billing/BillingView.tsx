import React, { useState, useEffect, useRef } from 'react';
import { useRestaurant } from '../../context/RestaurantContext';
import { Table, PaymentMode } from '../../types';
import { formatINR, formatDate, formatTime } from '../../lib/formatters';
import {
  Sprout,
  Users,
  ChevronDown,
  Banknote,
  QrCode,
  Percent,
  CheckCircle,
  X,
  CreditCard,
  User,
  LogOut,
  RefreshCw,
  Plus,
  MessageCircle,
  Phone,
  Send,
  Copy,
  ExternalLink,
  Edit2,
  Check,
  Lock,
  Download,
  Share2,
  FileText,
  Sparkles,
  Image as ImageIcon,
} from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { QtyStepper } from '../../components/common/QtyStepper';
import { generateBillImage, BillImageParams } from '../../lib/billImageGenerator';

export const BillingView: React.FC = () => {
  const {
    currentUser,
    logout,
    tables,
    orders,
    bills,
    selectedTableId,
    setSelectedTableId,
    payBill,
    applyDiscount,
    freeTable,
    updateTableCustomer,
    markBillWhatsAppSent,
    addToast,
    settings,
  } = useRestaurant();

  // Live Clock
  const [currentTime, setCurrentTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const [activeTabTableId, setActiveTabTableId] = useState<string>(
    selectedTableId || 'table-1'
  );

  // Modals
  const [showCashModal, setShowCashModal] = useState(false);
  const [showUpiModal, setShowUpiModal] = useState(false);
  const [showDiscountModal, setShowDiscountModal] = useState(false);
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  // WhatsApp Modal View Toggle: 'photo' | 'message'
  const [whatsappTab, setWhatsappTab] = useState<'photo' | 'message'>('photo');
  const [generatedPhotoUrl, setGeneratedPhotoUrl] = useState<string>('');
  const [generatedPhotoBlob, setGeneratedPhotoBlob] = useState<Blob | null>(null);
  const [isGeneratingPhoto, setIsGeneratingPhoto] = useState<boolean>(false);
  const [copiedPhoto, setCopiedPhoto] = useState<boolean>(false);

  // Cash modal state
  const [cashReceived, setCashReceived] = useState<number>(0);

  // Discount modal state
  const [discountType, setDiscountType] = useState<'flat' | 'percentage'>('percentage');
  const [discountVal, setDiscountVal] = useState<number>(10);
  const [splitCount, setSplitCount] = useState<number>(1);

  // Customer phone edit state for cashier
  const [editingCustomer, setEditingCustomer] = useState(false);
  const [customPhone, setCustomPhone] = useState('');
  const [customName, setCustomName] = useState('');
  const [copiedText, setCopiedText] = useState(false);

  // Snapshot of last paid bill for instant WhatsApp dispatch
  const [lastPaidBillInfo, setLastPaidBillInfo] = useState<{
    billNo: string;
    tableName: string;
    customerName: string;
    customerPhone: string;
    items: { name: string; price: number; quantity: number }[];
    subtotal: number;
    discountAmount: number;
    taxAmount: number;
    total: number;
    paymentMode: string;
    paidAt: string;
  } | null>(null);

  // Active table and bill
  const currentTable = tables.find((t) => t.id === activeTabTableId) || tables[0];
  const currentBill = bills.find((b) => b.tableId === currentTable?.id && b.status === 'Open');
  const recentTableOrder = orders.find((o) => o.tableId === currentTable?.id && o.customerPhone);

  // Robust customer phone resolution
  const detectedCustomerPhone =
    currentBill?.customerPhone ||
    currentTable?.customerPhone ||
    recentTableOrder?.customerPhone ||
    '';
  const detectedCustomerName =
    currentBill?.customerName ||
    currentTable?.customerName ||
    recentTableOrder?.customerName ||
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
  }, [activeTabTableId, detectedCustomerPhone, detectedCustomerName]);

  // Retrieve ONLY orders belonging to the CURRENT OPEN BILL for this table.
  const tableOrders =
    currentBill && currentBill.status === 'Open'
      ? orders.filter((o) => currentBill.orderIds.includes(o.id))
      : [];

  // Collect and aggregate items across current active open orders for this table
  const aggregatedItemsMap = new Map<
    string,
    { key: string; name: string; variant?: string; price: number; quantity: number; image?: string; orderId: string }
  >();

  tableOrders.forEach((ord) => {
    ord.items.forEach((it) => {
      const key = `${it.menuItemId}-${it.price}`;
      const existing = aggregatedItemsMap.get(key);
      if (existing) {
        existing.quantity += it.quantity;
      } else {
        aggregatedItemsMap.set(key, {
          key,
          name: it.name,
          variant: it.variant || 'Regular',
          price: it.price,
          quantity: it.quantity,
          image: it.image,
          orderId: ord.id,
        });
      }
    });
  });

  const billItems = Array.from(aggregatedItemsMap.values());

  // Dynamic computation
  const computedSubtotal = billItems.reduce((acc, it) => acc + it.price * it.quantity, 0);

  const discountAmount = currentBill
    ? currentBill.discountType === 'percentage'
      ? (computedSubtotal * currentBill.discountValue) / 100
      : currentBill.discountValue
    : 0;

  const taxableAmount = Math.max(0, computedSubtotal - discountAmount);
  const computedTax = currentBill?.taxPercent
    ? Math.round((taxableAmount * currentBill.taxPercent) / 100)
    : 0;

  const computedTotal = taxableAmount + computedTax;

  // Set default cash received when modal opens
  useEffect(() => {
    if (showCashModal) {
      setCashReceived(computedTotal);
    }
  }, [showCashModal, computedTotal]);

  // Generate Photo Bill PNG whenever lastPaidBillInfo changes
  useEffect(() => {
    if (lastPaidBillInfo) {
      setIsGeneratingPhoto(true);
      const params: BillImageParams = {
        restaurantName: settings.restaurantName,
        tagline: settings.tagline,
        address: settings.address,
        phone: settings.phone,
        gstin: settings.gstin,
        receiptFooter: settings.receiptFooter,
        billNo: lastPaidBillInfo.billNo,
        tableName: lastPaidBillInfo.tableName,
        customerName: lastPaidBillInfo.customerName,
        customerPhone: lastPaidBillInfo.customerPhone,
        dateStr: formatDate(new Date(lastPaidBillInfo.paidAt)),
        timeStr: formatTime(new Date(lastPaidBillInfo.paidAt)),
        items: lastPaidBillInfo.items,
        subtotal: lastPaidBillInfo.subtotal,
        discountAmount: lastPaidBillInfo.discountAmount,
        taxAmount: lastPaidBillInfo.taxAmount,
        total: lastPaidBillInfo.total,
        paymentMode: lastPaidBillInfo.paymentMode,
      };

      generateBillImage(params)
        .then(({ dataUrl, blob }) => {
          setGeneratedPhotoUrl(dataUrl);
          setGeneratedPhotoBlob(blob);
          setIsGeneratingPhoto(false);
        })
        .catch(() => {
          setIsGeneratingPhoto(false);
        });
    }
  }, [lastPaidBillInfo, settings]);

  const handleCashPayment = () => {
    if (!currentBill) return;
    const change = Math.max(0, cashReceived - computedTotal);
    const phoneToUse = (customPhone || detectedCustomerPhone || '').replace(/\D/g, '').slice(-10);
    const nameToUse = customName || detectedCustomerName || 'Valued Guest';

    const paidSnapshot = {
      billNo: currentBill.id.slice(-6).toUpperCase(),
      tableName: currentTable.name,
      customerName: nameToUse,
      customerPhone: phoneToUse,
      items: billItems.map((i) => ({ name: i.name, price: i.price, quantity: i.quantity })),
      subtotal: computedSubtotal,
      discountAmount,
      taxAmount: computedTax,
      total: computedTotal,
      paymentMode: 'Cash',
      paidAt: new Date().toISOString(),
    };

    setLastPaidBillInfo(paidSnapshot);
    setCustomPhone(phoneToUse);
    setCustomName(nameToUse);

    payBill(currentBill.id, 'Cash', {
      cashReceived,
      cashChange: change,
    });
    setShowCashModal(false);
    // Open WhatsApp bill dispatch automatically AFTER payment is completed
    setShowWhatsAppModal(true);
  };

  const handleUpiPayment = () => {
    if (!currentBill) return;
    const dummyTxnId = `UPI-${Date.now().toString().slice(-8)}`;
    const phoneToUse = (customPhone || detectedCustomerPhone || '').replace(/\D/g, '').slice(-10);
    const nameToUse = customName || detectedCustomerName || 'Valued Guest';

    const paidSnapshot = {
      billNo: currentBill.id.slice(-6).toUpperCase(),
      tableName: currentTable.name,
      customerName: nameToUse,
      customerPhone: phoneToUse,
      items: billItems.map((i) => ({ name: i.name, price: i.price, quantity: i.quantity })),
      subtotal: computedSubtotal,
      discountAmount,
      taxAmount: computedTax,
      total: computedTotal,
      paymentMode: 'UPI',
      paidAt: new Date().toISOString(),
    };

    setLastPaidBillInfo(paidSnapshot);
    setCustomPhone(phoneToUse);
    setCustomName(nameToUse);

    payBill(currentBill.id, 'UPI', {
      upiTxnId: dummyTxnId,
    });
    setShowUpiModal(false);
    // Open WhatsApp bill dispatch automatically AFTER payment is completed
    setShowWhatsAppModal(true);
  };

  const handleApplyDiscount = () => {
    if (currentBill) {
      applyDiscount(currentBill.id, discountType, Number(discountVal));
      addToast({
        title: 'Discount Applied',
        message: `${discountType === 'percentage' ? `${discountVal}%` : `₹ ${discountVal}`} applied to ${currentTable.name}`,
        type: 'success',
      });
      setShowDiscountModal(false);
    }
  };

  const handleSaveCustomer = () => {
    updateTableCustomer(currentTable.id, customName.trim(), customPhone.trim());
    setEditingCustomer(false);
    addToast({
      title: 'Customer Details Updated',
      message: `WhatsApp number set to +91 ${customPhone}`,
      type: 'success',
    });
  };

  // Formatted bill text for WhatsApp
  const generateWhatsAppBillMessage = () => {
    const info = lastPaidBillInfo;
    const activeItems = info
      ? info.items
      : billItems.map((it) => ({ name: it.name, price: it.price, quantity: it.quantity }));

    const itemsList = activeItems
      .map((it) => `• ${it.quantity}x ${it.name} - ₹ ${it.price * it.quantity}`)
      .join('\n');

    const billNo = info ? info.billNo : currentBill ? currentBill.id.slice(-6).toUpperCase() : '1026';
    const dateStr = formatDate(currentTime);
    const timeStr = formatTime(currentTime);
    const targetTableName = info ? info.tableName : currentTable.name;
    const targetCustName = info ? info.customerName : customName || detectedCustomerName;
    const targetSubtotal = info ? info.subtotal : computedSubtotal;
    const targetDiscount = info ? info.discountAmount : discountAmount;
    const targetTax = info ? info.taxAmount : computedTax;
    const targetTotal = info ? info.total : computedTotal;
    const targetMode = info ? info.paymentMode : currentBill?.paymentMode || 'Direct';

    return `🌿 *${settings.restaurantName.toUpperCase()}*
_${settings.tagline}_
📍 ${settings.address}
📞 Ph: ${settings.phone} | GSTIN: ${settings.gstin}

🧾 *TAX INVOICE / DIGITAL BILL*
*Bill No:* #${billNo}
*Table:* ${targetTableName}
${targetCustName ? `*Customer:* ${targetCustName}\n` : ''}*Date & Time:* ${dateStr}, ${timeStr}
────────────────────────
*ITEMS ORDERED:*
${itemsList || '• 1x Dine-in Order'}
────────────────────────
*Sub Total:* ${formatINR(targetSubtotal)}
${targetDiscount > 0 ? `*Discount:* -${formatINR(targetDiscount)}\n` : ''}${targetTax > 0 ? `*GST (5%):* ${formatINR(targetTax)}\n` : ''}*GRAND TOTAL:* ${formatINR(targetTotal)}
*Payment Status:* PAID (${targetMode})
────────────────────────
🙏 *Thank you for dining with us!*
_${settings.receiptFooter}_`;
  };

  const handleSendViaWhatsApp = async () => {
    const phoneToSend = (customPhone || lastPaidBillInfo?.customerPhone || detectedCustomerPhone || '').replace(/\D/g, '');
    if (!phoneToSend || phoneToSend.length < 10) {
      addToast({
        title: 'Valid Phone Number Needed',
        message: 'Please verify the 10-digit WhatsApp phone number before sending.',
        type: 'warning',
      });
      return;
    }

    const fullNumber = phoneToSend.length === 10 ? `91${phoneToSend}` : phoneToSend;
    const message = generateWhatsAppBillMessage();
    const encodedMessage = encodeURIComponent(message);
    const waUrl = `https://wa.me/${fullNumber}?text=${encodedMessage}`;

    if (currentBill) {
      markBillWhatsAppSent(currentBill.id);
    }

    // Direct Web Share with photo file if supported on device (iOS, Android, Chrome OS, modern browsers)
    if (generatedPhotoBlob && navigator.canShare) {
      try {
        const billFile = new File(
          [generatedPhotoBlob],
          `GreenLeaf_Bill_${lastPaidBillInfo?.billNo || 'Receipt'}.png`,
          { type: 'image/png' }
        );

        if (navigator.canShare({ files: [billFile] })) {
          await navigator.share({
            files: [billFile],
            title: `Tax Invoice #${lastPaidBillInfo?.billNo || 'Bill'} - ${settings.restaurantName}`,
            text: message,
          });
          addToast({
            title: 'Bill Photo Sent',
            message: `Bill image & details shared directly!`,
            type: 'success',
          });
          return;
        }
      } catch (err: any) {
        if (err.name === 'AbortError') {
          return; // User cancelled share sheet
        }
        console.warn('Share API fallback:', err);
      }
    }

    // Desktop/Fallback: Copy Image to Clipboard so user can simply paste (Ctrl+V) into WhatsApp
    if (generatedPhotoBlob && navigator.clipboard && window.ClipboardItem) {
      try {
        await navigator.clipboard.write([
          new ClipboardItem({ 'image/png': generatedPhotoBlob }),
        ]);
        setCopiedPhoto(true);
        setTimeout(() => setCopiedPhoto(false), 4000);
      } catch {
        // Fallback silently if clipboard image copy restricted
      }
    }

    window.open(waUrl, '_blank');
    addToast({
      title: 'WhatsApp Chat Opened',
      message: `Bill loaded. Photo is copied to clipboard—press Paste (Ctrl+V) to send both!`,
      type: 'success',
    });
  };

  const handleCopyPhotoToClipboard = async () => {
    if (!generatedPhotoBlob) return;
    try {
      if (navigator.clipboard && window.ClipboardItem) {
        await navigator.clipboard.write([
          new ClipboardItem({ 'image/png': generatedPhotoBlob }),
        ]);
        setCopiedPhoto(true);
        setTimeout(() => setCopiedPhoto(false), 3000);
        addToast({
          title: 'Bill Image Copied',
          message: 'Photo invoice copied to clipboard. Press Ctrl+V inside WhatsApp to paste!',
          type: 'success',
        });
      } else {
        handleDownloadPhotoBill();
      }
    } catch {
      handleDownloadPhotoBill();
    }
  };

  const handleDownloadPhotoBill = () => {
    if (!generatedPhotoUrl) return;
    const link = document.createElement('a');
    link.href = generatedPhotoUrl;
    link.download = `GreenLeaf_Bill_${lastPaidBillInfo?.billNo || 'Receipt'}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast({
      title: 'Photo Bill Downloaded',
      message: 'High-resolution invoice image saved to your device.',
      type: 'success',
    });
  };

  const handleCopyBill = () => {
    const msg = generateWhatsAppBillMessage();
    navigator.clipboard.writeText(msg);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2500);
    addToast({
      title: 'Copied to Clipboard',
      message: 'WhatsApp invoice message copied.',
      type: 'info',
    });
  };

  return (
    <div className="min-h-screen bg-[#F3FAF6] flex flex-col font-sans selection:bg-emerald-100">
      {/* Top Header */}
      <header className="bg-[#111827] text-white px-6 py-3.5 flex items-center justify-between border-b border-slate-800 shadow-md sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Sprout className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-base font-bold text-white tracking-tight leading-tight">
              {settings.restaurantName}
            </h1>
            <p className="text-[11px] text-slate-400">{settings.tagline}</p>
          </div>
        </div>

        <div className="hidden sm:flex flex-col items-center text-center">
          <span className="text-xs text-slate-400 font-medium">{formatDate(currentTime)}</span>
          <span className="text-base font-bold tracking-wider text-emerald-400">
            {formatTime(currentTime)}
          </span>
        </div>

        <div className="relative">
          <button
            onClick={() => setUserDropdownOpen(!userDropdownOpen)}
            className="flex items-center gap-2.5 bg-slate-800/80 hover:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-700/60 transition-colors cursor-pointer"
          >
            <div className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold">
              {currentUser?.name ? currentUser.name.charAt(0) : 'R'}
            </div>
            <div className="text-left hidden md:block">
              <p className="text-xs font-bold text-white leading-tight">
                {currentUser?.name || 'Cashier Desk'}
              </p>
              <p className="text-[10px] text-slate-400 capitalize">
                {currentUser?.role || 'Cashier'}
              </p>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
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
      </header>

      {/* Main Billing Workspace */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Left Tables Sidebar */}
        <div className="w-full md:w-80 bg-white border-r border-slate-200/90 flex flex-col shrink-0">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Tables & Sessions</h2>
            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
              {tables.filter((t) => t.status === 'Active' || t.status === 'Pending').length} Active
            </span>
          </div>

          <div className="p-3 space-y-2 overflow-y-auto max-h-[calc(100vh-140px)]">
            {tables.map((table) => {
              const isActive = table.status === 'Active';
              const isPending = table.status === 'Pending';
              const isEmpty = table.status === 'Empty';
              const isSelected = table.id === activeTabTableId;
              const openBill = bills.find((b) => b.tableId === table.id && b.status === 'Open');

              return (
                <div
                  key={table.id}
                  onClick={() => setActiveTabTableId(table.id)}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                    isSelected
                      ? 'bg-emerald-50/80 border-emerald-400 ring-2 ring-emerald-300/60 shadow-xs'
                      : isPending
                      ? 'bg-amber-50/50 border-amber-300 hover:bg-amber-50'
                      : isActive
                      ? 'bg-white border-slate-200 hover:border-emerald-300'
                      : 'bg-slate-50/60 border-slate-200/80 opacity-70 hover:opacity-100'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs ${
                        isSelected
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : isPending
                          ? 'bg-amber-500 text-white'
                          : isActive
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      #{table.number}
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 text-xs">{table.name}</h4>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {table.customerName ? `${table.customerName}` : table.section || 'Dining'}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    {openBill ? (
                      <p className="font-bold text-xs text-slate-900">{formatINR(openBill.total)}</p>
                    ) : (
                      <Badge variant={isActive ? 'active' : isPending ? 'pending' : 'empty'} size="sm">
                        {isPending ? 'Bill Ready' : table.status}
                      </Badge>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Active Table Detail */}
        <div className="flex-1 bg-white p-6 overflow-y-auto flex flex-col justify-between">
          <div>
            {/* Table Header Details */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-extrabold text-slate-900">{currentTable.name}</h2>
                  <Badge variant={currentTable.status === 'Active' ? 'active' : currentTable.status === 'Pending' ? 'pending' : 'empty'}>
                    {currentTable.status === 'Pending' ? 'Bill Ready' : currentTable.status}
                  </Badge>
                  <span className="text-xs text-slate-500 flex items-center gap-1.5 ml-1">
                    <Users className="w-4 h-4 text-slate-400" />
                    {currentTable.currentGuests || currentTable.capacity} People
                  </span>
                </div>

                {/* Collected Customer WhatsApp Banner */}
                <div className="flex items-center gap-2 text-xs pt-1.5">
                  <div className="flex items-center gap-1.5 bg-emerald-50 text-emerald-800 px-2.5 py-1 rounded-lg border border-emerald-200">
                    <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="font-semibold">
                      {detectedCustomerPhone
                        ? `${detectedCustomerName || 'Customer'} (+91 ${detectedCustomerPhone})`
                        : 'No WhatsApp number collected yet'}
                    </span>
                  </div>

                  <button
                    onClick={() => setEditingCustomer(true)}
                    className="text-[11px] text-emerald-700 hover:text-emerald-800 font-bold underline cursor-pointer"
                  >
                    {detectedCustomerPhone ? 'Edit' : '+ Add WhatsApp Phone'}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {currentTable.status !== 'Empty' && (
                  <button
                    onClick={() => {
                      if (confirm(`Are you sure you want to clear and free ${currentTable.name}?`)) {
                        freeTable(currentTable.id);
                        addToast({
                          title: 'Table Cleared',
                          message: `${currentTable.name} has been reset to Empty.`,
                          type: 'info',
                        });
                      }
                    }}
                    className="text-xs text-slate-400 hover:text-rose-600 px-2 py-1 rounded-lg transition-colors cursor-pointer"
                  >
                    Free Table
                  </button>
                )}

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowDiscountModal(true)}
                  leftIcon={<Percent className="w-3.5 h-3.5 text-emerald-600" />}
                >
                  Discount / Split
                </Button>
              </div>
            </div>

            {/* Inline Customer Phone Editor */}
            {editingCustomer && (
              <div className="my-3 p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-2xl flex flex-col sm:flex-row items-center gap-3 animate-in fade-in">
                <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="Customer Name"
                    className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <div className="relative">
                    <span className="absolute left-2.5 top-2 text-xs font-bold text-slate-400 pointer-events-none">
                      +91
                    </span>
                    <input
                      type="tel"
                      maxLength={10}
                      value={customPhone}
                      onChange={(e) => setCustomPhone(e.target.value.replace(/\D/g, ''))}
                      placeholder="10-digit Phone"
                      className="w-full pl-9 pr-2 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button size="sm" variant="primary" onClick={handleSaveCustomer}>
                    Save Phone
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setEditingCustomer(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}

            {/* Empty state if table has no orders */}
            {billItems.length === 0 ? (
              <div className="py-16 text-center space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mx-auto">
                  <Users className="w-7 h-7" />
                </div>
                <h3 className="text-base font-bold text-slate-700">No active bill for {currentTable.name}</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  This table is currently empty or no orders have been submitted by the waiter yet.
                </p>
              </div>
            ) : (
              <>
                {/* Item List Table - strictly non-editable */}
                <div className="mt-4 overflow-x-auto">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                    <span className="text-xs font-bold text-slate-800">
                      Ordered Items ({billItems.reduce((s, i) => s + i.quantity, 0)})
                    </span>
                    <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full flex items-center gap-1.5 border border-slate-200">
                      <Lock className="w-3 h-3 text-slate-400" />
                      Locked (Non-editable)
                    </span>
                  </div>

                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="text-xs font-semibold text-slate-400 border-b border-slate-100 pb-2">
                        <th className="pb-3 font-medium">Item</th>
                        <th className="pb-3 text-center font-medium">Qty</th>
                        <th className="pb-3 text-right font-medium">Price</th>
                        <th className="pb-3 text-right font-medium">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {billItems.map((item) => (
                        <tr key={item.key} className="hover:bg-slate-50/50 transition-colors">
                          <td className="py-3.5">
                            <div className="flex items-center gap-3">
                              <img
                                src={
                                  item.image ||
                                  'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=150&q=80'
                                }
                                alt={item.name}
                                className="w-12 h-12 rounded-xl object-cover border border-slate-100 shrink-0"
                              />
                              <div>
                                <h4 className="font-bold text-slate-900 text-sm">{item.name}</h4>
                                <p className="text-xs text-slate-400">{item.variant}</p>
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 text-center">
                            <span className="font-bold text-slate-800 text-xs px-3 py-1 bg-slate-100 border border-slate-200 rounded-lg inline-block">
                              × {item.quantity}
                            </span>
                          </td>

                          <td className="py-3.5 text-right font-medium text-slate-700">
                            {formatINR(item.price)}
                          </td>

                          <td className="py-3.5 text-right font-bold text-slate-900">
                            {formatINR(item.price * item.quantity)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Special instructions box */}
                <div className="mt-4 p-3.5 bg-emerald-50/40 rounded-2xl border border-emerald-100/70">
                  <p className="text-xs font-semibold text-emerald-900 mb-1 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    Special Instructions (from Waiter)
                  </p>
                  <p className="text-xs text-slate-600 italic">
                    {currentBill?.notes || 'e.g. Less spice, no onion...'}
                  </p>
                </div>
              </>
            )}
          </div>

          {/* Bottom Bar Payment Actions (ONLY Cash & UPI - WhatsApp send happens AFTER payment!) */}
          {billItems.length > 0 && (
            <div className="pt-6 border-t border-slate-100 mt-6 flex flex-col md:flex-row items-center justify-between gap-4">
              <div>
                <span className="text-xs font-medium text-slate-500">Total Amount Due</span>
                <h3 className="text-2xl font-black text-slate-900">{formatINR(computedTotal)}</h3>
                {discountAmount > 0 && (
                  <p className="text-[11px] text-emerald-600 font-semibold">
                    Includes ₹ {discountAmount} discount
                  </p>
                )}
              </div>

              {/* Payment Action Buttons: Cash & UPI */}
              <div className="flex items-center gap-3 w-full md:w-auto">
                {/* Cash button */}
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => setShowCashModal(true)}
                  className="flex-1 md:flex-initial bg-emerald-600 hover:bg-emerald-700 font-bold px-6 py-3 rounded-xl shadow-md text-sm"
                  leftIcon={<Banknote className="w-5 h-5 mr-1" />}
                >
                  Pay with Cash
                </Button>

                {/* UPI button */}
                <Button
                  variant="blue"
                  size="md"
                  onClick={() => setShowUpiModal(true)}
                  className="flex-1 md:flex-initial font-bold px-6 py-3 rounded-xl shadow-md text-sm"
                  leftIcon={<QrCode className="w-5 h-5 mr-1" />}
                >
                  Pay with UPI
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ================= WHATSAPP E-BILL & PHOTO INVOICE MODAL (Triggered After Payment) ================= */}
      {showWhatsAppModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95 max-h-[92vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#25D366]/20 text-[#25D366] flex items-center justify-center">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Send Bill via WhatsApp</h3>
                  <p className="text-[11px] text-emerald-700 font-semibold">
                    ✓ Payment Settled ({lastPaidBillInfo?.paymentMode || 'Direct'}) • Digital Invoice Ready
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowWhatsAppModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Recipient Phone input - ALWAYS auto-populated */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-700">
                  Customer WhatsApp Mobile Number
                </label>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                  ✓ Auto-filled from Seating / Order
                </span>
              </div>
              <div className="relative">
                <span className="absolute left-3.5 top-2.5 text-xs font-bold text-slate-400 pointer-events-none">
                  +91
                </span>
                <input
                  type="tel"
                  maxLength={10}
                  value={customPhone || lastPaidBillInfo?.customerPhone || ''}
                  onChange={(e) => setCustomPhone(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 10-digit WhatsApp number"
                  className="w-full pl-11 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#25D366]"
                />
              </div>
            </div>

            {/* Tabs: Photo of the Bill vs Text Preview */}
            <div className="flex border-b border-slate-200 text-xs font-bold">
              <button
                type="button"
                onClick={() => setWhatsappTab('photo')}
                className={`py-2 px-4 flex items-center gap-1.5 border-b-2 transition-all cursor-pointer ${
                  whatsappTab === 'photo'
                    ? 'border-emerald-600 text-emerald-700'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <ImageIcon className="w-4 h-4" />
                Photo of the Bill
              </button>
              <button
                type="button"
                onClick={() => setWhatsappTab('message')}
                className={`py-2 px-4 flex items-center gap-1.5 border-b-2 transition-all cursor-pointer ${
                  whatsappTab === 'message'
                    ? 'border-emerald-600 text-emerald-700'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <FileText className="w-4 h-4" />
                WhatsApp Message Text
              </button>
            </div>

            {/* Tab 1: Rendered High-Fidelity Photo Bill Card */}
            {whatsappTab === 'photo' && (
              <div className="space-y-3">
                <div className="bg-[#FAF9F5] p-4 rounded-2xl border border-slate-200 shadow-inner relative overflow-hidden">
                  {/* Photo Bill Card Content */}
                  <div className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-xs space-y-3 relative">
                    {/* Header */}
                    <div className="text-center pb-2 border-b border-dashed border-slate-200">
                      <h4 className="text-xs font-black text-emerald-900 uppercase tracking-wide">
                        🌿 {settings.restaurantName}
                      </h4>
                      <p className="text-[10px] text-slate-500">{settings.address}</p>
                      <p className="text-[9px] text-slate-400">
                        GSTIN: {settings.gstin} | Ph: {settings.phone}
                      </p>
                    </div>

                    {/* Meta */}
                    <div className="flex justify-between text-[11px] font-semibold text-slate-700">
                      <span>Bill #{lastPaidBillInfo?.billNo || '832361'}</span>
                      <span>{lastPaidBillInfo?.tableName || currentTable.name}</span>
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-500">
                      <span>{lastPaidBillInfo?.customerName || 'Valued Guest'}</span>
                      <span>{formatDate(currentTime)}, {formatTime(currentTime)}</span>
                    </div>

                    {/* Items */}
                    <div className="divide-y divide-slate-100 text-[11px] pt-1">
                      {(lastPaidBillInfo?.items || billItems).map((it, idx) => (
                        <div key={idx} className="py-1 flex justify-between">
                          <span>{it.quantity}x {it.name}</span>
                          <span className="font-bold text-slate-900">{formatINR(it.price * it.quantity)}</span>
                        </div>
                      ))}
                    </div>

                    {/* Totals */}
                    <div className="pt-2 border-t border-slate-200 space-y-0.5 text-xs">
                      <div className="flex justify-between text-slate-600">
                        <span>Subtotal:</span>
                        <span>{formatINR(lastPaidBillInfo?.subtotal || computedSubtotal)}</span>
                      </div>
                      {(lastPaidBillInfo?.discountAmount || discountAmount) > 0 && (
                        <div className="flex justify-between text-rose-600 font-semibold">
                          <span>Discount:</span>
                          <span>- {formatINR(lastPaidBillInfo?.discountAmount || discountAmount)}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-slate-600">
                        <span>GST (5%):</span>
                        <span>{formatINR(lastPaidBillInfo?.taxAmount || computedTax)}</span>
                      </div>
                      <div className="flex justify-between text-sm font-black text-slate-900 pt-1 border-t border-slate-100">
                        <span>Grand Total:</span>
                        <span className="text-emerald-700">{formatINR(lastPaidBillInfo?.total || computedTotal)}</span>
                      </div>
                    </div>

                    {/* Paid Stamp */}
                    <div className="text-center pt-2">
                      <span className="inline-block px-3 py-1 rounded-lg border-2 border-emerald-600 text-emerald-700 font-extrabold text-[11px] uppercase tracking-wider">
                        ✓ PAID ({lastPaidBillInfo?.paymentMode || 'Cash'})
                      </span>
                    </div>
                  </div>
                </div>

                {/* Direct Photo Actions */}
                <div className="flex flex-col sm:flex-row items-center gap-2 pt-1">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full sm:flex-1 font-bold text-slate-700 hover:bg-slate-50"
                    onClick={handleCopyPhotoToClipboard}
                    leftIcon={copiedPhoto ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-emerald-600" />}
                  >
                    {copiedPhoto ? 'Photo Copied!' : 'Copy Photo (Paste in WhatsApp)'}
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full sm:w-auto font-bold text-slate-700 hover:bg-slate-50"
                    onClick={handleDownloadPhotoBill}
                    leftIcon={<Download className="w-4 h-4 text-slate-500" />}
                    title="Download PNG image"
                  >
                    Save PNG
                  </Button>
                </div>

                <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-200/80 text-[11px] text-emerald-900 flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Direct WhatsApp Sharing:</strong> Clicking &ldquo;Send on WhatsApp&rdquo; opens the chat with invoice details. On mobile/supported devices it attaches the photo directly; on web/desktop, simply press <strong>Ctrl+V</strong> to paste the copied image!
                  </span>
                </div>
              </div>
            )}

            {/* Tab 2: WhatsApp Chat Bubble Text Preview */}
            {whatsappTab === 'message' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-600">WhatsApp Message Content:</span>
                  <button
                    type="button"
                    onClick={handleCopyBill}
                    className="text-[11px] text-emerald-600 hover:text-emerald-700 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    {copiedText ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" /> Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Copy Message Text
                      </>
                    )}
                  </button>
                </div>

                <div className="bg-[#EFEAE2] p-3.5 rounded-2xl border border-slate-200 max-h-48 overflow-y-auto text-xs font-mono leading-relaxed text-slate-900 shadow-inner">
                  <pre className="whitespace-pre-wrap font-sans text-xs">
                    {generateWhatsAppBillMessage()}
                  </pre>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-2 pt-2 border-t border-slate-100">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setShowWhatsAppModal(false)}
              >
                Close
              </Button>
              <Button
                variant="primary"
                className="flex-1 bg-[#25D366] hover:bg-[#20ba5a] text-white border-0 font-bold shadow-md"
                onClick={handleSendViaWhatsApp}
                leftIcon={<Send className="w-4 h-4 mr-1" />}
                rightIcon={<ExternalLink className="w-3.5 h-3.5 ml-1 opacity-70" />}
              >
                Send Bill on WhatsApp
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ================= CASH PAYMENT MODAL ================= */}
      {showCashModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <Banknote className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Cash Payment</h3>
              </div>
              <button
                onClick={() => setShowCashModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-md cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 p-4 rounded-2xl text-center space-y-1">
              <p className="text-xs text-slate-500">Total Bill Due</p>
              <h2 className="text-3xl font-extrabold text-emerald-700">{formatINR(computedTotal)}</h2>
            </div>

            {/* Quick cash denomination chips */}
            <div>
              <p className="text-xs font-semibold text-slate-600 mb-2">Quick Cash Received:</p>
              <div className="grid grid-cols-4 gap-2">
                {[computedTotal, 500, 1000, 2000].map((amt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCashReceived(amt)}
                    className={`py-1.5 px-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      cashReceived === amt
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {formatINR(amt)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Custom Cash Amount Received (₹)
              </label>
              <input
                type="number"
                min={computedTotal}
                value={cashReceived}
                onChange={(e) => setCashReceived(Number(e.target.value))}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* Change due calculation */}
            <div className="bg-emerald-50/60 border border-emerald-200/80 p-3 rounded-xl flex items-center justify-between text-xs">
              <span className="font-semibold text-emerald-950">Change to Return:</span>
              <span className="text-base font-bold text-emerald-700">
                {formatINR(Math.max(0, cashReceived - computedTotal))}
              </span>
            </div>

            <Button
              variant="primary"
              className="w-full py-3.5 rounded-2xl font-bold shadow-md"
              disabled={cashReceived < computedTotal}
              onClick={handleCashPayment}
            >
              Complete Payment &gt;
            </Button>
          </div>
        </div>
      )}

      {/* ================= UPI PAYMENT MODAL ================= */}
      {showUpiModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 text-center space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                  <QrCode className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-slate-900 text-left">Scan & Pay via UPI</h3>
              </div>
              <button
                onClick={() => setShowUpiModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-md cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 p-3 rounded-2xl">
              <p className="text-xs text-slate-500">Amount Due</p>
              <h2 className="text-2xl font-extrabold text-blue-700">{formatINR(computedTotal)}</h2>
            </div>

            {/* Generated UPI QR Code */}
            <div className="p-4 bg-white border-2 border-dashed border-slate-300 rounded-2xl inline-block shadow-xs">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
                  `upi://pay?pa=${settings.upiId}&pn=${encodeURIComponent(
                    settings.upiName
                  )}&am=${computedTotal}&cu=INR`
                )}`}
                alt="UPI QR Code"
                className="w-40 h-40 mx-auto"
              />
              <p className="text-[11px] font-mono text-slate-500 mt-2 font-semibold">
                UPI ID: {settings.upiId}
              </p>
            </div>

            <p className="text-xs text-slate-400">
              Accepts Google Pay, PhonePe, Paytm, and all BHIM UPI apps.
            </p>

            <Button
              variant="blue"
              className="w-full py-3.5 rounded-2xl font-bold shadow-md"
              onClick={handleUpiPayment}
              leftIcon={<CheckCircle className="w-4 h-4" />}
            >
              Mark as Paid
            </Button>
          </div>
        </div>
      )}

      {/* ================= DISCOUNT / SPLIT BILL MODAL ================= */}
      {showDiscountModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Discount & Bill Split</h3>
              <button
                onClick={() => setShowDiscountModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Discount section */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">Apply Discount</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setDiscountType('percentage')}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-xl border ${
                    discountType === 'percentage'
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  Percentage (%)
                </button>
                <button
                  type="button"
                  onClick={() => setDiscountType('flat')}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-xl border ${
                    discountType === 'flat'
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  Flat Amount (₹)
                </button>
              </div>

              <input
                type="number"
                min="0"
                max={discountType === 'percentage' ? 100 : computedSubtotal}
                value={discountVal}
                onChange={(e) => setDiscountVal(Number(e.target.value))}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900"
              />

              <Button
                variant="primary"
                size="sm"
                className="w-full"
                onClick={handleApplyDiscount}
              >
                Apply Discount
              </Button>
            </div>

            {/* Split Bill Calculator */}
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <label className="block text-xs font-semibold text-slate-700">Split Bill Calculator</label>
              <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="text-xs text-slate-600">Split between:</span>
                <QtyStepper
                  quantity={splitCount}
                  min={1}
                  max={20}
                  onIncrement={() => setSplitCount((s) => s + 1)}
                  onDecrement={() => setSplitCount((s) => Math.max(1, s - 1))}
                />
              </div>

              <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-200 text-center">
                <p className="text-[11px] text-emerald-800">Per Person Share</p>
                <p className="text-xl font-extrabold text-emerald-900">
                  {formatINR(Math.round(computedTotal / splitCount))}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
