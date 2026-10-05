import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Bill, Order, Payment, Expense, OrderCancellation, MenuItem, StockItem, User, RestaurantSettings } from '../types';
import { formatINR } from './formatters';

interface BaseReportMeta {
  settings: RestaurantSettings;
  dateFilterLabel?: string;
  generatedBy?: string;
}

const BRAND_COLOR: [number, number, number] = [11, 59, 36]; // #0B3B24 (Vaa Nanba Deep Emerald)
const SECONDARY_COLOR: [number, number, number] = [16, 185, 129]; // #10B981 (Emerald accent)
const TEXT_DARK: [number, number, number] = [30, 41, 59]; // Slate-800
const TEXT_MUTED: [number, number, number] = [100, 116, 139]; // Slate-500

/**
 * Adds standard Vaa Nanba Restaurant POS header to PDF document
 */
function addReportHeader(
  doc: jsPDF,
  title: string,
  subtitle: string,
  meta: BaseReportMeta
) {
  const { settings, dateFilterLabel = 'All Time', generatedBy = 'Administrator' } = meta;
  const restaurantName = settings.restaurantName || 'Vaa Nanba Restaurant';

  // Header Banner Background
  doc.setFillColor(...BRAND_COLOR);
  doc.rect(0, 0, 210, 32, 'F');

  // Restaurant Name & Tagline
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(restaurantName.toUpperCase(), 14, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(167, 243, 208); // Light emerald
  doc.text(settings.tagline || 'Authentic Flavors & Premium Dining', 14, 18);

  // Address & GSTIN on the right
  doc.setFontSize(7.5);
  doc.setTextColor(240, 253, 244);
  const contactText = [
    settings.phone ? `Phone: ${settings.phone}` : '',
    settings.gstin ? `GSTIN: ${settings.gstin}` : '',
  ]
    .filter(Boolean)
    .join('  |  ');
  if (contactText) {
    doc.text(contactText, 196, 12, { align: 'right' });
  }
  if (settings.address) {
    const splitAddr = doc.splitTextToSize(settings.address, 90);
    doc.text(splitAddr, 196, 17, { align: 'right' });
  }

  // Report Title Badge Bar
  doc.setFillColor(243, 250, 246);
  doc.rect(0, 32, 210, 14, 'F');
  doc.setDrawColor(209, 250, 229);
  doc.line(0, 46, 210, 46);

  doc.setTextColor(...BRAND_COLOR);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(title, 14, 41);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...TEXT_MUTED);
  const genDate = new Date().toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  doc.text(`Period: ${dateFilterLabel}  •  Generated on: ${genDate}  •  By: ${generatedBy}`, 196, 41, {
    align: 'right',
  });
}

/**
 * Adds standard footer with page numbers to PDF document
 */
function addReportFooter(doc: jsPDF, settings: RestaurantSettings) {
  const pageCount = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.line(14, 282, 196, 282);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(
      `${settings.restaurantName || 'Vaa Nanba Restaurant POS'}  •  Confidential Financial & Operational Report`,
      14,
      287
    );
    doc.text(`Page ${i} of ${pageCount}`, 196, 287, { align: 'right' });
  }
}

/**
 * 1. Financial & Sales Summary PDF Report
 */
