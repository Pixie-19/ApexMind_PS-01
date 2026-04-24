import { Party, Invoice } from '../types/invoice';

export interface Customer {
  id: string;
  name: string;
  gstin: string;
  phone: string;
  email: string;
  address: string;
  totalInvoices: number;
  totalRevenue: number;
  lastUsed: string; // ISO date
  createdAt: string; // ISO date
  tags?: string[];
}

const STORAGE_KEY = 'invoiceforge/customers-db';

/**
 * Get all customers from localStorage
 */
export function getCustomers(): Customer[] {
  if (typeof window === 'undefined') return [];
  
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    console.error('[CustomerManager] Failed to read customers');
    return [];
  }
}

/**
 * Save all customers to localStorage
 */
function saveCustomers(customers: Customer[]): void {
  if (typeof window === 'undefined') return;
  
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(customers));
  } catch {
    console.error('[CustomerManager] Failed to save customers');
  }
}

/**
 * Create a unique ID for customer (GSTIN or email or name-based)
 */
function generateCustomerId(party: Party): string {
  if (party.gstin?.trim()) {
    return party.gstin.toLowerCase();
  }
  if (party.email?.trim()) {
    return party.email.toLowerCase();
  }
  return party.name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `customer-${Date.now()}`;
}

/**
 * Create or update a customer from a Party object
 */
export function upsertCustomer(party: Party, totalInvoices?: number, totalRevenue?: number): Customer {
  const customers = getCustomers();
  const customerId = generateCustomerId(party);
  
  const existingIndex = customers.findIndex(c => c.id === customerId);
  
  const now = new Date().toISOString();
  
  if (existingIndex >= 0) {
    // Update existing customer
    const updated = {
      ...customers[existingIndex],
      name: party.name || customers[existingIndex].name,
      gstin: party.gstin || customers[existingIndex].gstin,
      phone: party.phone || customers[existingIndex].phone,
      email: party.email || customers[existingIndex].email,
      address: party.address || customers[existingIndex].address,
      lastUsed: now,
      totalInvoices: totalInvoices !== undefined ? totalInvoices : customers[existingIndex].totalInvoices + 1,
      totalRevenue: totalRevenue !== undefined ? totalRevenue : customers[existingIndex].totalRevenue,
    };
    customers[existingIndex] = updated;
  } else {
    // Create new customer
    const newCustomer: Customer = {
      id: customerId,
      name: party.name || '',
      gstin: party.gstin || '',
      phone: party.phone || '',
      email: party.email || '',
      address: party.address || '',
      totalInvoices: totalInvoices || 1,
      totalRevenue: totalRevenue || 0,
      lastUsed: now,
      createdAt: now,
    };
    customers.push(newCustomer);
  }
  
  saveCustomers(customers);
  return existingIndex >= 0 ? customers[existingIndex] : customers[customers.length - 1];
}

/**
 * Get a customer by ID
 */
export function getCustomerById(id: string): Customer | null {
  const customers = getCustomers();
  return customers.find(c => c.id === id) || null;
}

/**
 * Delete a customer by ID
 */
export function deleteCustomer(id: string): boolean {
  const customers = getCustomers();
  const filtered = customers.filter(c => c.id !== id);
  
  if (filtered.length === customers.length) {
    return false; // Not found
  }
  
  saveCustomers(filtered);
  return true;
}

/**
 * Update customer details
 */
export function updateCustomer(id: string, updates: Partial<Customer>): Customer | null {
  const customers = getCustomers();
  const index = customers.findIndex(c => c.id === id);
  
  if (index < 0) {
    return null;
  }
  
  const updated = {
    ...customers[index],
    ...updates,
    id: customers[index].id, // Don't allow ID changes
    createdAt: customers[index].createdAt, // Don't allow creation date changes
  };
  
  customers[index] = updated;
  saveCustomers(customers);
  return updated;
}

/**
 * Search customers by name, GSTIN, or email (fuzzy matching)
 */
