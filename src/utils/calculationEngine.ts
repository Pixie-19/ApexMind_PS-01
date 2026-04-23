import { Invoice, InvoiceItem } from '../types/invoice';

export const INVOICE_DEFAULTS = {
  GST_RATE: 18,
  DISCOUNT_PERCENT: 0,
  GST_TYPE: 'IGST' as const,
  PAYMENT_TERMS: 'Payment due within 14 days.',
  DUE_DAYS: 14,
  ITEM_UNIT: 'pcs',
  PRIMARY_COLOR: '#1D9E75',
  SECONDARY_COLOR: '#F0F4F8',
};

/**
 * Calculate invoice item totals based on qty, price, discounts, and GST
 */
export function calculateItemTotals(item: Partial<InvoiceItem>): Partial<InvoiceItem> {
  const qty = item.qty || 1;
  const unitPrice = item.unit_price || 0;
  const discountPercent = item.discount_percent || 0;
  const gstPercent = item.gst_percent || INVOICE_DEFAULTS.GST_RATE;

  const subtotal = qty * unitPrice;
  const discountAmount = subtotal * (discountPercent / 100);
  const taxableAmount = subtotal - discountAmount;
  const gstAmount = taxableAmount * (gstPercent / 100);
  const total = taxableAmount + gstAmount;

  return {
    ...item,
    subtotal: Math.round(subtotal * 100) / 100,
    discount_amount: Math.round(discountAmount * 100) / 100,
    taxable_amount: Math.round(taxableAmount * 100) / 100,
    gst_amount: Math.round(gstAmount * 100) / 100,
    total: Math.round(total * 100) / 100,
  };
}

/**
 * Calculate invoice summary from all items
 */
export function calculateInvoiceSummary(items: InvoiceItem[]) {
  const subtotal = items.reduce((sum, item) => sum + (item.subtotal || 0), 0);
  const totalDiscount = items.reduce((sum, item) => sum + (item.discount_amount || 0), 0);
  const totalTaxable = items.reduce((sum, item) => sum + (item.taxable_amount || 0), 0);
  const totalGst = items.reduce((sum, item) => sum + (item.gst_amount || 0), 0);
  const grandTotal = totalTaxable + totalGst;

  return {
    subtotal: Math.round(subtotal * 100) / 100,
    total_discount: Math.round(totalDiscount * 100) / 100,
    total_taxable: Math.round(totalTaxable * 100) / 100,
    total_gst: Math.round(totalGst * 100) / 100,
    grand_total: Math.round(grandTotal * 100) / 100,
    amount_in_words: convertAmountToWords(Math.round(grandTotal * 100) / 100),
  };
}

/**
 * Convert amount to Indian words
 * Example: 1000 -> "One Thousand Rupees Only"
 */
export function convertAmountToWords(amount: number): string {
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
  const teens = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  if (amount === 0) return 'Zero Rupees Only';

  const [rupees, paise] = amount.toString().split('.').map((x) => parseInt(x, 10));

  let rupeeWords = '';
  let num = rupees;

  // Crores
  if (num >= 10000000) {
    rupeeWords += ones[Math.floor(num / 10000000)] + ' Crore ';
    num %= 10000000;
  }

  // Lakhs
  if (num >= 100000) {
    rupeeWords += ones[Math.floor(num / 100000)] + ' Lakh ';
    num %= 100000;
  }

  // Thousands
  if (num >= 1000) {
    rupeeWords += ones[Math.floor(num / 1000)] + ' Thousand ';
    num %= 1000;
  }

  // Hundreds
  if (num >= 100) {
    rupeeWords += ones[Math.floor(num / 100)] + ' Hundred ';
    num %= 100;
  }

  // Tens and Ones
  if (num >= 20) {
    rupeeWords += tens[Math.floor(num / 10)] + ' ';
    num %= 10;
    if (num > 0) rupeeWords += ones[num] + ' ';
  } else if (num > 0) {
    if (num < 10) {
      rupeeWords += ones[num] + ' ';
    } else {
      rupeeWords += teens[num - 10] + ' ';
    }
  }

  rupeeWords = rupeeWords.trim() + ' Rupees';

  if (paise > 0) {
    rupeeWords += ` and ${paise} Paise`;
  }

  return rupeeWords + ' Only';
}

/**
 * Parse Indian number format: "1,20,000" -> 120000
 */
export function parseIndianNumber(str: string): number {
  const cleaned = str.replace(/,/g, '');
  return parseFloat(cleaned) || 0;
}

/**
 * Generate unique invoice ID based on date and random suffix
 */
export function generateInvoiceId(): string {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const random = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
  return `INV-${year}-${month}-${random}`;
}

/**
 * Format amount as Indian currency: 120000 -> "₹ 1,20,000.00"
 */
export function formatCurrency(amount: number): string {
  return '₹ ' + amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/**
 * Get future date (for due date calculation)
 */
export function getFutureDate(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().split('T')[0];
}

/**
 * Format date as DD/MM/YYYY for invoice display
 */
export function formatDate(dateString: string): string {
  const [year, month, day] = dateString.split('-');
  return `${day}/${month}/${year}`;
}