export function generateSalesReportPDF(
  payments: Payment[],
  bills: Bill[],
  meta: BaseReportMeta
) {
  const doc = new jsPDF('p', 'mm', 'a4');
  addReportHeader(doc, 'FINANCIAL & SALES AUDIT REPORT', 'Detailed Revenue and Payment Settlement Ledger', meta);

  const totalRevenue = payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const cashSales = payments
    .filter((p) => p.paymentMode === 'Cash' || p.paymentMode === 'Cash & UPI' || p.paymentMode === 'Split')
    .reduce((sum, p) => sum + (p.paymentMode === 'Cash' ? p.amount : p.splitCashAmount || 0), 0);
  const upiSales = payments
    .filter((p) => p.paymentMode === 'UPI' || p.paymentMode === 'Cash & UPI' || p.paymentMode === 'Split')
    .reduce((sum, p) => sum + (p.paymentMode === 'UPI' ? p.amount : p.splitUpiAmount || 0), 0);
  const totalDiscounts = payments.reduce((sum, p) => sum + (Number(p.discountAmount) || 0), 0);
  const totalGst = bills
    .filter((b) => b.status === 'Paid')
    .reduce((sum, b) => sum + (Number(b.taxAmount) || 0), 0);
  const avgOrderVal = payments.length > 0 ? Math.round(totalRevenue / payments.length) : 0;

  // KPI Summary Cards
  const kpis = [
    { title: 'Total Net Revenue', val: formatINR(totalRevenue), sub: `${payments.length} settled orders` },
    { title: 'Cash Collections', val: formatINR(cashSales), sub: `${Math.round((cashSales / (totalRevenue || 1)) * 100)}% of total` },
    { title: 'UPI Collections', val: formatINR(upiSales), sub: `${Math.round((upiSales / (totalRevenue || 1)) * 100)}% of total` },
    { title: 'Total Discounts Given', val: formatINR(totalDiscounts), sub: 'Authorized customer discounts' },
  ];

  let startY = 52;
  const cardWidth = 43;
  const cardHeight = 18;

  kpis.forEach((kpi, idx) => {
    const x = 14 + idx * 46;
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(x, startY, cardWidth, cardHeight, 2, 2, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, startY, cardWidth, cardHeight, 2, 2, 'S');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(kpi.title, x + 3, startY + 5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...BRAND_COLOR);
    doc.text(kpi.val, x + 3, startY + 11);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(kpi.sub, x + 3, startY + 15);
  });

  // Payments Table
  const tableData = payments.map((p, index) => {
    const dateStr = new Date(p.timestamp).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: '2-digit',
    });
    const timeStr = new Date(p.timestamp).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const bill = bills.find((b) => b.id === p.billId);
    let modeText = p.paymentMode;
    if (p.paymentMode === 'Cash & UPI' && (p.splitCashAmount || p.splitUpiAmount)) {
      modeText = `Cash (${formatINR(p.splitCashAmount || 0)}) + UPI (${formatINR(p.splitUpiAmount || 0)})`;
    }

    return [
      `#${index + 1}`,
      `${dateStr} ${timeStr}`,
      `#${p.billId.slice(-6).toUpperCase()}`,
      p.customerName || bill?.customerName || 'Guest',
      p.customerPhone || bill?.customerPhone || '-',
      modeText,
      p.discountAmount ? formatINR(p.discountAmount) : '-',
      formatINR(p.amount),
      p.cashierName || 'Cashier',
    ];
  });

  autoTable(doc, {
    startY: 75,
    head: [['#', 'Date & Time', 'Bill No', 'Customer', 'Phone', 'Payment Mode', 'Discount', 'Total Amount', 'Cashier']],
    body: tableData,
    headStyles: {
      fillColor: BRAND_COLOR,
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: 'bold',
      halign: 'left',
    },
    bodyStyles: {
      fontSize: 7.5,
      textColor: TEXT_DARK,
      cellPadding: 2,
    },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 24 },
      2: { cellWidth: 16, fontStyle: 'bold' },
      3: { cellWidth: 28 },
      4: { cellWidth: 22 },
      5: { cellWidth: 36 },
      6: { cellWidth: 16, halign: 'right' },
      7: { cellWidth: 20, halign: 'right', fontStyle: 'bold' },
      8: { cellWidth: 16 },
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    margin: { left: 14, right: 14 },
  });

  addReportFooter(doc, meta.settings);
  doc.save(`Vaa_Nanba_Sales_Report_${new Date().toISOString().slice(0, 10)}.pdf`);
}

