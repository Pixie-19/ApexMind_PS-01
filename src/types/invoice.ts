import { z } from 'zod';

export const InvoiceItemSchema = z.object({
  id: z.string().default(() => `item_${Date.now()}_${Math.random()}`),
  description: z.string(),
  hsn_code: z.string().optional(),
  qty: z.number().min(1),
  unit: z.string().default('pcs'),
  unit_price: z.number().min(0),
  discount_percent: z.number().min(0).max(100).default(0),
  gst_type: z.enum(['IGST', 'SGST', 'CGST']).default('IGST'),
  gst_percent: z.number().min(0).max(100).default(18),
  subtotal: z.number().default(0),
  discount_amount: z.number().default(0),
  taxable_amount: z.number().default(0),
  gst_amount: z.number().default(0),
  total: z.number().default(0),
});

export const PartySchema = z.object({
  name: z.string(),
  gstin: z.string().optional(),
  address: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
});

export const InvoiceSummarySchema = z.object({
  subtotal: z.number().default(0),
  total_discount: z.number().default(0),
  total_taxable: z.number().default(0),
  total_gst: z.number().default(0),
  grand_total: z.number().default(0),
  total_qty: z.number().default(0),
  amount_in_words: z.string().default('Zero Rupees Only'),
});

export const BrandingSchema = z.object({
  primary_color: z.string().default('#1D9E75'),
  secondary_color: z.string().default('#F0F4F8'),
  logo_url: z.union([z.string().url(), z.literal(''), z.null()]).default(''),
  company_name: z.string().optional(),
});

export const InvoiceSchema = z.object({
  invoice_id: z.string(),
  date: z.string(),
  due_date: z.string(),
  seller: PartySchema,
  buyer: PartySchema,
  branding: BrandingSchema,
  items: z.array(InvoiceItemSchema),
  summary: InvoiceSummarySchema,
  notes: z.string().optional(),
  terms: z.string().default('Payment due within 14 days.'),
});

export type InvoiceItem = z.infer<typeof InvoiceItemSchema>;
export type Party = z.infer<typeof PartySchema>;
export type InvoiceSummary = z.infer<typeof InvoiceSummarySchema>;
export type Branding = z.infer<typeof BrandingSchema>;
export type Invoice = z.infer<typeof InvoiceSchema>;

export const VoiceParsedItemSchema = InvoiceItemSchema.partial();

export const VoiceParsedCommandSchema = z.object({
  operation: z.enum(['append', 'update', 'remove']).default('append'),
  target_item_description: z.string().optional(),
  target_item_index: z.number().int().positive().optional(),
  remove_last_item: z.boolean().optional(),
  seller: PartySchema.partial().optional(),
  buyer: PartySchema.partial().optional(),
  items: z.array(VoiceParsedItemSchema).default([]),
  notes: z.string().optional(),
  terms: z.string().optional(),
});

export type VoiceParsedItem = z.infer<typeof VoiceParsedItemSchema>;
export type VoiceParsedCommand = z.infer<typeof VoiceParsedCommandSchema>;

export interface VoiceCommand {
  text: string;
  timestamp: number;
  parsed_data?: Partial<Invoice>;
}
