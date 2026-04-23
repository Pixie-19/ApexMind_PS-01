import React, { useState } from 'react';
import { Invoice } from './types/invoice';
import { VoiceOverlay } from './components/VoiceOverlay';
import { InvoiceEditor } from './components/InvoiceEditor';
import { InvoicePreview } from './components/InvoicePreview';
import { 
  Sparkles, 
  LayoutDashboard, 
  Settings, 
  User, 
  FileText, 
  Download,
  Mic,
  Moon,
} from 'lucide-react';
import {
  generateInvoiceId,
  getFutureDate,
  calculateInvoiceSummary,
  INVOICE_DEFAULTS,
} from './utils/calculationEngine';
import { exportInvoiceToPDF } from './utils/exportUtils';
import './App.css';

const DEFAULT_INVOICE: Invoice = {
  invoice_id: generateInvoiceId(),
  date: new Date().toISOString().split('T')[0],
  due_date: getFutureDate(INVOICE_DEFAULTS.DUE_DAYS),
  seller: {
    name: 'InvoiceForge Solutions',
    gstin: '27AAAAA0000A1Z5',
    address: '123 Tech Park, Mumbai, Maharashtra',
  },
  buyer: {
    name: 'Sample Client',
    gstin: '',
    address: '',
  },
  branding: {
    primary_color: INVOICE_DEFAULTS.PRIMARY_COLOR,
    logo_url: '',
  },
  items: [
    {
      description: 'Initial Consultation',
      qty: 1,
      unit_price: 5000,
      discount_percent: 0,
      gst_percent: 18,
      gst_type: 'IGST',
      subtotal: 5000,
      discount_amount: 0,
      taxable_amount: 5000,
      gst_amount: 900,
      total: 5900,
    }
  ],
  summary: {
    subtotal: 5000,
    total_discount: 0,
    total_taxable: 5000,
    total_gst: 900,
    grand_total: 5900,
    total_qty: 1,
  },
  notes: 'Thank you for your business!',
};

export default function App() {
  const [invoice, setInvoice] = useState<Invoice>(DEFAULT_INVOICE);
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [activeTab, setActiveTab] = useState<'editor' | 'preview'>('editor');

  const handleVoiceData = (parsedData: Partial<Invoice>) => {
    setInvoice(prev => {
      const updated = { ...prev };
      if (parsedData.buyer?.name) {
        updated.buyer = { ...updated.buyer, name: parsedData.buyer.name };
      }
      if (parsedData.items && parsedData.items.length > 0) {
        updated.items = [...updated.items, ...parsedData.items];
      }
      updated.summary = calculateInvoiceSummary(updated.items);
      return updated;
    });
  };

  const handleExportPdf = async () => {
    const previewElement = document.getElementById('invoice-preview');

    if (!previewElement) {
      return;
    }

    await exportInvoiceToPDF(previewElement, invoice.invoice_id);
  };

  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <div className="app-sidebar-brand">
          <Sparkles className="app-sidebar-brand-icon" />
        </div>
        <nav className="app-sidebar-nav" aria-label="Primary">
          <button type="button" className="app-icon-button is-active" aria-label="Dashboard">
            <LayoutDashboard className="app-icon" />
          </button>
          <button type="button" className="app-icon-button" aria-label="Invoices">
            <FileText className="app-icon" />
          </button>
          <button type="button" className="app-icon-button" aria-label="Customers">
            <User className="app-icon" />
          </button>
          <button type="button" className="app-icon-button" aria-label="Settings">
            <Settings className="app-icon" />
          </button>
        </nav>
        <button type="button" className="app-icon-button" aria-label="Theme">
          <Moon className="app-icon" />
        </button>
      </aside>

      <main className="app-main">
        <header className="app-header">
          <div className="app-title-row">
            <h1 className="app-brand">
              Invoice<span>Forge</span>
            </h1>
            <span className="app-pro-badge">Pro</span>
          </div>
          <div className="app-header-actions">
            <div className="app-layout-switcher" role="tablist" aria-label="Layout">
              <button
                type="button"
                className={`app-layout-button ${activeTab === 'editor' ? 'is-selected' : ''}`}
                onClick={() => setActiveTab('editor')}
              >
                Editor
              </button>
              <button
                type="button"
                className={`app-layout-button ${activeTab === 'preview' ? 'is-selected' : ''}`}
                onClick={() => setActiveTab('preview')}
              >
                Preview
              </button>
            </div>

            <button type="button" className="app-primary-button" onClick={() => setIsVoiceActive(true)}>
              <Mic className="app-button-icon" />
              <span>Voice</span>
            </button>

            <button type="button" className="app-secondary-button" onClick={() => { void handleExportPdf(); }}>
              <Download className="app-button-icon" />
              <span>Export</span>
            </button>
          </div>
        </header>

        <div className="app-content">
          <div className="app-panels">
            <section className={`app-editor-column ${activeTab === 'preview' ? 'mobile-hidden preview-focused' : ''}`}>
              <div className="panel-surface panel-surface-editor">
                <div className="panel-header">Invoice Details</div>
                <div className="panel-content panel-scrollbar">
                  <InvoiceEditor invoice={invoice} onChange={setInvoice} />
                </div>
              </div>
            </section>

            <section className={`app-preview-column ${activeTab === 'editor' ? 'mobile-hidden' : ''}`}>
              <div className="panel-surface panel-surface-preview">
                <div className="preview-scroll" id="invoice-preview">
                  <InvoicePreview invoice={invoice} />
                </div>
              </div>
            </section>
          </div>
        </div>

        <VoiceOverlay
          isOpen={isVoiceActive}
          onClose={() => setIsVoiceActive(false)}
          onConfirm={handleVoiceData}
          existingInvoice={invoice}
        />
      </main>
    </div>
  );
}
