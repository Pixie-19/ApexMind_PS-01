import React, { useState } from 'react';
import { Invoice, InvoiceItem } from '../types/invoice';
import { calculateItemTotals, calculateInvoiceSummary } from '../utils/calculationEngine';
import '../css/invoice-editor.css';

interface InvoiceEditorProps {
  invoice: Invoice;
  onChange: (invoice: Invoice) => void;
}

export function InvoiceEditor({ invoice, onChange }: InvoiceEditorProps) {
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['seller', 'buyer', 'items']));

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
    const updated = { ...invoice };
    const keys = path.split('.');
    let current = updated;
    for (let i = 0; i < keys.length - 1; i++) {
      current = current[keys[i]];
    }
    current[keys[keys.length - 1]] = value;
    onChange(updated);
  };

  const updateItem = (index: number, updates: Partial<InvoiceItem>) => {
    const items = [...invoice.items];
    items[index] = {
      ...items[index],
      ...updates,
    };
    // Recalculate item totals
    items[index] = calculateItemTotals(items[index]) as InvoiceItem;
    const summary = calculateInvoiceSummary(items);

    onChange({
      ...invoice,
      items,
      summary,
    });
  };

  const addItem = () => {
    const newItem: InvoiceItem = {
      id: `item_${Date.now()}`,
      description: 'New Item',
      hsn_code: '',
      qty: 1,
      unit: 'pcs',
      unit_price: 0,
      discount_percent: 0,
      gst_type: 'IGST',
      gst_percent: 18,
      subtotal: 0,
      discount_amount: 0,
      taxable_amount: 0,
      gst_amount: 0,
      total: 0,
    };

    const items = [...invoice.items, newItem];
    const summary = calculateInvoiceSummary(items);

    onChange({
      ...invoice,
      items,
      summary,
    });
  };

  const removeItem = (index: number) => {
    const items = invoice.items.filter((_, i) => i !== index);
    const summary = calculateInvoiceSummary(items);

    onChange({
      ...invoice,
      items,
      summary,
    });
  };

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
                value={invoice.seller?.name || ''}
                onChange={(e) => updateField('seller.name', e.target.value)}
                placeholder="Your Company Name"
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>GSTIN</label>
                <input
                  type="text"
                  value={invoice.seller?.gstin || ''}
                  onChange={(e) => updateField('seller.gstin', e.target.value)}
                  placeholder="27AABCT1234H1Z0"
                />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  value={invoice.seller?.email || ''}
                  onChange={(e) => updateField('seller.email', e.target.value)}
                  placeholder="contact@company.com"
                />
              </div>
            </div>
            <div className="form-group">
              <label>Address</label>
              <textarea
                value={invoice.seller?.address || ''}
                onChange={(e) => updateField('seller.address', e.target.value)}
                placeholder="Office address"
                rows={3}
              />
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
              <label>Company Name</label>
              <input
                type="text"
                value={invoice.buyer?.name || ''}
                onChange={(e) => updateField('buyer.name', e.target.value)}
                placeholder="Client/Customer Name"
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>GSTIN</label>
                <input
                  type="text"
                  value={invoice.buyer?.gstin || ''}
                  onChange={(e) => updateField('buyer.gstin', e.target.value)}
                  placeholder="27AABCT1234H1Z0"
                />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  value={invoice.buyer?.email || ''}
                  onChange={(e) => updateField('buyer.email', e.target.value)}
                  placeholder="customer@company.com"
                />
              </div>
            </div>
            <div className="form-group">
              <label>Address</label>
              <textarea
                value={invoice.buyer?.address || ''}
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
            {invoice.items.map((item, index) => (
              <div key={item.id || index} className="item-card">
                <div className="item-header">
                  <span className="item-number">Item {index + 1}</span>
                  {invoice.items.length > 1 && (
                    <button className="btn-remove" onClick={() => removeItem(index)}>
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
                      onChange={(e) => updateItem(index, { description: e.target.value })}
                      placeholder="Item name or description"
                    />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>HSN Code</label>
                      <input
                        type="text"
                        value={item.hsn_code || ''}
                        onChange={(e) => updateItem(index, { hsn_code: e.target.value })}
                        placeholder="e.g., 8471"
                      />
                    </div>
                    <div className="form-group">
                      <label>Quantity</label>
                      <input
                        type="number"
                        value={item.qty}
                        onChange={(e) => updateItem(index, { qty: parseInt(e.target.value) || 1 })}
                        min="1"
                      />
                    </div>
                    <div className="form-group">
                      <label>Unit</label>
                      <select value={item.unit} onChange={(e) => updateItem(index, { unit: e.target.value })}>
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
                        onChange={(e) => updateItem(index, { unit_price: parseFloat(e.target.value) || 0 })}
                        min="0"
                        step="0.01"
                      />
                    </div>
                    <div className="form-group">
                      <label>Discount %</label>
                      <input
                        type="number"
                        value={item.discount_percent}
                        onChange={(e) => updateItem(index, { discount_percent: parseFloat(e.target.value) || 0 })}
                        min="0"
                        max="100"
                        step="0.5"
                      />
                    </div>
                    <div className="form-group">
                      <label>GST %</label>
                      <select value={item.gst_percent} onChange={(e) => updateItem(index, { gst_percent: parseFloat(e.target.value) })}>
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
            ))}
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
                value={invoice.notes || ''}
                onChange={(e) => updateField('notes', e.target.value)}
                placeholder="Special instructions, discounts, or notes"
                rows={3}
              />
            </div>
            <div className="form-group">
              <label>Terms & Conditions</label>
              <textarea
                value={invoice.terms || ''}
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
