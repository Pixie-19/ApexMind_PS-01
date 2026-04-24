/**
 * Advanced Voice Item Parser for InvoiceForge
 * Converts natural spoken invoice text into accurate structured invoice data
 */

import { VoiceParsedItem } from '../types/invoice';

/**
 * Normalize text input: convert all number formats to standard values
 * Handles: lakhs, k, commas, currency symbols
 */
function normalizeInput(text: string): string {
  return text
    .toLowerCase()
    // Handle lakhs: "1 lakh" -> 100000, "1.5 lakh" -> 150000
    .replace(/(\d+(?:\.\d+)?)\s*(?:lakh|lac)/g, (_, n) => {
      const num = parseFloat(n);
      return String(num * 100000);
    })
    // Handle thousands with "k": "50k" -> 50000
    .replace(/(\d+(?:\.\d+)?)\s*k(?!(?:[a-z]|$))/g, (_, n) => {
      const num = parseFloat(n);
      return String(num * 1000);
    })
    // Remove commas (Indian numbering)
    .replace(/,/g, '')
    // Remove currency symbols and words
    .replace(/₹\s*|rs\.?\s*|rupees?\s*|inr\s*/g, '');
}

/**
 * Extract numeric value from text
 */
function extractNumber(text: string): number {
  const normalized = normalizeInput(text);
  const match = normalized.match(/\d+(?:\.\d+)?/);
  return match ? parseFloat(match[0]) : 0;
}

/**
 * Extract a single number from text, handling natural language
 * Returns null if not found to distinguish from 0
 */
function extractNumberOrNull(text: string): number | null {
  const normalized = normalizeInput(text);
  const match = normalized.match(/\d+(?:\.\d+)?/);
  return match ? parseFloat(match[0]) : null;
}

/**
 * Clean item description: plurals to singular, remove filler words
 */
function cleanDescription(desc: string): string {
  return desc
    .trim()
    // Remove common filler words
    .replace(/^(add|please|set|of|with|for)\s+/i, '')
    // Convert common plurals to singular
    .replace(/laptops$/i, 'Laptop')
    .replace(/phones$/i, 'Phone')
    .replace(/headphones$/i, 'Headphones')
    .replace(/mouse$/i, 'Mouse')
    .replace(/keyboards$/i, 'Keyboard')
    .replace(/monitors$/i, 'Monitor')
    .replace(/tablets$/i, 'Tablet')
    .replace(/watches$/i, 'Watch')
    .replace(/earbuds$/i, 'Earbuds')
    .replace(/cables$/i, 'Cable')
    .replace(/chargers$/i, 'Charger')
    .replace(/pens$/i, 'Pen')
    .replace(/books$/i, 'Book')
    .replace(/notebooks$/i, 'Notebook')
    .replace(/files$/i, 'File')
    .replace(/boxes$/i, 'Box')
    .replace(/packets$/i, 'Packet')
    .replace(/items$/i, 'Item')
    .replace(/s$/i, '') // Generic plural removal as fallback
    // Capitalize first letter
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
    .trim();
}

/**
 * Parse a single item from natural language
 * Handles: "2 laptops 50000 each GST 18% discount 10%"
 */