/**
 * 2. Orders & Kitchen Audit PDF Report
 */
export function generateOrdersReportPDF(
  orders: Order[],
  bills: Bill[],
  meta: BaseReportMeta
) {
  const doc = new jsPDF('p', 'mm', 'a4');
  addReportHeader(doc, 'ORDERS & KITCHEN AUDIT REPORT', 'Complete Order Rounds & Dish Fulfillment Ledger', meta);

  const totalOrders = orders.length;
  const completedOrders = orders.filter((o) => o.status === 'Delivered' || o.status === 'Ready').length;
  const cancelledOrders = orders.filter((o) => o.status === 'Cancelled').length;
  const totalOrderRevenue = orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + (o.items || []).reduce((s, i) => s + i.price * i.quantity, 0), 0);

  // KPI summary
  const kpis = [
    { title: 'Total Orders Placed', val: `${totalOrders}`, sub: 'Across all tables/parties' },
    { title: 'Delivered / Completed', val: `${completedOrders}`, sub: `${Math.round((completedOrders / (totalOrders || 1)) * 100)}% fulfillment rate` },
    { title: 'Cancelled / Voided', val: `${cancelledOrders}`, sub: 'Cancelled order rounds' },
    { title: 'Gross Orders Value', val: formatINR(totalOrderRevenue), sub: 'Dish sales before tax' },
  ];

  let startY = 52;
  const cardWidth = 43;
  const cardHeight = 18;

  kpis.forEach((kpi, idx) => {
    const x = 14 + idx * 46;
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(x, startY, cardWidth, cardHeight, 2, 2, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, startY, cardWidth, cardHeight, 2, 2, 'S');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(kpi.title, x + 3, startY + 5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...BRAND_COLOR);
    doc.text(kpi.val, x + 3, startY + 11);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(kpi.sub, x + 3, startY + 15);
  });

  const tableData = orders.map((o, idx) => {
    const dateStr = new Date(o.timestamp).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
    });
    const timeStr = new Date(o.timestamp).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const itemsText = (o.items || [])
      .map((it) => `${it.quantity}x ${it.name}${it.variant && it.variant !== 'Regular' ? ` (${it.variant})` : ''}`)
      .join(', ');
    const orderTotal = (o.items || []).reduce((s, it) => s + it.price * it.quantity, 0);

    return [
      `#${idx + 1}`,
      `Order #${o.orderNumber || o.id.slice(-4).toUpperCase()}`,
      `${dateStr} ${timeStr}`,
      o.tableNumber ? `Table ${o.tableNumber}` : 'Counter',
      itemsText || 'No dishes',
      o.status,
      o.waiterName || 'Staff',
      formatINR(orderTotal),
    ];
  });

  autoTable(doc, {
    startY: 75,
    head: [['#', 'Order No', 'Time', 'Table', 'Dishes Ordered', 'Kitchen Status', 'Staff', 'Amount']],
    body: tableData,
    headStyles: {
      fillColor: BRAND_COLOR,
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: 'bold',
      halign: 'left',
    },
    bodyStyles: {
      fontSize: 7.5,
      textColor: TEXT_DARK,
      cellPadding: 2,
    },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 20, fontStyle: 'bold' },
      2: { cellWidth: 20 },
      3: { cellWidth: 16 },
      4: { cellWidth: 68 },
      5: { cellWidth: 20 },
      6: { cellWidth: 16 },
      7: { cellWidth: 18, halign: 'right', fontStyle: 'bold' },
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    margin: { left: 14, right: 14 },
  });

  addReportFooter(doc, meta.settings);
  doc.save(`Vaa_Nanba_Orders_Report_${new Date().toISOString().slice(0, 10)}.pdf`);
}

/**
 * 3. Expenses Ledger & Net Profit PDF Report
 */
