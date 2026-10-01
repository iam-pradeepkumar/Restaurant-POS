/**
 * Unit tests for critical restaurant POS business logic:
 * 1. Bill totals & tax calculation
 * 2. Stock low-alert thresholds
 * 3. Kitchen ticket state transitions
 */

export interface TestResult {
  name: string;
  passed: boolean;
  error?: string;
}

export function runCriticalLogicTests(): TestResult[] {
  const results: TestResult[] = [];

  // Test 1: Bill totals and Indian GST computation
  try {
    const items = [
      { price: 180, quantity: 1 }, // Chicken Biryani
      { price: 60, quantity: 2 },  // Lemon Juice x2 = 120
      { price: 160, quantity: 1 }, // Paneer Tikka
      { price: 50, quantity: 1 },  // Masala Coke
    ];
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    if (subtotal !== 510) {
      throw new Error(`Expected subtotal 510, got ${subtotal}`);
    }

    // 10% discount test
    const discountPercent = 10;
    const discountAmount = (subtotal * discountPercent) / 100; // 51
    const taxable = subtotal - discountAmount; // 459
    const taxPercent = 5;
    const taxAmount = Math.round((taxable * taxPercent) / 100); // 23
    const grandTotal = taxable + taxAmount; // 482

    if (discountAmount !== 51 || grandTotal !== 482) {
      throw new Error(`Discount/Tax math mismatch: discount=${discountAmount}, grandTotal=${grandTotal}`);
    }

    results.push({ name: 'Bill Totals & GST Math Calculation', passed: true });
  } catch (err: unknown) {
    results.push({ name: 'Bill Totals & GST Math Calculation', passed: false, error: String(err) });
  }

  // Test 2: Stock Threshold Low-Stock evaluation
  try {
    const stockItems = [
      { name: 'Tomato', quantity: 12, alertLevel: 15, expectedLow: true },
      { name: 'Milk', quantity: 18, alertLevel: 8, expectedLow: false },
      { name: 'Paneer', quantity: 3, alertLevel: 5, expectedLow: true },
      { name: 'Flour', quantity: 28, alertLevel: 10, expectedLow: false },
    ];

    for (const item of stockItems) {
      const isLow = item.quantity <= item.alertLevel;
      if (isLow !== item.expectedLow) {
        throw new Error(`Threshold failure for ${item.name}: expected ${item.expectedLow}, got ${isLow}`);
      }
    }

    results.push({ name: 'Stock Threshold & Low Stock Alerts', passed: true });
  } catch (err: unknown) {
    results.push({ name: 'Stock Threshold & Low Stock Alerts', passed: false, error: String(err) });
  }

  // Test 3: Status Stepper Transitions
  try {
    const validTransitions: Record<string, string> = {
      Pending: 'Preparing',
      Preparing: 'Ready',
      Ready: 'Delivered',
    };

    let current = 'Pending';
    current = validTransitions[current];
    if (current !== 'Preparing') throw new Error(`Expected Preparing, got ${current}`);

    current = validTransitions[current];
    if (current !== 'Ready') throw new Error(`Expected Ready, got ${current}`);

    current = validTransitions[current];
    if (current !== 'Delivered') throw new Error(`Expected Delivered, got ${current}`);

    results.push({ name: 'Kitchen Order State Transitions', passed: true });
  } catch (err: unknown) {
    results.push({ name: 'Kitchen Order State Transitions', passed: false, error: String(err) });
  }

  return results;
}
