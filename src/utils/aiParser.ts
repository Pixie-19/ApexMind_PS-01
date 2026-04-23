import { Invoice, InvoiceItem, InvoiceSchema } from '../types/invoice';
import { calculateItemTotals, calculateInvoiceSummary, generateInvoiceId, getFutureDate } from './calculationEngine';

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

/**
 * Parse natural language voice/text command into structured invoice data
 * Example: "Add 3 MacBook Pros at 1,20,000 each, 18% GST, 10% discount for Reliance Industries"
 */
export async function parseVoiceCommand(command: string, existingInvoice?: Partial<Invoice>): Promise<Partial<Invoice>> {
  if (!API_KEY) {
    console.warn('VITE_GEMINI_API_KEY not set. Using mock parsing.');
    return mockParse(command);
  }

  const systemPrompt = `You are an invoice data extraction AI. Parse natural language commands into structured JSON invoice data.

Rules:
1. Extract client/buyer name
2. Extract items (name, quantity, unit price)
3. Parse Indian number formats: "1,20,000" = 120000
4. Extract GST percentage (default 18% if not specified, use IGST for inter-state)
5. Extract discount percentage if mentioned
6. For additive commands ("Also add..."), merge with existing items
7. For corrections ("Actually, change..."), update specified fields
8. Calculate all totals using these formulas:
   - Subtotal = qty × unit_price
   - Discount = subtotal × (discount_percent / 100)
   - Taxable = subtotal - discount
   - GST = taxable × (gst_percent / 100)
   - Total = taxable + GST

Return valid JSON matching this structure:
{
  "buyer": { "name": "Company Name" },
  "items": [
    {
      "description": "Item Name",
      "qty": 1,
      "unit_price": 0,
      "discount_percent": 0,
      "gst_percent": 18,
      "gst_type": "IGST"
    }
  ],
  "notes": "Any additional notes"
}

For corrections or additions, preserve existing items and add/modify as needed.
Return ONLY valid JSON, no other text.`;

  const userMessage = existingInvoice
    ? `User command: "${command}"\n\nExisting invoice items: ${JSON.stringify(existingInvoice.items || [])}`
    : `User command: "${command}"`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${API_KEY}`,
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          system_instruction: {
            parts: {
              text: systemPrompt,
            },
          },
          contents: {
            parts: {
              text: userMessage,
            },
          },
          generationConfig: {
            maxOutputTokens: 1024,
            temperature: 0.7,
          },
        }),
      }
    );

    if (!response.ok) {
      const error = await response.json();
      console.error('Gemini API error:', error);
      return mockParse(command);
    }

    const data = await response.json();
    const content = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

    // Extract JSON from response (in case Gemini adds extra text)
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.warn('No JSON found in response:', content);
      return mockParse(command);
    }

    const parsed = JSON.parse(jsonMatch[0]);
    return normalizeParseOutput(parsed);
  } catch (error) {
    console.error('Parse error:', error);
    return mockParse(command);
  }
}

/**
 * Normalize and calculate parsed invoice data
 */
function normalizeParseOutput(data: any): Partial<Invoice> {
  const items: InvoiceItem[] = (data.items || []).map((item: any) => {
    const normalized = {
      description: item.description || item.name || 'Item',
      qty: parseInt(item.qty) || 1,
      unit_price: parseNumber(item.unit_price) || 0,
      discount_percent: parseNumber(item.discount_percent) || 0,
      gst_percent: parseNumber(item.gst_percent) || 18,
      gst_type: item.gst_type || 'IGST',
      unit: item.unit || 'pcs',
      hsn_code: item.hsn_code || '',
    };
    return calculateItemTotals(normalized) as InvoiceItem;
  });

  const summary = calculateInvoiceSummary(items);

  return {
    buyer: {
      name: data.buyer?.name || data.client || '',
    },
    items,
    summary,
    notes: data.notes || '',
  };
}

/**
 * Parse number handling Indian formats and currency symbols
 */
function parseNumber(value: any): number {
  if (typeof value === 'number') return value;
  if (typeof value !== 'string') return 0;

  // Remove currency symbols and commas
  const cleaned = value.replace(/[₹$€£]/g, '').replace(/,/g, '').trim();
  return parseFloat(cleaned) || 0;
}

/**
 * Mock parser for demo/offline mode
 */
function mockParse(command: string): Partial<Invoice> {
  // Very basic extraction for demo
  const clientMatch = command.match(/for\s+([A-Za-z0-9\s&]+?)(?:\.|$)/i);
  const clientName = clientMatch?.[1]?.trim() || 'Client';

  const qtyMatch = command.match(/(\d+)\s+(?:items?|(?:MacBook|iPhone|iPad|laptop|phone|device))/i);
  const qty = parseInt(qtyMatch?.[1] || '1');

  const priceMatch = command.match(/(?:at|price|cost)\s+([₹\d,]+)/i);
  const priceStr = priceMatch?.[1] || '10000';
  const unitPrice = parseNumber(priceStr);

  const gstMatch = command.match(/(\d+)%?\s+(?:gst|tax)/i);
  const gstPercent = parseInt(gstMatch?.[1] || '18');

  const discountMatch = command.match(/(\d+)%?\s+discount/i);
  const discountPercent = parseInt(discountMatch?.[1] || '0');

  const itemName = command.match(/add\s+([A-Za-z0-9\s]+?)\s+(?:at|for|price)/i)?.[1]?.trim() || 'Item';

  const item = calculateItemTotals({
    description: itemName,
    qty,
    unit_price: unitPrice,
    discount_percent: discountPercent,
    gst_percent: gstPercent,
    gst_type: 'IGST',
    unit: 'pcs',
  }) as InvoiceItem;

  return {
    buyer: { name: clientName },
    items: [item],
  };
}

/**
 * Generate confirmation summary for voice commands
 * Example: "Got it: 3 MacBook Pros, ₹1,20,000 each, 18% GST, Reliance Industries. Add?"
 */
export function generateConfirmationSummary(parsed: Partial<Invoice>): string {
  if (!parsed.items || parsed.items.length === 0) {
    return 'No items found. Please try again.';
  }

  const itemDescriptions = parsed.items.map((item) => {
    const price = item.unit_price.toLocaleString('en-IN', { minimumFractionDigits: 0 });
    return `${item.qty} × ${item.description} @ ₹${price}`;
  }).join(', ');

  const clientName = parsed.buyer?.name || 'Client';
  const gstInfo = parsed.items[0]?.gst_percent ? `, ${parsed.items[0].gst_percent}% GST` : '';

  return `Got it: ${itemDescriptions}${gstInfo}, for ${clientName}. Add?`;
}