export function generateExpensesReportPDF(
  expenses: Expense[],
  totalRevenue: number,
  meta: BaseReportMeta
) {
  const doc = new jsPDF('p', 'mm', 'a4');
  addReportHeader(doc, 'EXPENSES & NET PROFIT REPORT', 'Operational Cost Ledger & Profit Margin Analysis', meta);

  const totalExpense = expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const netProfit = totalRevenue - totalExpense;
  const profitMargin = totalRevenue > 0 ? Math.round((netProfit / totalRevenue) * 100) : 0;

  // KPIs
  const kpis = [
    { title: 'Total Sales Revenue', val: formatINR(totalRevenue), sub: 'Gross incoming revenue' },
    { title: 'Total Operational Expenses', val: formatINR(totalExpense), sub: `${expenses.length} expense vouchers` },
    { title: 'Net Profit / Surplus', val: formatINR(netProfit), sub: `${profitMargin}% operating margin` },
    { title: 'Expense Entries', val: `${expenses.length}`, sub: 'Categorized vouchers' },
  ];

  let startY = 52;
  const cardWidth = 43;
  const cardHeight = 18;

  kpis.forEach((kpi, idx) => {
    const x = 14 + idx * 46;
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(x, startY, cardWidth, cardHeight, 2, 2, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, startY, cardWidth, cardHeight, 2, 2, 'S');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(kpi.title, x + 3, startY + 5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...(kpi.title.includes('Net Profit') && netProfit < 0 ? [225, 29, 72] : BRAND_COLOR));
    doc.text(kpi.val, x + 3, startY + 11);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(kpi.sub, x + 3, startY + 15);
  });

  const tableData = expenses.map((exp, idx) => {
    const dateStr = new Date(exp.timestamp).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    return [
      `#${idx + 1}`,
      dateStr,
      exp.title,
      exp.category || 'General',
      exp.description || '-',
      exp.addedByName || 'Admin',
      formatINR(exp.amount),
    ];
  });

  autoTable(doc, {
    startY: 75,
    head: [['#', 'Date', 'Expense Title', 'Category', 'Description / Vendor', 'Logged By', 'Amount']],
    body: tableData,
    headStyles: {
      fillColor: BRAND_COLOR,
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: 'bold',
      halign: 'left',
    },
    bodyStyles: {
      fontSize: 7.5,
      textColor: TEXT_DARK,
      cellPadding: 2,
    },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 24 },
      2: { cellWidth: 44, fontStyle: 'bold' },
      3: { cellWidth: 26 },
      4: { cellWidth: 44 },
      5: { cellWidth: 20 },
      6: { cellWidth: 20, halign: 'right', fontStyle: 'bold' },
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    margin: { left: 14, right: 14 },
  });

  addReportFooter(doc, meta.settings);
  doc.save(`Vaa_Nanba_Expenses_Report_${new Date().toISOString().slice(0, 10)}.pdf`);
}

/**
 * 4. Discounts & Authorizations Audit PDF Report
 */
