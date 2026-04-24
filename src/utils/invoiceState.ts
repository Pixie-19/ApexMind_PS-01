import { Branding, Invoice, InvoiceItem, Party, VoiceParsedCommand, VoiceParsedItem } from '../types/invoice';
import {
  calculateInvoiceSummary,
  calculateItemTotals,
  generateInvoiceId,
  getFutureDate,
  INVOICE_DEFAULTS,
} from './calculationEngine';
import { generateGSTIN, generateHSNCode } from './generateCodes';

const DEFAULT_SELLER: Party = {
  name: 'InvoiceForge Solutions',
  gstin: '27AAAAA0000A1Z5',
  address: '123 Tech Park, Mumbai, Maharashtra',
  email: '',
  phone: '',
};

const DEFAULT_BUYER: Party = {
  name: 'Client',
  gstin: '',
  address: '',
  email: '',
  phone: '',
};

function createEmptyItem(): InvoiceItem {
  return normalizeInvoiceItem({
    description: 'Line Item',
    qty: 1,
    unit: INVOICE_DEFAULTS.ITEM_UNIT,
    unit_price: 0,
    discount_percent: INVOICE_DEFAULTS.DISCOUNT_PERCENT,
    gst_percent: INVOICE_DEFAULTS.GST_RATE,
    gst_type: INVOICE_DEFAULTS.GST_TYPE,
    hsn_code: '',
  });
}

function defaultBranding(sellerName: string): Branding {
  return {
    primary_color: INVOICE_DEFAULTS.PRIMARY_COLOR,
    secondary_color: INVOICE_DEFAULTS.SECONDARY_COLOR,
    logo_url: '',
    company_name: sellerName,
  };
}

export function createDefaultInvoice(profile?: { seller?: Partial<Party>; branding?: Partial<Branding> }): Invoice {
  const seller = normalizeParty({
    ...DEFAULT_SELLER,
    ...profile?.seller,
  }, DEFAULT_SELLER.name);

  const branding = normalizeBranding({
    ...defaultBranding(seller.name),
    ...profile?.branding,
  }, seller.name);

  const items = [createEmptyItem()];

  return {
    invoice_id: generateInvoiceId(),
    date: new Date().toISOString().split('T')[0],
    due_date: getFutureDate(INVOICE_DEFAULTS.DUE_DAYS),
    seller,
    buyer: normalizeParty(DEFAULT_BUYER, DEFAULT_BUYER.name),
    branding,
    items,
    summary: calculateInvoiceSummary(items),
    notes: 'Thank you for your business!',
    terms: INVOICE_DEFAULTS.PAYMENT_TERMS,
  };
}

export function createEmptyInvoice(): Invoice {
  const emptySeller = normalizeParty({
    name: '',
    gstin: '',
    address: '',
    email: '',
    phone: '',
  }, '');

  const emptyBuyer = normalizeParty({
    name: '',
    gstin: '',
    address: '',
    email: '',
    phone: '',
  }, '');

  const emptyBranding = normalizeBranding({
    primary_color: INVOICE_DEFAULTS.PRIMARY_COLOR,
    secondary_color: INVOICE_DEFAULTS.SECONDARY_COLOR,
    logo_url: '',
    company_name: '',
  }, '');

  const items: InvoiceItem[] = [];

  return {
    invoice_id: generateInvoiceId(),
    date: new Date().toISOString().split('T')[0],
    due_date: getFutureDate(INVOICE_DEFAULTS.DUE_DAYS),
    seller: emptySeller,
    buyer: emptyBuyer,
    branding: emptyBranding,
    items,
    summary: calculateInvoiceSummary(items),
    notes: '',
    terms: '',
  };
}

function isItemNormalized(item: Partial<InvoiceItem>): boolean {
  return typeof item.id === 'string'
    && typeof item.description === 'string'
    && typeof item.subtotal === 'number'
    && typeof item.total === 'number'
    && typeof item.taxable_amount === 'number';
}