export function searchCustomers(query: string): Customer[] {
  const customers = getCustomers();
  const lowerQuery = query.toLowerCase().trim();
  
  if (!lowerQuery) {
    return customers.sort((a, b) => 
      new Date(b.lastUsed).getTime() - new Date(a.lastUsed).getTime()
    );
  }
  
  return customers
    .filter(c => {
      const searchableText = [c.name, c.gstin, c.email, c.phone]
        .join(' ')
        .toLowerCase();
      
      // Check if any word in query matches
      return lowerQuery.split(/\s+/).every(word => searchableText.includes(word));
    })
    .sort((a, b) => {
      // Sort by relevance: exact name match > other matches
      const aNameMatch = a.name.toLowerCase().includes(lowerQuery);
      const bNameMatch = b.name.toLowerCase().includes(lowerQuery);
      
      if (aNameMatch && !bNameMatch) return -1;
      if (!aNameMatch && bNameMatch) return 1;
      
      // Then by recency
      return new Date(b.lastUsed).getTime() - new Date(a.lastUsed).getTime();
    });
}

/**
 * Fuzzy match a customer name against saved customers
 * Used for voice command matching
 */
export function fuzzyMatchCustomer(input: string): Customer | null {
  const customers = getCustomers();
  const lowerInput = input.toLowerCase().trim();
  
  // Exact match (case-insensitive)
  let match = customers.find(c => c.name.toLowerCase() === lowerInput);
  if (match) return match;
  
  // Partial match - check if customer name contains input
  match = customers.find(c => c.name.toLowerCase().includes(lowerInput));
  if (match) return match;
  
  // Reverse - check if input contains customer name
  match = customers.find(c => lowerInput.includes(c.name.toLowerCase()));
  if (match) return match;
  
  // Levenshtein-like: check word overlap
  const inputWords = lowerInput.split(/\s+/);
  const customersByWordMatch = customers
    .map(c => ({
      customer: c,
      matchCount: inputWords.filter(word => c.name.toLowerCase().includes(word)).length,
    }))
    .filter(m => m.matchCount > 0)
    .sort((a, b) => b.matchCount - a.matchCount);
  
  return customersByWordMatch.length > 0 ? customersByWordMatch[0].customer : null;
}

/**
 * Get top customers by invoice count
 */
export function getTopCustomers(limit: number = 5): Customer[] {
  const customers = getCustomers();
  return customers
    .sort((a, b) => b.totalInvoices - a.totalInvoices)
    .slice(0, limit);
}

/**
 * Get customers sorted by recency
 */
export function getRecentCustomers(limit: number = 10): Customer[] {
  const customers = getCustomers();
  return customers
    .sort((a, b) => new Date(b.lastUsed).getTime() - new Date(a.lastUsed).getTime())
    .slice(0, limit);
}

/**
 * Calculate customer stats from invoices
 */
export function recalculateCustomerStats(
  customerId: string,
  invoices: Invoice[]
): { totalInvoices: number; totalRevenue: number } {
  const customerInvoices = invoices.filter(inv => {
    const custId = generateCustomerId(inv.buyer);
    return custId === customerId;
  });
  
  const totalRevenue = customerInvoices.reduce((sum, inv) => sum + inv.summary.grand_total, 0);
  
  return {
    totalInvoices: customerInvoices.length,
    totalRevenue,
  };
}

/**
 * Convert Customer to Party
 */
export function customerToParty(customer: Customer): Party {
  return {
    name: customer.name,
    gstin: customer.gstin,
    phone: customer.phone,
    email: customer.email,
    address: customer.address,
  };
}

/**
 * Migrate old customer records to new format
 */
export function migrateOldCustomerRecords(oldRecords: Array<{ id: string; name: string; buyer: Party; updated_at: string }>): void {
  const customers = getCustomers();
  
  oldRecords.forEach(oldRecord => {
    const existingIndex = customers.findIndex(c => c.id === oldRecord.id);
    
    if (existingIndex < 0) {
      // Only migrate if not already present
      const newCustomer: Customer = {
        id: oldRecord.id,
        name: oldRecord.buyer.name || oldRecord.name,
        gstin: oldRecord.buyer.gstin || '',
        phone: oldRecord.buyer.phone || '',
        email: oldRecord.buyer.email || '',
        address: oldRecord.buyer.address || '',
        totalInvoices: 1,
        totalRevenue: 0,
        lastUsed: oldRecord.updated_at,
        createdAt: oldRecord.updated_at,
      };
      customers.push(newCustomer);
    }
  });
  
  saveCustomers(customers);
}