export function generateDiscountsReportPDF(
  payments: Payment[],
  bills: Bill[],
  meta: BaseReportMeta
) {
  const doc = new jsPDF('p', 'mm', 'a4');
  addReportHeader(doc, 'DISCOUNT & AUTHORIZATIONS AUDIT', 'Detailed Record of Customer Discounts and Approvers', meta);

  const discountedPayments = payments.filter((p) => Number(p.discountAmount) > 0);
  const totalDiscountGiven = discountedPayments.reduce((sum, p) => sum + (Number(p.discountAmount) || 0), 0);
  const totalOriginalRevenue = discountedPayments.reduce((sum, p) => sum + (Number(p.amount) || 0) + (Number(p.discountAmount) || 0), 0);

  // Group by authorizer
  const byAuthorizer: Record<string, number> = {};
  discountedPayments.forEach((p) => {
    const auth = p.discountAuthorizedBy || 'Owner / Proprietor';
    byAuthorizer[auth] = (byAuthorizer[auth] || 0) + (Number(p.discountAmount) || 0);
  });

  const kpis = [
    { title: 'Total Discounts Given', val: formatINR(totalDiscountGiven), sub: `${discountedPayments.length} bills discounted` },
    { title: 'Discounted Bills Count', val: `${discountedPayments.length}`, sub: 'Approved by authorized staff' },
    { title: 'Average Discount / Bill', val: formatINR(discountedPayments.length > 0 ? Math.round(totalDiscountGiven / discountedPayments.length) : 0), sub: 'Average concession per bill' },
    { title: 'Original Value', val: formatINR(totalOriginalRevenue), sub: 'Gross bill before concession' },
  ];

  let startY = 52;
  const cardWidth = 43;
  const cardHeight = 18;

  kpis.forEach((kpi, idx) => {
    const x = 14 + idx * 46;
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(x, startY, cardWidth, cardHeight, 2, 2, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, startY, cardWidth, cardHeight, 2, 2, 'S');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(kpi.title, x + 3, startY + 5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...BRAND_COLOR);
    doc.text(kpi.val, x + 3, startY + 11);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(kpi.sub, x + 3, startY + 15);
  });

  const tableData = discountedPayments.map((p, idx) => {
    const dateStr = new Date(p.timestamp).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: '2-digit',
    });
    const timeStr = new Date(p.timestamp).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const bill = bills.find((b) => b.id === p.billId);

    return [
      `#${idx + 1}`,
      `${dateStr} ${timeStr}`,
      `#${p.billId.slice(-6).toUpperCase()}`,
      p.customerName || bill?.customerName || 'Valued Guest',
      p.customerPhone || bill?.customerPhone || '-',
      p.discountAuthorizedBy || 'Owner / Proprietor',
      p.discountReason || bill?.discountReason || 'Manager Approval',
      formatINR(p.discountAmount || 0),
      formatINR(p.amount),
    ];
  });

  autoTable(doc, {
    startY: 75,
    head: [['#', 'Date & Time', 'Bill No', 'Customer Name', 'Phone', 'Authorized By', 'Reason', 'Discount', 'Paid Amount']],
    body: tableData,
    headStyles: {
      fillColor: BRAND_COLOR,
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: 'bold',
      halign: 'left',
    },
    bodyStyles: {
      fontSize: 7.5,
      textColor: TEXT_DARK,
      cellPadding: 2,
    },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 24 },
      2: { cellWidth: 16, fontStyle: 'bold' },
      3: { cellWidth: 26 },
      4: { cellWidth: 20 },
      5: { cellWidth: 28, fontStyle: 'bold' },
      6: { cellWidth: 26 },
      7: { cellWidth: 18, halign: 'right', fontStyle: 'bold', textColor: [180, 83, 9] },
      8: { cellWidth: 20, halign: 'right', fontStyle: 'bold' },
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    margin: { left: 14, right: 14 },
  });

  addReportFooter(doc, meta.settings);
  doc.save(`Vaa_Nanba_Discounts_Report_${new Date().toISOString().slice(0, 10)}.pdf`);
}

/**
 * 5. Order Cancellations & Voided Items PDF Report
 */
