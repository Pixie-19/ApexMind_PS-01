import {
  Invoice,
  VoiceParsedCommand,
  VoiceParsedCommandSchema,
  VoiceParsedItem,
} from '../types/invoice';
import { calculateItemTotals } from './calculationEngine';
import { generateGSTIN, generateHSNCode } from './generateCodes';

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const GEMINI_MODEL = 'gemini-1.5-flash';

/**
 * Parse natural language voice/text command into a normalized command payload.
 */
export async function parseVoiceCommand(command: string, existingInvoice?: Partial<Invoice>): Promise<VoiceParsedCommand> {
  if (!API_KEY) {
    console.warn('VITE_GEMINI_API_KEY not set. Using mock parsing.');
    return mockParse(command);
  }

  const systemPrompt = `You are an invoice data extraction AI. Parse natural language commands into structured JSON for invoice actions. IMPORTANT: Return ONLY raw JSON, with NO markdown formatting, NO code blocks, NO explanations, and NO extra text.

Rules:
1. Determine the operation:
   - "append" for adding new items/details
   - "update" for correcting existing data
   - "remove" for deleting an item
2. Extract buyer/seller fields when mentioned.
3. Extract item fields when mentioned (description, qty, unit, unit_price, discount_percent, gst_percent, gst_type, hsn_code).
4. Parse Indian number formats: "1,20,000" = 120000, "50 lakhs" = 5000000.
5. Use IGST by default if GST type is not specified.
6. For update/remove operations, include a target_item_description when the user refers to an existing item by name.
7. Use remove_last_item=true when the user says things like "remove the last item".
8. Return ALL extracted fields - extract EXACTLY what user said, NOT defaults.
9. CRITICAL: Extract quantity and unit from natural speech patterns (e.g., "10 packets of chocolate" -> qty:10, description:"chocolate").
10. Parse ANY item name generically - don't limit to specific products, accept any product name spoken.
11. GST can be any value mentioned (0, 2, 5, 12, 18, etc.) - extract the specific number user said.
12. Price can be any amount - extract the specific price user mentioned, not examples.
13. Never use example values, defaults, or make up data - ONLY extract what was explicitly said.
14. HSN codes and GSTIN: If user doesn't explicitly provide HSN codes or GSTIN, omit them - they will be auto-generated based on item type and party name.

Return valid JSON matching this structure (replace ALL placeholders with user input):
{
  "operation": "append",
  "seller": { "name": "Company Name" },
  "buyer": { "name": "Company Name" },
  "items": [
    {
      "description": "Item Name",
      "qty": 1,
      "unit_price": 0,
      "discount_percent": 0,
      "gst_percent": 18,
      "gst_type": "IGST",
      "unit": "pcs",
      "hsn_code": "8471"
    }
  ],
  "target_item_description": "Item Name",
  "remove_last_item": false,
  "notes": "Any additional notes",
  "terms": "Payment terms"
}

Return ONLY the JSON object, nothing else.`;

  const userMessage = existingInvoice
    ? `User command: "${command}"\n\nExisting invoice: ${JSON.stringify(existingInvoice)}`
    : `User command: "${command}"`;

  try {
    console.log('[VoiceParser] Processing command:', command);
    
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${API_KEY}`,
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          system_instruction: {
            parts: [{ text: systemPrompt }],
          },
          contents: [{ parts: [{ text: userMessage }] }],
          generationConfig: {
            maxOutputTokens: 1024,
            temperature: 0.3,
          },
        }),
      }
    );

    if (!response.ok) {
      const error = await response.json();
      console.error('[VoiceParser] API Error:', response.status, error);
      return mockParse(command);
    }

    const data = await response.json();
    console.log('[VoiceParser] API Response:', JSON.stringify(data, null, 2));
    
    const content = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    if (!content) {
      console.warn('[VoiceParser] No content in API response');
      return mockParse(command);
    }

    console.log('[VoiceParser] Content extracted:', content);
    
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.warn('[VoiceParser] No JSON found in response:', content);
      return mockParse(command);
    }

    console.log('[VoiceParser] Parsed JSON:', jsonMatch[0]);
    const result = normalizeParseOutput(JSON.parse(jsonMatch[0]));
    console.log('[VoiceParser] Normalized result:', result);
    return result;
  } catch (error) {
    console.error('[VoiceParser] Exception:', error);
    return mockParse(command);
  }
}

function normalizeParseOutput(data: unknown): VoiceParsedCommand {
  const raw = typeof data === 'object' && data !== null ? data as Record<string, unknown> : {};

  const normalized = {
    operation: raw.operation === 'update' || raw.operation === 'remove' ? raw.operation : 'append',
    target_item_description: typeof raw.target_item_description === 'string' ? raw.target_item_description.trim() : undefined,
    target_item_index: raw.target_item_index !== undefined ? parseInt(String(raw.target_item_index), 10) || undefined : undefined,
    remove_last_item: raw.remove_last_item === true,
    seller: normalizeParty(raw.seller),
    buyer: normalizeParty(raw.buyer || (typeof raw.client === 'string' ? { name: raw.client } : undefined)),
    items: Array.isArray(raw.items)
      ? raw.items.map((item) => normalizeVoiceItem(item)).filter((item): item is VoiceParsedItem => item !== null)
      : [],
    notes: typeof raw.notes === 'string' ? raw.notes.trim() : undefined,
    terms: typeof raw.terms === 'string' ? raw.terms.trim() : undefined,
  };

  const validated = VoiceParsedCommandSchema.safeParse(normalized);
  if (!validated.success) {
    console.error('Voice command validation error:', validated.error.flatten());
    return {
      operation: 'append',
      items: normalized.items,
    };
  }

  return validated.data;
}

function normalizeParty(value: unknown): Record<string, string> | undefined {
  if (!value || typeof value !== 'object') {
    return undefined;
  }

  const source = value as Record<string, unknown>;
  const normalized = {
    name: typeof source.name === 'string' ? source.name.trim() : undefined,
    gstin: typeof source.gstin === 'string' ? source.gstin.trim() : generateGSTIN(typeof source.name === 'string' ? source.name : undefined),
    address: typeof source.address === 'string' ? source.address.trim() : undefined,
    email: typeof source.email === 'string' ? source.email.trim() : undefined,
    phone: typeof source.phone === 'string' ? source.phone.trim() : undefined,
  };

  return Object.values(normalized).some(Boolean) ? normalized : undefined;
}

function normalizeVoiceItem(item: unknown): VoiceParsedItem | null {
  if (!item || typeof item !== 'object') {
    return null;
  }

  const source = item as Record<string, unknown>;
  const description = typeof source.description === 'string'
    ? source.description.trim()
    : typeof source.name === 'string'
      ? source.name.trim()
      : undefined;

  const normalized = {
    description,
    qty: source.qty !== undefined ? Math.max(1, parseInt(String(source.qty), 10) || 1) : undefined,
    unit_price: source.unit_price !== undefined ? parseNumber(source.unit_price) : undefined,
    discount_percent: source.discount_percent !== undefined ? parseNumber(source.discount_percent) : undefined,
    gst_percent: source.gst_percent !== undefined ? parseNumber(source.gst_percent) : undefined,
    gst_type: source.gst_type === 'SGST' || source.gst_type === 'CGST'
      ? source.gst_type
      : source.gst_type === 'IGST'
        ? 'IGST'
        : undefined,
    unit: typeof source.unit === 'string' ? source.unit.trim() : undefined,
    hsn_code: typeof source.hsn_code === 'string' && source.hsn_code.trim()
      ? source.hsn_code.trim()
      : generateHSNCode(description),
  };

  if (!Object.values(normalized).some((value) => value !== undefined && value !== '')) {
    return null;
  }

  return normalized;
}

function parseNumber(value: unknown): number {
  if (typeof value === 'number') {
    return value;
  }

  if (typeof value !== 'string') {
    return 0;
  }

  const cleaned = value.replace(/[₹$€£]/g, '').replace(/,/g, '').trim();
  return parseFloat(cleaned) || 0;
}

function mockParse(command: string): VoiceParsedCommand {
  console.log('[MockParser] Fallback parsing:', command);
  
  if (/(remove|delete).*(last item|previous item)/i.test(command)) {
    return {
      operation: 'remove',
      remove_last_item: true,
      items: [],
    };
  }

  if (/(remove|delete)/i.test(command)) {
    const targetItem = command.match(/(?:remove|delete)\s+(.+?)(?:$|from|for)/i)?.[1]?.trim();
    return {
      operation: 'remove',
      target_item_description: targetItem,
      items: [],
    };
  }

  // Extract client/buyer name - multiple patterns
  let clientName = 'Client';
  const clientPatterns = [
    /for\s+([A-Za-z0-9\s&.,]+?)(?:\s+(?:with|at|gst|tax|%|₹)|\.|$)/i,
    /(?:to|bill to|invoice to)\s+([A-Za-z0-9\s&.,]+?)(?:\.|$)/i,
    /client\s+(?:is|:)?\s*([A-Za-z0-9\s&.,]+?)(?:\.|$)/i,
  ];
  for (const pattern of clientPatterns) {
    const match = command.match(pattern);
    if (match) {
      clientName = match[1].trim();
      break;
    }
  }

  // Extract quantity and item name together - handle "X [units] of [item]" pattern
  let qty = 1;
  let itemName = 'Item';
  
  // Comprehensive unit patterns - matches any item name after quantity
  const unitKeywords = 'packets?|units?|pcs?|pieces?|boxes?|cartons?|items?|cans?|bottles?|jars?|bags?|sets?|bundles?|packs?|trays?|rolls?|reams?|pairs?|dozens?';
  const qtyItemPattern = new RegExp(`(\\d+)\\s+(?:${unitKeywords})\\s+(?:of\\s+)?([A-Za-z0-9\\s&.,()'-]+?)(?:\\s+(?:of|at|@|for|price|₹|gst|tax|%|,|$))`, 'i');
  const qtyItemMatch = command.match(qtyItemPattern);
  
  if (qtyItemMatch) {
    qty = parseInt(qtyItemMatch[1], 10);
    itemName = qtyItemMatch[2].trim();
    console.log('[MockParser] Matched qty+item pattern:', { qty, itemName });
  } else {
    // Fallback: try to extract just the number if no unit keyword found
    const numberAtStart = command.match(/^(\d+)\s+/i);
    if (numberAtStart) {
      qty = parseInt(numberAtStart[1], 10);
      // Try to get item name after the number
      const afterNumber = command.substring(numberAtStart[0].length);
      const itemMatch = afterNumber.match(/^([A-Za-z0-9\s&.,()'-]+?)(?:\s+(?:of|at|@|for|price|₹|gst|tax|%|,|$))/);
      if (itemMatch) {
        itemName = itemMatch[1].trim();
      }
    }
  }

  // Extract unit price - improved patterns for "of X rupees" format
  let unitPrice = 0;
  const pricePatterns = [
    /of\s+(\d+)\s+(?:rupees?|rs|₹)/i,  // "of 10 rupees"
    /(?:at|@|price|cost|rate)\s+(?:rs|₹|rupees?)?\s*([0-9,]+)/i,
    /(?:for|each)\s+(?:rs|₹|rupees?)?\s*([0-9,]+)/i,
    /(?:rupees?|rs|₹)\s+([0-9,]+)/i,  // "rupees 100"
    /each\s+(?:costs?|is)\s+(?:rs|₹|rupees?)?\s*([0-9,]+)/i,
  ];
  for (const pattern of pricePatterns) {
    const match = command.match(pattern);
    if (match) {
      unitPrice = parseNumber(match[1]);
      if (unitPrice > 0) break;  // Stop if we found a valid price
    }
  }

  // Extract GST percentage - improved to handle "X% gst" format
  let gstPercent = 18;  // Default
  const gstMatch = command.match(/(\d+(?:\.\d+)?)\s*%?\s*(?:gst|tax|vat|igst|sgst|cgst)/i);
  if (gstMatch) {
    gstPercent = parseInt(gstMatch[1], 10);
    console.log('[MockParser] Found GST:', gstPercent);
  }

  // Extract discount percentage
  let discountPercent = 0;
  const discountMatch = command.match(/(\d+(?:\.\d+)?)\s*%?\s*(?:discount|off|reduction)/i);
  if (discountMatch) {
    discountPercent = parseInt(discountMatch[1], 10);
  }

  // Determine operation type
  const operation = /(change|update|edit|correct|actually|replace)/i.test(command) ? 'update' : 'append';

  // Calculate item totals
  const item = calculateItemTotals({
    description: itemName,
    qty,
    unit_price: unitPrice,
    discount_percent: discountPercent,
    gst_percent: gstPercent,
    gst_type: 'IGST',
    unit: 'pcs',
    hsn_code: generateHSNCode(itemName),
  }) as VoiceParsedItem;

  console.log('[MockParser] Final extracted:', { itemName, qty, unitPrice, gstPercent, discountPercent, clientName, operation, hsn: item.hsn_code });

  return {
    operation,
    buyer: { name: clientName, gstin: generateGSTIN(clientName) },
    items: [item],
    target_item_description: operation === 'update' ? itemName : undefined,
  };
}

export function generateConfirmationSummary(parsed: VoiceParsedCommand): string {
  if (parsed.operation === 'remove') {
    if (parsed.remove_last_item) {
      return 'Got it: remove the last line item?';
    }

    return parsed.target_item_description
      ? `Got it: remove ${parsed.target_item_description}?`
      : 'Got it: remove the selected item?';
  }

  const itemDescriptions = parsed.items.map((item) => {
    const qty = item.qty ?? 1;
    const description = item.description || 'item';
    const price = item.unit_price !== undefined
      ? ` @ ₹${item.unit_price.toLocaleString('en-IN', { minimumFractionDigits: 0 })}`
      : '';

    return `${qty} × ${description}${price}`;
  }).join(', ');

  const clientName = parsed.buyer?.name || 'Client';
  const gstInfo = parsed.items[0]?.gst_percent ? `, ${parsed.items[0].gst_percent}% GST` : '';
  const notesInfo = parsed.notes ? ', note added' : '';

  if (parsed.operation === 'update') {
    if (itemDescriptions) {
      return `Got it: update ${itemDescriptions}${gstInfo} for ${clientName}${notesInfo}?`;
    }

    return `Got it: update invoice details for ${clientName}${notesInfo}?`;
  }

  if (!itemDescriptions) {
    return `Got it: update invoice details for ${clientName}${notesInfo}?`;
  }

  return `Got it: add ${itemDescriptions}${gstInfo}, for ${clientName}${notesInfo}?`;
}
