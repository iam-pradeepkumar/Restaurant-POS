export interface BillImageParams {
  restaurantName: string;
  tagline: string;
  address: string;
  phone: string;
  gstin: string;
  receiptFooter: string;
  billNo: string;
  tableName: string;
  customerName?: string;
  customerPhone?: string;
  dateStr: string;
  timeStr: string;
  items: { name: string; price: number; quantity: number }[];
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  total: number;
  paymentMode: string;
}

/**
 * Generates a high-resolution PNG image of the restaurant tax invoice / bill.
 */
export async function generateBillImage(params: BillImageParams): Promise<{ dataUrl: string; blob: Blob }> {
  const canvas = document.createElement('canvas');
  const width = 640;
  const padding = 36;
  const contentWidth = width - padding * 2;

  // Compute required height dynamically based on number of items
  const itemRowHeight = 28;
  const estimatedHeight = 520 + Math.max(1, params.items.length) * itemRowHeight + 160;
  canvas.width = width;
  canvas.height = estimatedHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  // Background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, estimatedHeight);

  // Top Accent Bar (Emerald)
  ctx.fillStyle = '#059669';
  ctx.fillRect(0, 0, width, 10);

  let y = 38;

  // Restaurant Brand Header
  ctx.fillStyle = '#064E3B';
  ctx.font = 'bold 22px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`🌿 ${params.restaurantName.toUpperCase()}`, width / 2, y);

  y += 20;
  ctx.fillStyle = '#4B5563';
  ctx.font = 'italic 12px system-ui, -apple-system, sans-serif';
  ctx.fillText(params.tagline, width / 2, y);

  y += 18;
  ctx.fillStyle = '#6B7280';
  ctx.font = '11px system-ui, -apple-system, sans-serif';
  ctx.fillText(params.address, width / 2, y);

  y += 16;
  ctx.fillText(`Ph: ${params.phone}  |  GSTIN: ${params.gstin}`, width / 2, y);

  y += 20;
  // Divider
  ctx.strokeStyle = '#E5E7EB';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(padding, y);
  ctx.lineTo(width - padding, y);
  ctx.stroke();
  ctx.setLineDash([]);

  y += 22;
  // Invoice Header Box
  ctx.fillStyle = '#F0FDF4';
  ctx.roundRect(padding, y - 14, contentWidth, 54, 8);
  ctx.fill();
  ctx.strokeStyle = '#BBF7D0';
  ctx.stroke();

  ctx.fillStyle = '#065F46';
  ctx.font = 'bold 13px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TAX INVOICE / DIGITAL RECEIPT', padding + 14, y + 6);

  ctx.fillStyle = '#047857';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`Bill #${params.billNo}`, width - padding - 14, y + 6);

  y += 24;
  ctx.fillStyle = '#374151';
  ctx.font = '11px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Table: ${params.tableName}`, padding + 14, y + 4);

  ctx.textAlign = 'right';
  ctx.fillText(`${params.dateStr}, ${params.timeStr}`, width - padding - 14, y + 4);

  y += 24;
  if (params.customerName || params.customerPhone) {
    ctx.fillStyle = '#1F2937';
    ctx.font = '11px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    const custText = `Customer: ${params.customerName || 'Valued Guest'}${
      params.customerPhone ? ` (+91 ${params.customerPhone})` : ''
    }`;
    ctx.fillText(custText, padding, y);
    y += 18;
  }

  // Items Table Header
  y += 8;
  ctx.fillStyle = '#F3F4F6';
  ctx.fillRect(padding, y, contentWidth, 26);
  ctx.fillStyle = '#374151';
  ctx.font = 'bold 11px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('ITEM', padding + 10, y + 17);
  ctx.textAlign = 'center';
  ctx.fillText('QTY', padding + 320, y + 17);
  ctx.textAlign = 'right';
  ctx.fillText('RATE', padding + 430, y + 17);
  ctx.fillText('AMOUNT', width - padding - 10, y + 17);

  y += 26;

  // Items Rows
  ctx.font = '12px system-ui, -apple-system, sans-serif';
  if (params.items.length === 0) {
    y += 20;
    ctx.fillStyle = '#6B7280';
    ctx.textAlign = 'left';
    ctx.fillText('Dine-in Service', padding + 10, y);
    ctx.textAlign = 'right';
    ctx.fillText(`₹ ${params.total.toFixed(2)}`, width - padding - 10, y);
    y += 10;
  } else {
    params.items.forEach((item) => {
      y += 22;
      ctx.fillStyle = '#111827';
      ctx.textAlign = 'left';
      const itemName = item.name.length > 32 ? `${item.name.slice(0, 30)}...` : item.name;
      ctx.fillText(itemName, padding + 10, y);

      ctx.fillStyle = '#4B5563';
      ctx.textAlign = 'center';
      ctx.fillText(`x ${item.quantity}`, padding + 320, y);

      ctx.textAlign = 'right';
      ctx.fillText(`₹ ${item.price.toFixed(2)}`, padding + 430, y);

      ctx.fillStyle = '#111827';
      ctx.font = 'bold 12px system-ui, -apple-system, sans-serif';
      ctx.fillText(`₹ ${(item.price * item.quantity).toFixed(2)}`, width - padding - 10, y);
      ctx.font = '12px system-ui, -apple-system, sans-serif';
    });
  }

  y += 16;
  ctx.strokeStyle = '#E5E7EB';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padding, y);
  ctx.lineTo(width - padding, y);
  ctx.stroke();

  // Financial Breakdown
  y += 20;
  ctx.fillStyle = '#4B5563';
  ctx.font = '11px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Sub Total:', width - padding - 220, y);
  ctx.textAlign = 'right';
  ctx.fillText(`₹ ${params.subtotal.toFixed(2)}`, width - padding - 10, y);

  if (params.discountAmount > 0) {
    y += 18;
    ctx.fillStyle = '#DC2626';
    ctx.textAlign = 'left';
    ctx.fillText('Discount:', width - padding - 220, y);
    ctx.textAlign = 'right';
    ctx.fillText(`- ₹ ${params.discountAmount.toFixed(2)}`, width - padding - 10, y);
  }

  if (params.taxAmount > 0) {
    y += 18;
    ctx.fillStyle = '#4B5563';
    ctx.textAlign = 'left';
    ctx.fillText('GST (CGST + SGST 5%):', width - padding - 220, y);
    ctx.textAlign = 'right';
    ctx.fillText(`₹ ${params.taxAmount.toFixed(2)}`, width - padding - 10, y);
  }

  y += 24;
  // Grand Total Box
  ctx.fillStyle = '#064E3B';
  ctx.roundRect(width - padding - 260, y - 16, 260, 36, 6);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 14px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('GRAND TOTAL:', width - padding - 246, y + 7);
  ctx.textAlign = 'right';
  ctx.fillText(`₹ ${params.total.toFixed(2)}`, width - padding - 14, y + 7);

  // Paid Stamp Badge (Diagonal)
  ctx.save();
  ctx.translate(padding + 90, y);
  ctx.rotate((-12 * Math.PI) / 180);
  ctx.strokeStyle = '#059669';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(-70, -18, 140, 36);
  ctx.fillStyle = '#059669';
  ctx.font = 'bold 15px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`PAID (${params.paymentMode.toUpperCase()})`, 0, 5);
  ctx.restore();

  y += 44;
  // Footer text
  ctx.strokeStyle = '#E5E7EB';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(padding, y);
  ctx.lineTo(width - padding, y);
  ctx.stroke();
  ctx.setLineDash([]);

  y += 22;
  ctx.fillStyle = '#047857';
  ctx.font = 'bold 12px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🙏 Thank you for dining with us! Visit Again.', width / 2, y);

  y += 16;
  ctx.fillStyle = '#6B7280';
  ctx.font = '10px system-ui, -apple-system, sans-serif';
  ctx.fillText(params.receiptFooter, width / 2, y);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      const dataUrl = canvas.toDataURL('image/png');
      resolve({ dataUrl, blob: blob || new Blob() });
    }, 'image/png');
  });
}