export function generateCancellationsReportPDF(
  cancellations: OrderCancellation[],
  meta: BaseReportMeta
) {
  const doc = new jsPDF('p', 'mm', 'a4');
  addReportHeader(doc, 'ORDER CANCELLATIONS & VOIDS AUDIT', 'Cashier Order Voids and Cancellation Reasons Log', meta);

  const totalVoidedAmount = cancellations.reduce((sum, c) => sum + (Number((c as any).totalAmount) || Number((c as any).totalPrice) || 0), 0);
  const totalVoidEvents = cancellations.length;
  const itemVoids = cancellations.filter((c) => (c as any).type === 'item_void' || ((c as any).items && (c as any).items.length > 0)).length;
  const orderVoids = cancellations.filter((c) => (c as any).type === 'order_cancel' || !(c as any).items || (c as any).items.length === 0).length;

  const kpis = [
    { title: 'Total Voided Revenue', val: formatINR(totalVoidedAmount), sub: 'Prevented lost revenue' },
    { title: 'Total Void Events', val: `${totalVoidEvents}`, sub: `${cancellations.length} records logged` },
    { title: 'Full Order Voids', val: `${orderVoids}`, sub: 'Complete ticket cancellations' },
    { title: 'Dish Item Voids', val: `${itemVoids}`, sub: 'Individual dish cancellations' },
  ];

  let startY = 52;
  const cardWidth = 43;
  const cardHeight = 18;

  kpis.forEach((kpi, idx) => {
    const x = 14 + idx * 46;
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(x, startY, cardWidth, cardHeight, 2, 2, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, startY, cardWidth, cardHeight, 2, 2, 'S');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(kpi.title, x + 3, startY + 5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(225, 29, 72); // Rose color for voids
    doc.text(kpi.val, x + 3, startY + 11);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(kpi.sub, x + 3, startY + 15);
  });

  const tableData = cancellations.map((c: any, idx) => {
    const timeVal = c.cancelledAt || c.timestamp || new Date().toISOString();
    const dateStr = new Date(timeVal).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
    });
    const timeStr = new Date(timeVal).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const itemsSummary = c.items && c.items.length > 0
      ? c.items.map((it: any) => `${it.quantity}x ${it.name}`).join(', ')
      : c.itemName
      ? `${c.quantity || 1}x ${c.itemName}`
      : 'Full Order Round';

    const voidVal = Number(c.totalAmount) || Number(c.totalPrice) || 0;

    return [
      `#${idx + 1}`,
      `${dateStr} ${timeStr}`,
      `#${(c.orderId || c.id || '').slice(-6).toUpperCase()}`,
      c.type === 'item_void' || (c.items && c.items.length > 0) ? 'Item Void' : 'Full Order',
      itemsSummary,
      c.reason || 'Customer Request',
      c.cancelledBy || c.cancelledByName || 'Cashier',
      formatINR(voidVal),
    ];
  });

  autoTable(doc, {
    startY: 75,
    head: [['#', 'Time', 'Order ID', 'Type', 'Dishes / Items Voided', 'Reason Given', 'Cashier', 'Void Amount']],
    body: tableData,
    headStyles: {
      fillColor: [159, 18, 57], // Deep rose header
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: 'bold',
      halign: 'left',
    },
    bodyStyles: {
      fontSize: 7.5,
      textColor: TEXT_DARK,
      cellPadding: 2,
    },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 22 },
      2: { cellWidth: 18, fontStyle: 'bold' },
      3: { cellWidth: 20 },
      4: { cellWidth: 44 },
      5: { cellWidth: 38 },
      6: { cellWidth: 18 },
      7: { cellWidth: 20, halign: 'right', fontStyle: 'bold', textColor: [159, 18, 57] },
    },
    alternateRowStyles: {
      fillColor: [255, 241, 242],
    },
    margin: { left: 14, right: 14 },
  });

  addReportFooter(doc, meta.settings);
  doc.save(`Vaa_Nanba_Cancellations_Report_${new Date().toISOString().slice(0, 10)}.pdf`);
}

/**
 * 6. Inventory & Stock Valuation PDF Report
 */