export function normalizeInvoice(invoice: Partial<Invoice>, previousInvoice?: Invoice): Invoice {
  const previousSellerName = previousInvoice?.seller?.name?.trim();
  const seller = normalizeParty(invoice.seller, previousInvoice?.seller?.name || DEFAULT_SELLER.name);
  const buyer = normalizeParty(invoice.buyer, previousInvoice?.buyer?.name || DEFAULT_BUYER.name);
  const branding = normalizeBranding(invoice.branding, seller.name, previousSellerName, previousInvoice?.branding?.company_name);

  const items = invoice.items && invoice.items.length > 0
    ? invoice.items.map((item) =>
        isItemNormalized(item) ? (item as InvoiceItem) : normalizeInvoiceItem(item)
      )
    : [createEmptyItem()];

  return {
    invoice_id: invoice.invoice_id || previousInvoice?.invoice_id || generateInvoiceId(),
    date: invoice.date || previousInvoice?.date || new Date().toISOString().split('T')[0],
    due_date: invoice.due_date || previousInvoice?.due_date || getFutureDate(INVOICE_DEFAULTS.DUE_DAYS),
    seller,
    buyer,
    branding,
    items,
    summary: calculateInvoiceSummary(items),
    notes: invoice.notes ?? previousInvoice?.notes ?? 'Thank you for your business!',
    terms: invoice.terms !== undefined ? invoice.terms : previousInvoice?.terms ?? INVOICE_DEFAULTS.PAYMENT_TERMS,
  };
}

export function applyVoiceCommandToInvoice(invoice: Invoice, command: VoiceParsedCommand): Invoice {
  const seller = mergeParty(invoice.seller, command.seller);
  const buyer = mergeParty(invoice.buyer, command.buyer, invoice.buyer.name);
  let items = [...invoice.items];

  if (command.operation === 'remove') {
    if (command.remove_last_item) {
      items = items.slice(0, -1);
    } else {
      const removeIndex = findItemIndex(items, command);
      if (removeIndex >= 0) {
        items.splice(removeIndex, 1);
      }
    }
  } else if (command.operation === 'update') {
    if (command.items.length > 0) {
      const targetIndex = findItemIndex(items, command);

      if (targetIndex >= 0) {
        const [firstItem, ...restItems] = command.items;
        items[targetIndex] = normalizeInvoiceItem({
          ...items[targetIndex],
          ...sanitizeVoiceItem(firstItem),
        });

        if (restItems.length > 0) {
          items = items.concat(restItems.map((item) => normalizeInvoiceItem(sanitizeVoiceItem(item))));
        }
      } else {
        items = items.concat(command.items.map((item) => normalizeInvoiceItem(sanitizeVoiceItem(item))));
      }
    }
  } else if (command.items.length > 0) {
    items = items.concat(command.items.map((item) => normalizeInvoiceItem(sanitizeVoiceItem(item))));
  }

  const nextInvoice = normalizeInvoice({
    ...invoice,
    seller,
    buyer,
    items: items.length > 0 ? items : [createEmptyItem()],
    notes: command.notes !== undefined ? command.notes : invoice.notes,
    terms: command.terms !== undefined ? command.terms : invoice.terms,
  }, invoice);

  return nextInvoice;
}

export function createCustomerRecord(party: Party) {
  const idParts = [party.name, party.gstin, party.email].filter(Boolean).join('|');
  return {
    id: idParts.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-') || `customer-${Date.now()}`,
    name: party.name,
    buyer: normalizeParty(party, party.name),
    updated_at: new Date().toISOString(),
  };
}

