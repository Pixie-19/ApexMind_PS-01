import React, { useState } from 'react';
import { Invoice, InvoiceItem } from '../types/invoice';
import { Customer, customerToParty } from '../utils/customerManager';
import { calculateInvoiceSummary } from '../utils/calculationEngine';
import { generateGSTIN } from '../utils/generateCodes';
import { normalizeInvoiceItem } from '../utils/invoiceState';
import { CustomerDropdown } from './CustomerDropdown';
import '../css/invoice-editor.css';

interface InvoiceEditorProps {
  invoice: Invoice;
  onChange: (invoice: Invoice) => void;
}

export function InvoiceEditor({ invoice, onChange }: InvoiceEditorProps) {
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['seller', 'buyer', 'items']));
  const [itemSearch, setItemSearch] = useState('');
  const [activeItemId, setActiveItemId] = useState<string | null>(invoice.items[0]?.id || null);

  React.useEffect(() => {
    if (!invoice.items.some((item) => item.id === activeItemId)) {
      setActiveItemId(invoice.items[0]?.id || null);
    }
  }, [activeItemId, invoice.items]);

  const toggleSection = (section: string) => {
    const newSet = new Set(expandedSections);
    if (newSet.has(section)) {
      newSet.delete(section);
    } else {
      newSet.add(section);
    }
    setExpandedSections(newSet);
  };

  const updateField = (path: string, value: any) => {
    const keys = path.split('.');

    let updated: Invoice;
    if (keys.length === 1) {
      updated = { ...invoice, [keys[0]]: value };
    } else if (keys.length === 2) {
      const [section, field] = keys;
      updated = { ...invoice, [section]: { ...(invoice as any)[section], [field]: value } };
    } else {
      const cloned = structuredClone(invoice);
      let current: any = cloned;
      for (let i = 0; i < keys.length - 1; i++) {
        current = current[keys[i]];
      }
      current[keys[keys.length - 1]] = value;
      updated = cloned;
    }

    // Auto-generate GSTIN when seller name changes
    if (path === 'seller.name' && value.trim()) {
      updated.seller = {
        ...updated.seller,
        gstin: generateGSTIN(value),
      };
      // Also update branding company name
      if (!updated.branding.company_name || updated.branding.company_name === invoice.seller.name) {
        updated.branding = { ...updated.branding, company_name: value };
      }
    }

    // Auto-generate GSTIN when buyer name changes
    if (path === 'buyer.name' && value.trim()) {
      updated.buyer = {
        ...updated.buyer,
        gstin: generateGSTIN(value),
      };
    }

    onChange(updated);
  };

  const handleSelectCustomer = (customer: Customer) => {
    const partyData = customerToParty(customer);
    updateField('buyer', partyData);
  };

  const updateItem = (index: number, updates: Partial<InvoiceItem>) => {
    const items = [...invoice.items];
    items[index] = normalizeInvoiceItem({
      ...items[index],
      ...updates,
    });
    const summary = calculateInvoiceSummary(items);

    onChange({
      ...invoice,
      items,
      summary,
    });
  };

  const addItem = () => {
    const newItem: InvoiceItem = normalizeInvoiceItem({
      id: `item_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      description: `Line Item ${invoice.items.length + 1}`,
      hsn_code: '',
      qty: 1,
      unit: 'pcs',
      unit_price: 0,
      discount_percent: 0,
      gst_type: 'IGST',
      gst_percent: 18,
    });

    const items = [...invoice.items, newItem];
    const summary = calculateInvoiceSummary(items);

    setActiveItemId(newItem.id);

    onChange({
      ...invoice,
      items,
      summary,
    });
  };

  const removeItem = (index: number) => {
    const items = invoice.items.filter((_, i) => i !== index);
    const summary = calculateInvoiceSummary(items);

    if (items.length > 0) {
      setActiveItemId(items[Math.min(index, items.length - 1)].id);
    }

    onChange({
      ...invoice,
      items,
      summary,
    });
  };

  const filteredItems = invoice.items.filter((item) => {
    if (!itemSearch.trim()) {
      return true;
    }

    const query = itemSearch.trim().toLowerCase();
    return item.description.toLowerCase().includes(query) || (item.hsn_code || '').toLowerCase().includes(query);
  });

  const largeItemCount = invoice.items.length >= 25;

  return (
    <div className="invoice-editor">
      <div className="editor-header">
        <h2>Invoice Editor</h2>
        <p className="subtitle">Edit invoice details in real-time. Preview updates instantly.</p>
      </div>

      {/* Seller Section */}
      <section className="editor-section">
        <div className="section-header" onClick={() => toggleSection('seller')}>
          <h3>From (Seller)</h3>
          <span className={`toggle ${expandedSections.has('seller') ? 'open' : ''}`}>▼</span>
        </div>
        {expandedSections.has('seller') && (
          <div className="section-content">
            <div className="form-group">
              <label>Company Name</label>
              <input
                type="text"
                value={invoice.seller?.name !== undefined ? invoice.seller.name : ''}
                onChange={(e) => updateField('seller.name', e.target.value)}
                placeholder="Your Company Name"
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>GSTIN</label>
                <input
                  type="text"
                  value={invoice.seller?.gstin !== undefined ? invoice.seller.gstin : ''}
                  onChange={(e) => updateField('seller.gstin', e.target.value)}
                  placeholder="27AABCT1234H1Z0"
                />
              </div>
              <div className="form-group">
                <label>Phone</label>
                <input
                  type="tel"
                  value={invoice.seller?.phone !== undefined ? invoice.seller.phone : ''}
                  onChange={(e) => updateField('seller.phone', e.target.value)}
                  placeholder="+91 98765 43210"
                />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  value={invoice.seller?.email !== undefined ? invoice.seller.email : ''}
                  onChange={(e) => updateField('seller.email', e.target.value)}
                  placeholder="contact@company.com"
                />
              </div>
            </div>
            <div className="form-group">
              <label>Address</label>
              <textarea
                value={invoice.seller?.address !== undefined ? invoice.seller.address : ''}
                onChange={(e) => updateField('seller.address', e.target.value)}
                placeholder="Office address"
                rows={3}
              />
            </div>
          </div>
        )}
      </section>

      <section className="editor-section">
        <div className="section-header" onClick={() => toggleSection('branding')}>
          <h3>Branding & Profile</h3>
          <span className={`toggle ${expandedSections.has('branding') ? 'open' : ''}`}>▼</span>
        </div>
        {expandedSections.has('branding') && (
          <div className="section-content">
            <div className="form-group">
              <label>Invoice Header Name</label>
              <input
                type="text"
                value={invoice.branding?.company_name !== undefined ? invoice.branding.company_name : ''}
                onChange={(e) => updateField('branding.company_name', e.target.value)}
                placeholder="Displayed at top of invoice"
              />
            </div>
            <div className="form-group">
              <label>Logo URL</label>
              <input
                type="url"
                value={invoice.branding?.logo_url !== undefined ? invoice.branding.logo_url : ''}
                onChange={(e) => updateField('branding.logo_url', e.target.value)}
                placeholder="https://example.com/logo.png"
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Primary Color</label>
                <input
                  type="color"
                  value={invoice.branding?.primary_color || '#1D9E75'}
                  onChange={(e) => updateField('branding.primary_color', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>Secondary Color</label>
                <input
                  type="color"
                  value={invoice.branding?.secondary_color || '#F0F4F8'}
                  onChange={(e) => updateField('branding.secondary_color', e.target.value)}
                />
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Buyer Section */}
      <section className="editor-section">
        <div className="section-header" onClick={() => toggleSection('buyer')}>
          <h3>To (Buyer)</h3>
          <span className={`toggle ${expandedSections.has('buyer') ? 'open' : ''}`}>▼</span>
        </div>
        {expandedSections.has('buyer') && (
          <div className="section-content">
            <div className="form-group">
              <label>Load from Saved Customers</label>
              <CustomerDropdown
                onSelect={handleSelectCustomer}
                currentValue={invoice.buyer?.name}
              />
            </div>

            <div className="form-group">
              <label>Company Name</label>
              <input
                type="text"
                value={invoice.buyer?.name !== undefined ? invoice.buyer.name : ''}
                onChange={(e) => updateField('buyer.name', e.target.value)}
                placeholder="Client/Customer Name"
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>GSTIN</label>
                <input
                  type="text"
                  value={invoice.buyer?.gstin !== undefined ? invoice.buyer.gstin : ''}
                  onChange={(e) => updateField('buyer.gstin', e.target.value)}
                  placeholder="27AABCT1234H1Z0"
                />
              </div>
              <div className="form-group">
                <label>Phone</label>
                <input
                  type="tel"
                  value={invoice.buyer?.phone !== undefined ? invoice.buyer.phone : ''}
                  onChange={(e) => updateField('buyer.phone', e.target.value)}
                  placeholder="+91 98765 43210"
                />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  value={invoice.buyer?.email !== undefined ? invoice.buyer.email : ''}
                  onChange={(e) => updateField('buyer.email', e.target.value)}
                  placeholder="customer@company.com"
                />
              </div>
            </div>
            <div className="form-group">
              <label>Address</label>
              <textarea
                value={invoice.buyer?.address !== undefined ? invoice.buyer.address : ''}
                onChange={(e) => updateField('buyer.address', e.target.value)}
                placeholder="Delivery address"
                rows={3}
              />
            </div>
          </div>
        )}
      </section>

      {/* Items Section */}
      <section className="editor-section">
        <div className="section-header" onClick={() => toggleSection('items')}>
          <h3>Line Items ({invoice.items.length})</h3>
          <span className={`toggle ${expandedSections.has('items') ? 'open' : ''}`}>▼</span>
        </div>
        {expandedSections.has('items') && (
          <div className="section-content">
            <div className="items-toolbar">
              <input
                type="search"
                value={itemSearch}
                onChange={(e) => setItemSearch(e.target.value)}
                className="items-search"
                placeholder="Search items or HSN code"
              />
              {largeItemCount && <span className="items-hint">Large invoice mode active for {invoice.items.length} items</span>}
            </div>

            <div className="items-list-shell">
              <div className="items-list-sidebar">
                {filteredItems.map((item, index) => {
                  const absoluteIndex = invoice.items.findIndex((candidate) => candidate.id === item.id);

                  return (
                    <button
                      type="button"
                      key={item.id || index}
                      className={`item-list-button ${activeItemId === item.id ? 'active' : ''}`}
                      onClick={() => setActiveItemId(item.id)}
                    >
                      <span className="item-list-title">{item.description}</span>
                      <span className="item-list-meta">#{absoluteIndex + 1} • {item.qty} {item.unit} • ₹{item.total.toLocaleString('en-IN')}</span>
                    </button>
                  );
                })}
              </div>

              <div className="items-list-editor">
                {filteredItems.length === 0 && (
                  <div className="empty-items-state">No items match your search.</div>
                )}

                {filteredItems.map((item, index) => {
                  const absoluteIndex = invoice.items.findIndex((candidate) => candidate.id === item.id);
                  const isActiveItem = filteredItems.length === 1 || activeItemId === item.id;

                  if (!isActiveItem) {
                    return null;
                  }

                  return (
                    <div key={item.id || index} className="item-card">
                      <div className="item-header">
                        <span className="item-number">Item {absoluteIndex + 1}</span>
                        {invoice.items.length > 1 && (
                          <button className="btn-remove" onClick={() => removeItem(absoluteIndex)}>
                            ✕
                          </button>
                        )}
                      </div>
                      <div className="item-fields">
                        <div className="form-group full">
                          <label>Description</label>
                          <input
                            type="text"
                            value={item.description}
                            onChange={(e) => updateItem(absoluteIndex, { description: e.target.value })}
                            placeholder="Item name or description"
                          />
                        </div>
                        <div className="form-row">
                          <div className="form-group">
                            <label>HSN Code</label>
                            <input
                              type="text"
                              value={item.hsn_code || ''}
                              onChange={(e) => updateItem(absoluteIndex, { hsn_code: e.target.value })}
                              placeholder="e.g., 8471"
                            />
                          </div>
                          <div className="form-group">
                            <label>Quantity</label>
                            <input
                              type="number"
                              value={item.qty}
                              onChange={(e) => updateItem(absoluteIndex, { qty: parseInt(e.target.value, 10) || 1 })}
                              min="1"
                            />
                          </div>
                          <div className="form-group">
                            <label>Unit</label>
                            <select value={item.unit} onChange={(e) => updateItem(absoluteIndex, { unit: e.target.value })}>
                              <option>pcs</option>
                              <option>box</option>
                              <option>kg</option>
                              <option>ltr</option>
                              <option>hrs</option>
                            </select>
                          </div>
                        </div>
                        <div className="form-row">
                          <div className="form-group">
                            <label>Unit Price (₹)</label>
                            <input
                              type="number"
                              value={item.unit_price}
                              onChange={(e) => updateItem(absoluteIndex, { unit_price: parseFloat(e.target.value) || 0 })}
                              min="0"
                              step="0.01"
                            />
                          </div>
                          <div className="form-group">
                            <label>Discount %</label>
                            <input
                              type="number"
                              value={item.discount_percent}
                              onChange={(e) => updateItem(absoluteIndex, { discount_percent: parseFloat(e.target.value) || 0 })}
                              min="0"
                              max="100"
                              step="0.5"
                            />
                          </div>
                          <div className="form-group">
                            <label>GST %</label>
                            <select value={item.gst_percent} onChange={(e) => updateItem(absoluteIndex, { gst_percent: parseFloat(e.target.value) })}>
                              <option value="0">0%</option>
                              <option value="5">5%</option>
                              <option value="12">12%</option>
                              <option value="18">18%</option>
                              <option value="28">28%</option>
                            </select>
                          </div>
                        </div>
                        <div className="item-totals">
                          <div className="total-item">
                            <span>Subtotal:</span>
                            <span className="amount">₹ {item.subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                          </div>
                          <div className="total-item">
                            <span>Discount:</span>
                            <span className="amount negative">−₹ {item.discount_amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                          </div>
                          <div className="total-item">
                            <span>Taxable:</span>
                            <span className="amount">₹ {item.taxable_amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                          </div>
                          <div className="total-item gst">
                            <span>GST:</span>
                            <span className="amount">₹ {item.gst_amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                          </div>
                          <div className="total-item total">
                            <span>Total:</span>
                            <span className="amount">₹ {item.total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <button className="btn-add-item" onClick={addItem}>
              + Add Item
            </button>
          </div>
        )}
      </section>

      {/* Notes & Terms */}
      <section className="editor-section">
        <div className="section-header" onClick={() => toggleSection('notes')}>
          <h3>Notes & Terms</h3>
          <span className={`toggle ${expandedSections.has('notes') ? 'open' : ''}`}>▼</span>
        </div>
        {expandedSections.has('notes') && (
          <div className="section-content">
            <div className="form-group">
              <label>Additional Notes</label>
              <textarea
                value={invoice.notes !== undefined ? invoice.notes : ''}
                onChange={(e) => updateField('notes', e.target.value)}
                placeholder="Special instructions, discounts, or notes"
                rows={3}
              />
            </div>
            <div className="form-group">
              <label>Terms & Conditions</label>
              <textarea
                value={invoice.terms !== undefined ? invoice.terms : ''}
                onChange={(e) => updateField('terms', e.target.value)}
                placeholder="Payment terms and conditions"
                rows={3}
              />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