function parseSingleItem(text: string): VoiceParsedItem | null {
  // Extract quantity
  // Pattern: "2 laptops", "two items", "1 phone"
  const qtyMatch = text.match(/^(\d+)\s+/i);
  const qty = qtyMatch ? parseInt(qtyMatch[1], 10) : 1;

  // Extract unit price
  // Pattern: "50000", "50k", "1 lakh", "1,20,000"
  // Look for: [number] (each|@|at|per)?
  const pricePattern = /(\d+(?:[.,]\d{2})?(?:\.\d+)?)\s*(?:(?:each|@|at|per|rs|₹)?)/i;
  const priceMatches = text.matchAll(/\d+(?:[.,]\d{2})?(?:\.\d+)?/g);
  
  let unitPrice: number | null = null;
  let descriptionParts: string[] = [];
  
  // Extract all potential prices and find the one that's likely the unit price
  const potentialPrices: { value: number; index: number; text: string }[] = [];
  
  for (const match of priceMatches) {
    const numStr = normalizeInput(match[0]);
    const num = parseFloat(numStr);
    if (num > 0) {
      potentialPrices.push({ value: num, index: match.index || 0, text: match[0] });
    }
  }

  // Get description - text between quantity and first number
  const firstNumberIndex = text.search(/\d+/);
  if (firstNumberIndex > 0) {
    const beforeFirstNumber = text.substring(qtyMatch ? qtyMatch[0].length : 0, firstNumberIndex);
    if (beforeFirstNumber.trim()) {
      descriptionParts.push(beforeFirstNumber.trim());
    }
  }

  // Pick the most likely unit price (usually after "each", "at", "@", or first large number)
  if (potentialPrices.length > 0) {
    // Prefer price that comes after "each", "at", "@"
    const eachMatch = text.match(/(?:each|at|@|per)\s*(\d+[.,\d]*)/i);
    if (eachMatch) {
      unitPrice = extractNumber(eachMatch[1]);
    } else {
      // Use first substantial number as unit price
      unitPrice = potentialPrices[0].value;
    }
  }

  // Extract GST percent
  // Pattern: "12%", "12 percent", "gst 18"
  const gstMatch = text.match(/(?:gst|tax)\s*(\d+(?:\.\d+)?)\s*%?/i);
  const gstPercent = gstMatch ? parseFloat(gstMatch[1]) : 18;

  // Extract discount percent
  // Pattern: "10%", "10 percent", "discount 10"
  const discountMatch = text.match(/(?:discount|disc)\s*(\d+(?:\.\d+)?)\s*%?/i);
  const discountPercent = discountMatch ? parseFloat(discountMatch[1]) : 0;

  // Build description from remaining text (remove numbers and special keywords)
  let description = text
    .replace(/\d+[.,\d]*\s*/g, '') // Remove all numbers
    .replace(/(?:each|@|at|per|gst|tax|discount|disc|percent|%)/gi, '') // Remove keywords
    .replace(/\s+/g, ' ') // Normalize spaces
    .trim();

  if (!description && descriptionParts.length > 0) {
    description = descriptionParts.join(' ');
  }

  if (!description) {
    description = 'Item';
  }

  description = cleanDescription(description);

  // Don't create item if we don't have at least description and price
  if (!description || unitPrice === null || unitPrice === 0) {
    return null;
  }

  // Calculate all values
  const subtotal = qty * unitPrice;
  const discountAmount = subtotal * (discountPercent / 100);
  const taxableAmount = subtotal - discountAmount;
  const gstAmount = taxableAmount * (gstPercent / 100);
  const total = taxableAmount + gstAmount;

  return {
    description,
    qty,
    unit_price: unitPrice,
    gst_percent: gstPercent,
    discount_percent: discountPercent,
    subtotal: Math.round(subtotal * 100) / 100,
    discount_amount: Math.round(discountAmount * 100) / 100,
    taxable_amount: Math.round(taxableAmount * 100) / 100,
    gst_amount: Math.round(gstAmount * 100) / 100,
    total: Math.round(total * 100) / 100,
  };
}

/**
 * Split input into separate items
 * Handles separators like "and", commas, periods
 */
function splitItems(text: string): string[] {
  // Split on "and" but preserve the text
  const items = text
    .split(/(?:and|,|;|\.|then)\s+/i)
    .map(item => item.trim())
    .filter(item => item.length > 0);

  return items;
}

/**
 * Parse complete voice command into structured invoice items
 * This is the main entry point for the voice parser
 */
export function parseVoiceItems(text: string): VoiceParsedItem[] {
  if (!text || typeof text !== 'string') {
    return [];
  }

  // Normalize the entire input first
  const normalized = text.trim();

  // Check if this is an "add" command
  const isAddCommand = /^\s*(?:add|create|insert|put)/i.test(normalized);
  let itemsText = normalized;
  if (isAddCommand) {
    itemsText = normalized.replace(/^\s*(?:add|create|insert|put)\s+/i, '');
  }

  // Split into individual items
  const itemTexts = splitItems(itemsText);

  // Parse each item
  const items: VoiceParsedItem[] = [];
  for (const itemText of itemTexts) {
    const parsed = parseSingleItem(itemText);
    if (parsed) {
      items.push(parsed);
    }
  }

  return items;
}

/**
 * Validate and repair a voice parsed item
 * Ensures all required fields are present and valid
 */
export function validateAndRepairItem(item: Partial<VoiceParsedItem>): VoiceParsedItem | null {
  if (!item.description) {
    return null;
  }

  const qty = Math.max(1, item.qty || 1);
  const unitPrice = item.unit_price || 0;
  const gstPercent = item.gst_percent ?? 18;
  const discountPercent = item.discount_percent || 0;

  if (unitPrice <= 0) {
    return null;
  }

  const subtotal = qty * unitPrice;
  const discountAmount = subtotal * (discountPercent / 100);
  const taxableAmount = subtotal - discountAmount;
  const gstAmount = taxableAmount * (gstPercent / 100);
  const total = taxableAmount + gstAmount;

  return {
    description: item.description,
    qty,
    unit_price: unitPrice,
    gst_percent: gstPercent,
    discount_percent: discountPercent,
    subtotal: Math.round(subtotal * 100) / 100,
    discount_amount: Math.round(discountAmount * 100) / 100,
    taxable_amount: Math.round(taxableAmount * 100) / 100,
    gst_amount: Math.round(gstAmount * 100) / 100,
    total: Math.round(total * 100) / 100,
  };
}

/**
 * Format parsed items as JSON
 */
export function formatItemsAsJSON(items: VoiceParsedItem[]): string {
  return JSON.stringify({ items }, null, 2);
}