export function generateInventoryReportPDF(
  stock: StockItem[],
  meta: BaseReportMeta
) {
  const doc = new jsPDF('p', 'mm', 'a4');
  addReportHeader(doc, 'INVENTORY & STOCK VALUATION REPORT', 'Ingredient Stock Levels, Restock Alerts & Asset Valuation', meta);

  const totalItems = stock.length;
  const lowStockCount = stock.filter((s) => s.quantity <= s.alertLevel).length;
  const totalStockValuation = stock.reduce(
    (sum, s) => sum + (Number(s.quantity) || 0) * (Number(s.unitPrice) || 0),
    0
  );

  const kpis = [
    { title: 'Total Tracked Ingredients', val: `${totalItems}`, sub: 'In raw material store' },
    { title: 'Low Stock Warnings', val: `${lowStockCount}`, sub: lowStockCount > 0 ? 'Urgent restock needed' : 'All items optimal' },
    { title: 'Total Stock Valuation', val: formatINR(totalStockValuation), sub: 'Asset value at cost' },
    { title: 'Stock Health', val: lowStockCount === 0 ? '100% OK' : `${Math.round(((totalItems - lowStockCount) / (totalItems || 1)) * 100)}% Normal`, sub: 'Inventory availability' },
  ];

  let startY = 52;
  const cardWidth = 43;
  const cardHeight = 18;

  kpis.forEach((kpi, idx) => {
    const x = 14 + idx * 46;
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(x, startY, cardWidth, cardHeight, 2, 2, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, startY, cardWidth, cardHeight, 2, 2, 'S');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(kpi.title, x + 3, startY + 5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...BRAND_COLOR);
    doc.text(kpi.val, x + 3, startY + 11);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(kpi.sub, x + 3, startY + 15);
  });

  const tableData = stock.map((s, idx) => {
    const isLow = s.quantity <= s.alertLevel;
    const value = (Number(s.quantity) || 0) * (Number(s.unitPrice) || 0);

    return [
      `#${idx + 1}`,
      s.name,
      s.category || 'General',
      `${s.quantity} ${s.unit}`,
      `${s.alertLevel} ${s.unit}`,
      isLow ? '⚠️ LOW STOCK' : '✅ Optimal',
      formatINR(s.unitPrice || 0),
      formatINR(value),
    ];
  });

  autoTable(doc, {
    startY: 75,
    head: [['#', 'Item Name', 'Category', 'Current Qty', 'Alert Threshold', 'Status', 'Cost / Unit', 'Total Valuation']],
    body: tableData,
    headStyles: {
      fillColor: BRAND_COLOR,
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: 'bold',
      halign: 'left',
    },
    bodyStyles: {
      fontSize: 7.5,
      textColor: TEXT_DARK,
      cellPadding: 2,
    },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 38, fontStyle: 'bold' },
      2: { cellWidth: 26 },
      3: { cellWidth: 24, fontStyle: 'bold' },
      4: { cellWidth: 24 },
      5: { cellWidth: 24, fontStyle: 'bold' },
      6: { cellWidth: 20, halign: 'right' },
      7: { cellWidth: 22, halign: 'right', fontStyle: 'bold' },
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    margin: { left: 14, right: 14 },
  });

  addReportFooter(doc, meta.settings);
  doc.save(`Vaa_Nanba_Inventory_Report_${new Date().toISOString().slice(0, 10)}.pdf`);
}

/**
 * 7. Master Complete Executive PDF Report (Consolidated)
 */
