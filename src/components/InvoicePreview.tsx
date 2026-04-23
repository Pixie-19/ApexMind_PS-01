import React from 'react';
import { Invoice } from '../types/invoice';
import { formatCurrency, formatDate } from '../utils/calculationEngine';
import '../css/invoice-preview.css';

interface InvoicePreviewProps {
  invoice: Invoice;
  onExport?: () => void;
}

export function InvoicePreview({ invoice, onExport }: InvoicePreviewProps) {
  const { seller, buyer, items, summary, invoice_id, date, due_date, notes, terms, branding } = invoice;
  const sellerDisplayName = branding?.company_name || seller?.name || 'Your Company';
  const sellerInitials = sellerDisplayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'IF';

  return (
    <div
      className="invoice-preview"
      style={{
        '--primary-color': branding?.primary_color || '#1D9E75',
        '--secondary-color': branding?.secondary_color || '#F0F4F8',
      } as React.CSSProperties}
    >
      <div className="invoice-container">
        {/* Header */}
        <div className="invoice-header">
          <div className="header-left">
            {branding?.logo_url ? (
              <img src={branding.logo_url} alt="Logo" className="logo" />
            ) : (
              <div className="logo-placeholder">
                <span className="logo-icon">{sellerInitials}</span>
              </div>
            )}
            <div className="company-info">
              <h1 className="company-name">{sellerDisplayName}</h1>
              <p className="invoice-title">TAX INVOICE</p>
              {(seller?.email || seller?.phone) && (
                <p className="company-meta">
                  {seller?.email || ''}
                  {seller?.email && seller?.phone ? ' • ' : ''}
                  {seller?.phone || ''}
                </p>
              )}
            </div>
          </div>
          <div className="header-right">
            <div className="invoice-meta">
              <div className="meta-item">
                <span className="meta-label">Invoice No.</span>
                <span className="meta-value">{invoice_id}</span>
              </div>
              <div className="meta-item">
                <span className="meta-label">Date</span>
                <span className="meta-value">{formatDate(date)}</span>
              </div>
              <div className="meta-item">
                <span className="meta-label">Due Date</span>
                <span className="meta-value">{formatDate(due_date)}</span>
              </div>
              <div className="meta-item">
                <span className="meta-label">Line Items</span>
                <span className="meta-value">{items.length} items / {summary.total_qty} units</span>
              </div>
            </div>
          </div>
        </div>

        {/* Party Details */}
        <div className="party-section">
          <div className="party seller-details">
            <h3>From (Seller)</h3>
            <p className="party-name">{seller?.name || 'Your Company'}</p>
            {seller?.gstin && <p className="party-field">GSTIN: {seller.gstin}</p>}
            {seller?.address && <p className="party-field">{seller.address}</p>}
            {seller?.email && <p className="party-field">{seller.email}</p>}
            {seller?.phone && <p className="party-field">Phone: {seller.phone}</p>}
          </div>
          <div className="party buyer-details">
            <h3>To (Buyer)</h3>
            <p className="party-name">{buyer?.name || 'Customer'}</p>
            {buyer?.gstin && <p className="party-field">GSTIN: {buyer.gstin}</p>}
            {buyer?.address && <p className="party-field">{buyer.address}</p>}
            {buyer?.email && <p className="party-field">{buyer.email}</p>}
            {buyer?.phone && <p className="party-field">Phone: {buyer.phone}</p>}
          </div>
        </div>

        {/* Items Table */}
        <div className="items-section">
          <table className="items-table">
            <thead>
              <tr>
                <th className="col-sn">S.No</th>
                <th className="col-description">Description</th>
                <th className="col-hsn">HSN/SAC</th>
                <th className="col-qty">Qty</th>
                <th className="col-unit">Unit</th>
                <th className="col-rate">Unit Rate</th>
                <th className="col-amount">Amount</th>
                <th className="col-discount">Discount %</th>
                <th className="col-taxable">Taxable</th>
                <th className="col-gst">GST %</th>
                <th className="col-gst-amount">GST</th>
                <th className="col-total">Total</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => (
                <tr key={item.id || index}>
                  <td className="col-sn">{index + 1}</td>
                  <td className="col-description">{item.description}</td>
                  <td className="col-hsn">{item.hsn_code || '—'}</td>
                  <td className="col-qty">{item.qty}</td>
                  <td className="col-unit">{item.unit}</td>
                  <td className="col-rate">{formatCurrency(item.unit_price)}</td>
                  <td className="col-amount">{formatCurrency(item.subtotal)}</td>
                  <td className="col-discount">{item.discount_percent}%</td>
                  <td className="col-taxable">{formatCurrency(item.taxable_amount)}</td>
                  <td className="col-gst">{item.gst_percent}%</td>
                  <td className="col-gst-amount">{formatCurrency(item.gst_amount)}</td>
                  <td className="col-total">{formatCurrency(item.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Summary Section */}
        <div className="summary-section">
          <div className="summary-left">
            {notes && (
              <div className="notes-box">
                <h4>Notes</h4>
                <p>{notes}</p>
              </div>
            )}
            <div className="terms-box">
              <h4>Terms & Conditions</h4>
              <p>{terms}</p>
            </div>
          </div>
          <div className="summary-right">
            <table className="summary-table">
              <tbody>
                <tr>
                  <td className="label">Subtotal</td>
                  <td className="value">{formatCurrency(summary.subtotal)}</td>
                </tr>
                <tr>
                  <td className="label">Total Discount</td>
                  <td className="value discount">{formatCurrency(summary.total_discount)}</td>
                </tr>
                <tr>
                  <td className="label">Taxable Amount</td>
                  <td className="value">{formatCurrency(summary.total_taxable)}</td>
                </tr>
                <tr className="gst-row">
                  <td className="label">Total GST</td>
                  <td className="value">{formatCurrency(summary.total_gst)}</td>
                </tr>
                <tr>
                  <td className="label">Total Quantity</td>
                  <td className="value">{summary.total_qty}</td>
                </tr>
                <tr className="total-row">
                  <td className="label">Grand Total</td>
                  <td className="value grand-total">{formatCurrency(summary.grand_total)}</td>
                </tr>
              </tbody>
            </table>
            <div className="amount-in-words">
              <strong>{summary.amount_in_words}</strong>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="invoice-footer">
          <div className="footer-section">
            <p className="footer-text">This is a digitally generated invoice. No signature required.</p>
            {onExport && (
              <button className="export-btn" onClick={onExport}>
                📥 Export as PDF
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
