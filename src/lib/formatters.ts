/**
 * Format number into Indian Rupee currency format (e.g., ₹ 24,580 or ₹ 350)
 */
export function formatINR(amount: number): string {
  const rounded = Math.round(amount);
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(rounded);
  return `₹ ${formatted}`;
}

/**
 * Format date for display like "Tue, 30 Sep 2025"
 */
export function formatDate(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

/**
 * Format time for display like "02:48 PM"
 */
export function formatTime(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

/**
 * Format time from ISO string or timestamp
 */
export function formatTimeFromIso(isoString: string): string {
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return isoString;
    return new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(d);
  } catch {
    return isoString;
  }
}

/**
 * Format relative time or time passed
 */
export function formatRelativeTime(isoString: string): string {
  try {
    const d = new Date(isoString);
    const now = new Date();
    const diffMin = Math.floor((now.getTime() - d.getTime()) / 60000);
    if (diffMin < 1) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return formatTimeFromIso(isoString);
  } catch {
    return isoString;
  }
}

/**
 * Extract a reliable Date object from a bill.
 * Falls back to bill.paidAt, bill.createdAt, or the timestamp encoded inside the bill id (e.g. bill-1728383838383-N).
 */
export function getBillEffectiveDate(bill: { id?: string; createdAt?: string; paidAt?: string } | any): Date | null {
  if (!bill) return null;
  if (bill.paidAt) {
    const d = new Date(bill.paidAt);
    if (!isNaN(d.getTime())) return d;
  }
  if (bill.createdAt) {
    const d = new Date(bill.createdAt);
    if (!isNaN(d.getTime())) return d;
  }
  if (typeof bill.id === 'string') {
    const match = bill.id.match(/^bill-(\d{10,13})/);
    if (match) {
      const ms = parseInt(match[1], 10);
      const d = new Date(ms < 10000000000 ? ms * 1000 : ms);
      if (!isNaN(d.getTime())) return d;
    }
  }
  return null;
}

/**
 * Returns ISO string for bill effective date, falling back to id timestamp
 */
export function getBillEffectiveDateIso(bill: { id?: string; createdAt?: string; paidAt?: string } | any): string {
  const d = getBillEffectiveDate(bill);
  return d ? d.toISOString() : '';
}

/**
 * Returns YYYY-MM-DD in Asia/Kolkata timezone
 */
export function getKolkataDateString(dateInput: Date | number | string = new Date()): string {
  const d = typeof dateInput === 'string' || typeof dateInput === 'number' ? new Date(dateInput) : dateInput;
  if (!d || isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

/**
 * Returns YYYY-MM in Asia/Kolkata timezone
 */
export function getKolkataMonthString(dateInput: Date | number | string = new Date()): string {
  const d = typeof dateInput === 'string' || typeof dateInput === 'number' ? new Date(dateInput) : dateInput;
  if (!d || isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
  }).format(d);
}