export function generateMasterExecutiveReportPDF(data: {
  payments: Payment[];
  bills: Bill[];
  orders: Order[];
  expenses: Expense[];
  cancellations: OrderCancellation[];
  stock: StockItem[];
  meta: BaseReportMeta;
}) {
  const { payments, bills, orders, expenses, cancellations, stock, meta } = data;
  const doc = new jsPDF('p', 'mm', 'a4');
  addReportHeader(doc, 'EXECUTIVE MASTER AUDIT & PERFORMANCE REPORT', 'Consolidated Financial, Operations, Kitchen & Stock Report', meta);

  const totalRevenue = payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const totalExpense = expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const netProfit = totalRevenue - totalExpense;
  const totalDiscounts = payments.reduce((sum, p) => sum + (Number(p.discountAmount) || 0), 0);
  const totalVoided = cancellations.reduce((sum, c) => sum + (Number(c.totalPrice) || 0), 0);

  // KPIs
  const kpis = [
    { title: 'Net Sales Revenue', val: formatINR(totalRevenue), sub: `${payments.length} paid bills` },
    { title: 'Total Operating Cost', val: formatINR(totalExpense), sub: `${expenses.length} expense items` },
    { title: 'Net Operating Profit', val: formatINR(netProfit), sub: totalRevenue > 0 ? `${Math.round((netProfit / totalRevenue) * 100)}% margin` : '-' },
    { title: 'Discounts & Voids', val: formatINR(totalDiscounts + totalVoided), sub: `Disc: ${formatINR(totalDiscounts)} | Void: ${formatINR(totalVoided)}` },
  ];

  let startY = 52;
  const cardWidth = 43;
  const cardHeight = 18;

  kpis.forEach((kpi, idx) => {
    const x = 14 + idx * 46;
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(x, startY, cardWidth, cardHeight, 2, 2, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, startY, cardWidth, cardHeight, 2, 2, 'S');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(kpi.title, x + 3, startY + 5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...BRAND_COLOR);
    doc.text(kpi.val, x + 3, startY + 11);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(kpi.sub, x + 3, startY + 15);
  });

  // Financial summary table
  const financialRows = [
    ['1', 'Gross Billed Sales (Before Concessions)', formatINR(totalRevenue + totalDiscounts)],
    ['2', 'Total Customer Discounts Approved', `-${formatINR(totalDiscounts)}`],
    ['3', 'Net Collected Sales Revenue', formatINR(totalRevenue)],
    ['4', 'Total Operating Expenses', `-${formatINR(totalExpense)}`],
    ['5', 'Net Operating Profit (Surplus)', formatINR(netProfit)],
    ['6', 'Total Order Voids / Cancelled Food Value', formatINR(totalVoided)],
  ];

  autoTable(doc, {
    startY: 75,
    head: [['#', 'Financial Metric', 'Amount (INR)']],
    body: financialRows,
    headStyles: {
      fillColor: BRAND_COLOR,
      textColor: [255, 255, 255],
      fontSize: 8.5,
      fontStyle: 'bold',
    },
    bodyStyles: {
      fontSize: 8,
      textColor: TEXT_DARK,
      cellPadding: 2.5,
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 130, fontStyle: 'bold' },
      2: { cellWidth: 46, halign: 'right', fontStyle: 'bold' },
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    margin: { left: 14, right: 14 },
  });

  // Recent transactions table
  const recentPayments = payments.slice(0, 15);
  const paymentRows = recentPayments.map((p, idx) => [
    `#${idx + 1}`,
    new Date(p.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    `#${p.billId.slice(-6).toUpperCase()}`,
    p.customerName || 'Guest',
    p.paymentMode,
    p.discountAmount ? formatINR(p.discountAmount) : '-',
    formatINR(p.amount),
  ]);

  autoTable(doc, {
    startY: (doc as any).lastAutoTable.finalY + 8,
    head: [['#', 'Time', 'Bill No', 'Customer', 'Mode', 'Discount', 'Paid Total']],
    body: paymentRows,
    headStyles: {
      fillColor: [15, 118, 110], // Teal header
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: 'bold',
    },
    bodyStyles: {
      fontSize: 7.5,
      textColor: TEXT_DARK,
      cellPadding: 2,
    },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 20 },
      2: { cellWidth: 22, fontStyle: 'bold' },
      3: { cellWidth: 50 },
      4: { cellWidth: 36 },
      5: { cellWidth: 22, halign: 'right' },
      6: { cellWidth: 28, halign: 'right', fontStyle: 'bold' },
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    margin: { left: 14, right: 14 },
  });

  addReportFooter(doc, meta.settings);
  doc.save(`Vaa_Nanba_Master_Report_${new Date().toISOString().slice(0, 10)}.pdf`);
}