export function normalizeInvoiceItem(item: Partial<InvoiceItem>): InvoiceItem {
  const description = item.description !== undefined ? item.description.trim() : 'Line Item';
  // Regenerate HSN code if it's the generic default (9999) or empty
  // This ensures each item gets the correct HSN based on its description
  const shouldRegenerateHSN = !item.hsn_code || item.hsn_code === '9999' || item.hsn_code === '';
  
  const calculated = calculateItemTotals({
    id: item.id || `item_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    description,
    hsn_code: shouldRegenerateHSN ? generateHSNCode(description) : item.hsn_code,
    qty: Number.isFinite(item.qty) ? Number(item.qty) : 1,
    unit: item.unit || INVOICE_DEFAULTS.ITEM_UNIT,
    unit_price: Number.isFinite(item.unit_price) ? Number(item.unit_price) : 0,
    discount_percent: Number.isFinite(item.discount_percent) ? Number(item.discount_percent) : INVOICE_DEFAULTS.DISCOUNT_PERCENT,
    gst_type: item.gst_type || INVOICE_DEFAULTS.GST_TYPE,
    gst_percent: Number.isFinite(item.gst_percent) ? Number(item.gst_percent) : INVOICE_DEFAULTS.GST_RATE,
    subtotal: item.subtotal,
    discount_amount: item.discount_amount,
    taxable_amount: item.taxable_amount,
    gst_amount: item.gst_amount,
    total: item.total,
  });

  return calculated as InvoiceItem;
}

function sanitizeVoiceItem(item: VoiceParsedItem): Partial<InvoiceItem> {
  return {
    description: item.description?.trim(),
    hsn_code: item.hsn_code,
    qty: item.qty,
    unit: item.unit,
    unit_price: item.unit_price,
    discount_percent: item.discount_percent,
    gst_type: item.gst_type,
    gst_percent: item.gst_percent,
  };
}

function normalizeParty(party: Partial<Party> | undefined, fallbackName: string): Party {
  // Only use fallback if name is undefined, not if it's an empty string
  const name = party?.name !== undefined ? party.name.trim() : fallbackName;
  return {
    name,
    gstin: party?.gstin !== undefined ? party.gstin.trim() : generateGSTIN(name),
    address: party?.address !== undefined ? party.address : '',
    email: party?.email !== undefined ? party.email : '',
    phone: party?.phone !== undefined ? party.phone : '',
  };
}

function mergeParty(current: Party, patch?: Partial<Party>, fallbackName?: string): Party {
  if (!patch) {
    return current;
  }

  return {
    name: patch.name?.trim() || current.name || fallbackName || 'Client',
    gstin: patch.gstin?.trim() || current.gstin || '',
    address: patch.address?.trim() || current.address || '',
    email: patch.email?.trim() || current.email || '',
    phone: patch.phone?.trim() || current.phone || '',
  };
}

function normalizeBranding(
  branding: Partial<Branding> | undefined,
  sellerName: string,
  previousSellerName?: string,
  previousCompanyName?: string,
): Branding {
  const nextCompanyName = branding?.company_name !== undefined ? branding.company_name.trim() : undefined;
  const shouldSyncCompanyName =
    !nextCompanyName ||
    (previousSellerName !== undefined && previousCompanyName === previousSellerName && nextCompanyName === previousCompanyName);

  return {
    primary_color: branding?.primary_color || INVOICE_DEFAULTS.PRIMARY_COLOR,
    secondary_color: branding?.secondary_color || INVOICE_DEFAULTS.SECONDARY_COLOR,
    logo_url: branding?.logo_url !== undefined ? branding.logo_url : '',
    company_name: shouldSyncCompanyName ? sellerName : nextCompanyName,
  };
}

function findItemIndex(items: InvoiceItem[], command: VoiceParsedCommand): number {
  if (command.target_item_index !== undefined) {
    const indexed = command.target_item_index - 1;
    if (indexed >= 0 && indexed < items.length) {
      return indexed;
    }
  }

  const targetDescription = command.target_item_description?.trim().toLowerCase()
    || command.items[0]?.description?.trim().toLowerCase();

  if (!targetDescription) {
    return -1;
  }

  return items.findIndex((item) => item.description.toLowerCase().includes(targetDescription));
}
