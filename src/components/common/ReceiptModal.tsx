import React from 'react';
import { Bill, Order } from '../../types';
import { useRestaurant } from '../../context/RestaurantContext';
import { formatINR, formatTimeFromIso } from '../../lib/formatters';
import { Printer, X } from 'lucide-react';
import { Button } from './Button';
import { BrandLogo } from './BrandLogo';

interface ReceiptModalProps {
  bill: Bill;
  isOpen: boolean;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ bill, isOpen, onClose }) => {
  const { settings, orders } = useRestaurant();

  if (!isOpen) return null;

  // Retrieve all orders associated with this bill and party
  const billOrders = orders.filter((o) => {
    if (bill.orderIds && bill.orderIds.length > 0) {
      if (bill.orderIds.includes(o.id)) return true;
    }
    if (o.billId === bill.id) return true;
    if (bill.partyId && o.partyId === bill.partyId && o.tableId === bill.tableId) return true;
    return false;
  });

  // Aggregate items across all rounds for this table
  const aggregatedItemsMap = new Map<string, { name: string; quantity: number; price: number; total: number }>();
  billOrders.forEach((ord) => {
    (ord.items || []).forEach((item) => {
      const key = `${item.name}-${item.price}`;
      const existing = aggregatedItemsMap.get(key);
      if (existing) {
        existing.quantity += item.quantity;
        existing.total += item.price * item.quantity;
      } else {
        aggregatedItemsMap.set(key, {
          name: item.name,
          quantity: item.quantity,
          price: item.price,
          total: item.price * item.quantity,
        });
      }
    });
  });

  const receiptItems = Array.from(aggregatedItemsMap.values());
  const calculatedSubtotal = receiptItems.reduce((acc, curr) => acc + curr.total, 0);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative bg-white rounded-2xl max-w-sm w-full shadow-2xl overflow-hidden border border-slate-200">
        {/* Header toolbar */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-slate-50 border-b border-slate-200 print:hidden">
          <div className="flex items-center gap-2">
            <Printer className="w-4 h-4 text-emerald-600" />
            <span className="text-sm font-semibold text-slate-800">Thermal Receipt Preview</span>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-md transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 80mm Receipt Content */}
        <div className="p-6 max-h-[75vh] overflow-y-auto">
          <div id="printable-receipt" className="font-mono text-xs leading-relaxed text-slate-900">
            {/* Restaurant Details */}
            <div className="text-center pb-3 border-b border-dashed border-slate-300">
              {settings.logoUrl ? (
                <div className="flex justify-center mb-1.5">
                  <BrandLogo
                    logoUrl={settings.logoUrl}
                    alt="Logo"
                    className="h-10 w-auto max-w-[140px] flex items-center justify-center overflow-hidden"
                    imgClassName="h-10 w-auto max-w-[140px] object-contain"
                  />
                </div>
              ) : null}
              <h2 className="text-base font-bold uppercase tracking-wider text-slate-900">
                {settings.restaurantName}
              </h2>
              <p className="text-[11px] text-slate-600 mt-0.5">{settings.tagline}</p>
              <p className="text-[10px] text-slate-500 mt-1 max-w-[240px] mx-auto">{settings.address}</p>
              <p className="text-[10px] text-slate-500">Ph: {settings.phone}</p>
              <p className="text-[10px] text-slate-500 font-semibold mt-0.5">GSTIN: {settings.gstin}</p>
            </div>

            {/* Bill Meta */}
            <div className="py-2.5 border-b border-dashed border-slate-300 text-[11px] space-y-1">
              <div className="flex justify-between">
                <span>Bill No: <strong className="font-semibold">{bill.id.slice(-6).toUpperCase()}</strong></span>
                <span>Table: <strong className="font-semibold">{bill.tableName}</strong></span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Date: {new Date().toLocaleDateString('en-IN')}</span>
                <span>Time: {formatTimeFromIso(bill.paidAt || new Date().toISOString())}</span>
              </div>
              {bill.cashierName && (
                <div className="flex justify-between text-slate-600">
                  <span>Cashier: {bill.cashierName}</span>
                  <span>Status: <strong>{bill.status}</strong></span>
                </div>
              )}
            </div>

            {/* Items Table */}
            <div className="py-3 border-b border-dashed border-slate-300">
              <div className="flex justify-between font-bold text-[11px] pb-1.5 border-b border-slate-200">
                <span className="w-1/2">ITEM</span>
                <span className="w-1/6 text-center">QTY</span>
                <span className="w-1/6 text-right">RATE</span>
                <span className="w-1/6 text-right">AMT</span>
              </div>
              <div className="divide-y divide-slate-100 py-1">
                {receiptItems.map((item, idx) => (
                  <div key={idx} className="flex justify-between py-1 text-[11px]">
                    <span className="w-1/2 font-medium truncate pr-1">{item.name}</span>
                    <span className="w-1/6 text-center">{item.quantity}</span>
                    <span className="w-1/6 text-right">{item.price}</span>
                    <span className="w-1/6 text-right font-medium">{item.total}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Totals */}
            <div className="py-2.5 space-y-1 text-[11px]">
              <div className="flex justify-between text-slate-600">
                <span>Sub Total:</span>
                <span>{formatINR(calculatedSubtotal)}</span>
              </div>
              {bill.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Discount ({bill.discountType === 'percentage' ? `${bill.discountValue}%` : 'Flat'}):</span>
                  <span>- {formatINR(bill.discountAmount)}</span>
                </div>
              )}
              {bill.taxAmount > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>GST ({bill.taxPercent}%):</span>
                  <span>{formatINR(bill.taxAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold pt-2 border-t border-dashed border-slate-300">
                <span>GRAND TOTAL:</span>
                <span>{formatINR(bill.total)}</span>
              </div>
              {bill.paymentMode && (
                <div className="flex justify-between text-slate-600 pt-1 text-[10px]">
                  <span>Payment Mode:</span>
                  <span className="font-semibold uppercase">{bill.paymentMode}</span>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="text-center pt-3 border-t border-dashed border-slate-300 text-[10px] text-slate-500 space-y-1">
              <p>{settings.receiptFooter}</p>
              <p className="font-mono text-[9px] tracking-wider text-slate-400">--- {settings.restaurantName.toUpperCase()} ---</p>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex gap-2.5 print:hidden">
          <Button
            variant="outline"
            className="flex-1"
            onClick={onClose}
          >
            Close
          </Button>
          <Button
            variant="primary"
            className="flex-1"
            onClick={handlePrint}
            leftIcon={<Printer className="w-4 h-4" />}
          >
            Print Receipt
          </Button>
        </div>
      </div>
    </div>
  );
};
