import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  FileText,
  LayoutDashboard,
  Mic,
  Moon,
  Plus,
  Save,
  Settings,
  Share2,
  Sparkles,
  Sun,
  Upload,
  User,
} from 'lucide-react';
import { VoiceOverlay } from './components/VoiceOverlay';
import { InvoiceEditor } from './components/InvoiceEditor';
import { InvoicePreview } from './components/InvoicePreview';
import { CustomerDropdown } from './components/CustomerDropdown';
import { CustomerDashboard } from './components/CustomerDashboard';
import { Toaster } from './components/ui/toaster';
import { toast } from './hooks/use-toast';
import { Invoice, Party, VoiceParsedCommand } from './types/invoice';
import { Customer, upsertCustomer, getCustomers, customerToParty } from './utils/customerManager';
import {
  copyToClipboard,
  downloadCSV,
  exportInvoiceToPDF,
  generateInvoiceCSV,
  generateShareableLink,
  parseShareableLink,
} from './utils/exportUtils';
import {
  applyVoiceCommandToInvoice,
  createCustomerRecord,
  createDefaultInvoice,
  createEmptyInvoice,
  normalizeInvoice,
} from './utils/invoiceState';
import './App.css';

type AppSection = 'workspace' | 'invoices' | 'customers' | 'settings';
type LayoutMode = 'split' | 'editor' | 'preview';

interface SavedInvoiceRecord {
  id: string;
  title: string;
  invoice: Invoice;
  updated_at: string;
}

interface SavedCustomerRecord {
  id: string;
  name: string;
  buyer: Party;
  updated_at: string;
}

interface AppPreferences {
  layout: LayoutMode;
  theme: 'light' | 'dark';
  sellerProfile: Party;
  profileBranding: Invoice['branding'];
}

const STORAGE_KEYS = {
  invoice: 'invoiceforge/current-invoice',
  invoices: 'invoiceforge/saved-invoices',
  customers: 'invoiceforge/customers',
  preferences: 'invoiceforge/preferences',
};

const DEFAULT_PREFERENCES: AppPreferences = {
  layout: 'split',
  theme: 'light',
  sellerProfile: {
    name: 'InvoiceForge Solutions',
    gstin: '27AAAAA0000A1Z5',
    address: '123 Tech Park, Mumbai, Maharashtra',
    email: '',
    phone: '',
  },
  profileBranding: {
    primary_color: '#1D9E75',
    secondary_color: '#F0F4F8',
    logo_url: '',
    company_name: 'InvoiceForge Solutions',
  },
};

function readStoredJson<T>(key: string): T | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const raw = window.localStorage.getItem(key);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as T;
  } catch (error) {
    console.error(`Failed to parse localStorage key ${key}`, error);
    return null;
  }
}

function sortByUpdatedAt<T extends { updated_at: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
}

function createInvoiceRecord(invoice: Invoice): SavedInvoiceRecord {
  return {
    id: invoice.invoice_id,
    title: invoice.buyer.name ? `${invoice.buyer.name} • ${invoice.invoice_id}` : invoice.invoice_id,
    invoice,
    updated_at: new Date().toISOString(),
  };
}

export default function App() {
  const [preferences, setPreferences] = useState<AppPreferences>(DEFAULT_PREFERENCES);
  const [savedInvoices, setSavedInvoices] = useState<SavedInvoiceRecord[]>([]);
  const [savedCustomers, setSavedCustomers] = useState<SavedCustomerRecord[]>([]);
  const [invoice, setInvoice] = useState<Invoice>(() => createDefaultInvoice({
    seller: DEFAULT_PREFERENCES.sellerProfile,
    branding: DEFAULT_PREFERENCES.profileBranding,
  }));
  const [section, setSection] = useState<AppSection>('workspace');
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('split');
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isSharing, setIsSharing] = useState(false);

  const totalInvoiceRecords = savedInvoices.length;
  const totalCustomerRecords = savedCustomers.length;

  useEffect(() => {
    const storedPreferences = readStoredJson<AppPreferences>(STORAGE_KEYS.preferences);
    const nextPreferences = storedPreferences
      ? {
          ...DEFAULT_PREFERENCES,
          ...storedPreferences,
          sellerProfile: {
            ...DEFAULT_PREFERENCES.sellerProfile,
            ...storedPreferences.sellerProfile,
          },
          profileBranding: {
            ...DEFAULT_PREFERENCES.profileBranding,
            ...storedPreferences.profileBranding,
          },
        }
      : DEFAULT_PREFERENCES;

    const storedInvoices = readStoredJson<SavedInvoiceRecord[]>(STORAGE_KEYS.invoices) || [];
    const storedCustomers = readStoredJson<SavedCustomerRecord[]>(STORAGE_KEYS.customers) || [];
    const sharedInvoice = typeof window !== 'undefined' ? parseShareableLink(window.location.hash) : null;
    const storedInvoice = readStoredJson<Invoice>(STORAGE_KEYS.invoice);
    const initialInvoice = sharedInvoice
      ? normalizeInvoice(sharedInvoice)
      : storedInvoice
        ? normalizeInvoice(storedInvoice)
        : createDefaultInvoice({
            seller: nextPreferences.sellerProfile,
            branding: nextPreferences.profileBranding,
          });

    setPreferences(nextPreferences);
    setLayoutMode(nextPreferences.layout || 'split');
    setSavedInvoices(sortByUpdatedAt(storedInvoices));
    setSavedCustomers(sortByUpdatedAt(storedCustomers));
    setInvoice(initialInvoice);
    setIsHydrated(true);

    if (sharedInvoice) {
      window.history.replaceState(null, '', window.location.pathname);
      toast({
        title: 'Shared invoice loaded',
        description: 'The invoice was loaded from the shareable link.',
      });
    }
  }, []);

  useEffect(() => {
    if (!isHydrated || typeof window === 'undefined') {
      return;
    }

    window.localStorage.setItem(STORAGE_KEYS.preferences, JSON.stringify(preferences));
  }, [preferences, isHydrated]);

  useEffect(() => {
    if (!isHydrated || typeof window === 'undefined') {
      return;
    }

    window.localStorage.setItem(STORAGE_KEYS.invoice, JSON.stringify(invoice));
  }, [invoice, isHydrated]);

  useEffect(() => {
    if (!isHydrated || typeof window === 'undefined') {
      return;
    }

    window.localStorage.setItem(STORAGE_KEYS.invoices, JSON.stringify(savedInvoices));
  }, [savedInvoices, isHydrated]);

  useEffect(() => {
    if (!isHydrated || typeof window === 'undefined') {
      return;
    }

    window.localStorage.setItem(STORAGE_KEYS.customers, JSON.stringify(savedCustomers));
  }, [savedCustomers, isHydrated]);

  useEffect(() => {
    if (typeof document === 'undefined') {
      return;
    }

    document.documentElement.dataset.theme = preferences.theme;
  }, [preferences.theme]);

  useEffect(() => {
    const handleHashChange = () => {
      const sharedInvoice = parseShareableLink(window.location.hash);
      if (!sharedInvoice) {
        return;
      }

      setInvoice((previous) => normalizeInvoice(sharedInvoice, previous));
      setSection('workspace');
      setLayoutMode('preview');
      window.history.replaceState(null, '', window.location.pathname);
      toast({
        title: 'Shared invoice opened',
        description: 'Review the imported invoice before exporting or editing it.',
      });
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    const handleKeydown = (event: KeyboardEvent) => {
      const modifierPressed = event.metaKey || event.ctrlKey;

      // Ctrl+Shift+I or Cmd+Shift+I - Open voice overlay
      if (modifierPressed && event.shiftKey && event.key.toLowerCase() === 'i') {
        event.preventDefault();
        setIsVoiceActive(true);
      }

      // Esc - Close voice overlay
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsVoiceActive(false);
      }

      // Ctrl+Shift+E or Cmd+Shift+E - Toggle editor layout
      if (modifierPressed && event.shiftKey && event.key.toLowerCase() === 'e') {
        event.preventDefault();
        setLayoutMode((prev) => (prev === 'editor' ? 'split' : 'editor'));
      }

      // Ctrl+Shift+P or Cmd+Shift+P - Toggle preview layout
      if (modifierPressed && event.shiftKey && event.key.toLowerCase() === 'p') {
        event.preventDefault();
        setLayoutMode((prev) => (prev === 'preview' ? 'split' : 'preview'));
      }

      // Ctrl+Shift+X or Cmd+Shift+X - Export as PDF
      if (modifierPressed && event.shiftKey && event.key.toLowerCase() === 'x') {
        event.preventDefault();
        void handleExportPdf();
      }

      // Ctrl+Shift+L or Cmd+Shift+L - Generate shareable link
      if (modifierPressed && event.shiftKey && event.key.toLowerCase() === 'l') {
        event.preventDefault();
        void handleShareInvoice();
      }

      // Ctrl+Shift+S or Cmd+Shift+S - Save invoice
      if (modifierPressed && event.shiftKey && event.key.toLowerCase() === 's') {
        event.preventDefault();
        saveCurrentInvoice();
      }

      // Ctrl+Shift+N or Cmd+Shift+N - New invoice
      if (modifierPressed && event.shiftKey && event.key.toLowerCase() === 'n') {
        event.preventDefault();
        createNewInvoice();
      }
    };

    window.addEventListener('keydown', handleKeydown);
    return () => window.removeEventListener('keydown', handleKeydown);
  }, [invoice, isHydrated, layoutMode, preferences]);

  const workspaceStats = useMemo(() => {
    return [
      {
        label: 'Line Items',
        value: invoice.items.length,
        hint: invoice.items.length >= 25 ? 'Large invoice mode is on' : 'Fast editing enabled',
      },
      {
        label: 'Saved Invoices',
        value: totalInvoiceRecords,
        hint: 'Stored locally in this browser',
      },
      {
        label: 'Customers',
        value: totalCustomerRecords,
        hint: 'Buyer presets for faster invoicing',
      },
    ];
  }, [invoice.items.length, totalCustomerRecords, totalInvoiceRecords]);

  function updateInvoice(nextInvoice: Invoice | ((previous: Invoice) => Invoice)) {
    setInvoice((previous) => {
      const candidate = typeof nextInvoice === 'function' ? nextInvoice(previous) : nextInvoice;
      return normalizeInvoice(candidate, previous);
    });
  }

  function updatePreferences(partial: Partial<AppPreferences>) {
    setPreferences((previous) => ({
      ...previous,
      ...partial,
      sellerProfile: partial.sellerProfile ? { ...previous.sellerProfile, ...partial.sellerProfile } : previous.sellerProfile,
      profileBranding: partial.profileBranding ? { ...previous.profileBranding, ...partial.profileBranding } : previous.profileBranding,
    }));
  }

  function handleLayoutChange(nextLayout: LayoutMode) {
    setLayoutMode(nextLayout);
    updatePreferences({ layout: nextLayout });
  }

  function handleInvoiceChange(nextInvoice: Invoice) {
    updateInvoice(nextInvoice);
  }

  function handleVoiceData(parsedCommand: VoiceParsedCommand) {
    updateInvoice((previousInvoice) => applyVoiceCommandToInvoice(previousInvoice, parsedCommand));
    toast({
      title: 'Voice command applied',
      description: parsedCommand.operation === 'remove' ? 'The requested item was removed.' : 'Invoice updated from voice input.',
    });
  }

  async function handleExportPdf() {
    const previewElement = document.querySelector('[data-export-root="invoice"]') as HTMLElement | null;

    if (!previewElement) {
      toast({
        title: 'Preview unavailable',
        description: 'Open the workspace preview before exporting the invoice.',
        variant: 'destructive',
      });
      return;
    }

    try {
      setIsExporting(true);
      await exportInvoiceToPDF(previewElement, invoice.invoice_id);
      toast({
        title: 'PDF exported',
        description: `${invoice.invoice_id}.pdf has been downloaded.`,
      });
    } catch (error) {
      console.error(error);
      toast({
        title: 'Export failed',
        description: 'The invoice preview could not be exported as PDF.',
        variant: 'destructive',
      });
    } finally {
      setIsExporting(false);
    }
  }

  async function handleShareInvoice() {
    try {
      setIsSharing(true);

      const shareUrl = generateShareableLink(invoice);

      if (!shareUrl || shareUrl.length > 4000) {
        toast({
          title: 'Invoice too large to share by URL',
          description: 'Large invoices should be saved/exported instead of shared as a compressed link.',
          variant: 'destructive',
        });
        return;
      }
      const copied = await copyToClipboard(shareUrl);

      if (!copied) {
        toast({
          title: 'Could not copy the link',
          description: 'The browser blocked clipboard access. Try again manually.',
          variant: 'destructive',
        });
        return;
      }

      toast({
        title: 'Shareable link copied',
        description: 'Anyone with the link can open this invoice in the app.',
      });
    } finally {
      setIsSharing(false);
    }
  }

  function handleDownloadCsv() {
    const csv = generateInvoiceCSV(invoice);
    downloadCSV(csv, `${invoice.invoice_id}.csv`);
    toast({
      title: 'CSV exported',
      description: `${invoice.invoice_id}.csv has been downloaded.`,
    });
  }

  function saveCurrentInvoice() {
    const record = createInvoiceRecord(invoice);
    setSavedInvoices((previous) => sortByUpdatedAt([record, ...previous.filter((item) => item.id !== record.id)]));

    // Save customer to new system if buyer has a valid name
    if (invoice.buyer.name && invoice.buyer.name !== '') {
      upsertCustomer(invoice.buyer);
    }

    // Also maintain old system for backward compatibility
    if (invoice.buyer.name && invoice.buyer.name !== 'Client') {
      const customerRecord = createCustomerRecord(invoice.buyer);
      setSavedCustomers((previous) => sortByUpdatedAt([
        customerRecord,
        ...previous.filter((item) => item.id !== customerRecord.id),
      ]));
    }

    updatePreferences({
      sellerProfile: invoice.seller,
      profileBranding: invoice.branding,
    });

    toast({
      title: 'Invoice saved locally',
      description: `Saved ${record.title}.`,
    });
  }

  function createNewInvoice() {
    const nextInvoice = createEmptyInvoice();

    updateInvoice(nextInvoice);
    setSection('workspace');
    handleLayoutChange('split');
    toast({
      title: 'New invoice ready',
      description: 'A blank invoice has been created. Fill in the details to get started.',
    });
  }

  function loadSavedInvoice(record: SavedInvoiceRecord) {
    updateInvoice(record.invoice);
    setSection('workspace');
    handleLayoutChange('split');
  }

  function applyCustomerToInvoice(customer: SavedCustomerRecord) {
    updateInvoice({
      ...invoice,
      buyer: customer.buyer,
    });
    setSection('workspace');
    toast({
      title: 'Customer loaded',
      description: `${customer.name} has been applied to the buyer section.`,
    });
  }

  function applyCustomerFromDashboard(customer: Customer) {
    const partyData = customerToParty(customer);
    updateInvoice({
      ...invoice,
      buyer: partyData,
    });
    setSection('workspace');
    handleLayoutChange('split');
    toast({
      title: 'Customer loaded',
      description: `${customer.name} has been applied to the buyer section.`,
    });
  }

  function updateSellerProfile(field: keyof Party, value: string) {
    const nextSellerProfile = {
      ...preferences.sellerProfile,
      [field]: value,
    };

    updatePreferences({ sellerProfile: nextSellerProfile });

    updateInvoice({
      ...invoice,
      seller: {
        ...invoice.seller,
        [field]: value,
      },
      branding: field === 'name'
        ? {
            ...invoice.branding,
            company_name: invoice.branding.company_name === invoice.seller.name ? value : invoice.branding.company_name,
          }
        : invoice.branding,
    });
  }

  function updateBrandingPreference(field: keyof Invoice['branding'], value: string) {
    const nextBranding = {
      ...preferences.profileBranding,
      [field]: value,
    };

    updatePreferences({ profileBranding: nextBranding });
    updateInvoice({
      ...invoice,
      branding: {
        ...invoice.branding,
        [field]: value,
      },
    });
  }

  function toggleTheme() {
    updatePreferences({ theme: preferences.theme === 'light' ? 'dark' : 'light' });
  }

  const navItems: Array<{ id: AppSection; label: string; icon: React.ComponentType<{ className?: string }>; }> = [
    { id: 'workspace', label: 'Workspace', icon: LayoutDashboard },
    { id: 'invoices', label: 'Invoices', icon: FileText },
    { id: 'customers', label: 'Customers', icon: User },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <div className="app-sidebar-brand">
          <Sparkles className="app-sidebar-brand-icon" />
        </div>

        <nav className="app-sidebar-nav" aria-label="Primary">
          {navItems.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.id}
                type="button"
                className={`app-icon-button ${section === item.id ? 'is-active' : ''}`}
                aria-label={item.label}
                onClick={() => setSection(item.id)}
              >
                <Icon className="app-icon" />
              </button>
            );
          })}
        </nav>

        <button type="button" className="app-icon-button" aria-label="Toggle theme" onClick={toggleTheme}>
          {preferences.theme === 'light' ? <Moon className="app-icon" /> : <Sun className="app-icon" />}
        </button>
      </aside>

      <main className="app-main">
        <header className="app-header">
          <div className="app-title-row">
            <div>
              <h1 className="app-brand">
                {section === 'workspace' ? 'Invoice' : ''}
                <span>{section === 'workspace' ? 'Forge' : navItems.find((item) => item.id === section)?.label}</span>
              </h1>
              <p className="app-subtitle">
                {section === 'workspace' && 'Create, preview, export, and share GST invoices with saved seller/customer context.'}
                {section === 'invoices' && 'Saved locally in this browser so you can reopen drafts without leaving the app.'}
                {section === 'customers' && 'Reusable buyer presets to avoid retyping customer details every time.'}
                {section === 'settings' && 'Control seller identity, invoice branding, theme, and workflow defaults.'}
              </p>
            </div>
            <span className="app-pro-badge">Gemini</span>
          </div>

          <div className="app-header-actions">
            {section === 'workspace' && (
              <div className="app-layout-switcher" role="tablist" aria-label="Layout">
                {(['split', 'editor', 'preview'] as LayoutMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    className={`app-layout-button ${layoutMode === mode ? 'is-selected' : ''}`}
                    onClick={() => handleLayoutChange(mode)}
                  >
                    {mode[0].toUpperCase() + mode.slice(1)}
                  </button>
                ))}
              </div>
            )}

            <button type="button" className="app-tertiary-button" onClick={saveCurrentInvoice}>
              <Save className="app-button-icon" />
              <span>Save</span>
            </button>

            {section === 'workspace' && (
              <>
                <button type="button" className="app-primary-button" onClick={() => setIsVoiceActive(true)}>
                  <Mic className="app-button-icon" />
                  <span>Voice</span>
                </button>

                <button type="button" className="app-secondary-button" onClick={() => { void handleShareInvoice(); }} disabled={isSharing}>
                  <Share2 className="app-button-icon" />
                  <span>{isSharing ? 'Sharing...' : 'Share'}</span>
                </button>

                <button type="button" className="app-secondary-button" onClick={handleDownloadCsv}>
                  <Upload className="app-button-icon" />
                  <span>CSV</span>
                </button>

                <button type="button" className="app-secondary-button" onClick={() => { void handleExportPdf(); }} disabled={isExporting}>
                  <Download className="app-button-icon" />
                  <span>{isExporting ? 'Exporting...' : 'Export'}</span>
                </button>
              </>
            )}
          </div>
        </header>

        <div className="app-content">
          {section === 'workspace' && (
            <>
              <div className="workspace-summary-grid">
                {workspaceStats.map((stat) => (
                  <div key={stat.label} className="workspace-summary-card">
                    <span className="workspace-summary-label">{stat.label}</span>
                    <strong className="workspace-summary-value">{stat.value}</strong>
                    <p className="workspace-summary-hint">{stat.hint}</p>
                  </div>
                ))}
              </div>

              <div className="app-panels">
                {(layoutMode === 'split' || layoutMode === 'editor') && (
                  <section className={`app-editor-column ${layoutMode === 'preview' ? 'mobile-hidden' : ''}`}>
                    <div className="panel-surface panel-surface-editor">
                      <div className="panel-header">Invoice Details</div>
                      <div className="panel-content panel-scrollbar">
                        <InvoiceEditor invoice={invoice} onChange={handleInvoiceChange} />
                      </div>
                    </div>
                  </section>
                )}

                {(layoutMode === 'split' || layoutMode === 'preview') && (
                  <section className="app-preview-column">
                    <div className="panel-surface panel-surface-preview">
                      <div className="panel-header panel-header-preview">
                        <span>Invoice Preview</span>
                        <span className="panel-header-meta">{invoice.items.length} items • {invoice.summary.total_qty} units</span>
                      </div>
                      <div className="preview-scroll" id="invoice-preview" data-export-root="invoice">
                        <InvoicePreview invoice={invoice} onExport={() => { void handleExportPdf(); }} />
                      </div>
                    </div>
                  </section>
                )}
              </div>
            </>
          )}

          {section === 'invoices' && (
            <div className="library-panel">
              <div className="library-toolbar">
                <button type="button" className="app-primary-button" onClick={createNewInvoice}>
                  <Plus className="app-button-icon" />
                  <span>New Invoice</span>
                </button>
              </div>

              <div className="library-list">
                {savedInvoices.length === 0 && (
                  <div className="library-empty-state">
                    <FileText className="library-empty-icon" />
                    <h2>No saved invoices yet</h2>
                    <p>Save invoices locally to reopen them later from this panel.</p>
                  </div>
                )}

                {savedInvoices.map((record) => (
                  <button key={record.id} type="button" className="library-card" onClick={() => loadSavedInvoice(record)}>
                    <div>
                      <strong>{record.title}</strong>
                      <p>Updated {new Date(record.updated_at).toLocaleString()}</p>
                    </div>
                    <CheckCircle2 className="library-card-icon" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {section === 'customers' && (
            <div className="app-content-panel">
              <CustomerDashboard
                customers={getCustomers()}
                invoices={savedInvoices.map(r => r.invoice)}
                onSelectCustomer={applyCustomerFromDashboard}
              />
            </div>
          )}

          {section === 'settings' && (
            <div className="settings-grid">
              <div className="settings-card">
                <h2>Seller Profile</h2>
                <div className="settings-field-grid">
                  <label className="settings-field">
                    <span>Seller Name</span>
                    <input value={preferences.sellerProfile.name} onChange={(event) => updateSellerProfile('name', event.target.value)} />
                  </label>
                  <label className="settings-field">
                    <span>GSTIN</span>
                    <input value={preferences.sellerProfile.gstin || ''} onChange={(event) => updateSellerProfile('gstin', event.target.value)} />
                  </label>
                  <label className="settings-field">
                    <span>Email</span>
                    <input value={preferences.sellerProfile.email || ''} onChange={(event) => updateSellerProfile('email', event.target.value)} />
                  </label>
                  <label className="settings-field">
                    <span>Phone</span>
                    <input value={preferences.sellerProfile.phone || ''} onChange={(event) => updateSellerProfile('phone', event.target.value)} />
                  </label>
                  <label className="settings-field settings-field-wide">
                    <span>Address</span>
                    <textarea rows={4} value={preferences.sellerProfile.address || ''} onChange={(event) => updateSellerProfile('address', event.target.value)} />
                  </label>
                </div>
              </div>

              <div className="settings-card">
                <h2>Branding</h2>
                <div className="settings-field-grid">
                  <label className="settings-field">
                    <span>Header Name</span>
                    <input value={preferences.profileBranding.company_name || ''} onChange={(event) => updateBrandingPreference('company_name', event.target.value)} />
                  </label>
                  <label className="settings-field">
                    <span>Logo URL</span>
                    <input value={preferences.profileBranding.logo_url || ''} onChange={(event) => updateBrandingPreference('logo_url', event.target.value)} />
                  </label>
                  <label className="settings-field">
                    <span>Primary Color</span>
                    <input type="color" value={preferences.profileBranding.primary_color || '#1D9E75'} onChange={(event) => updateBrandingPreference('primary_color', event.target.value)} />
                  </label>
                  <label className="settings-field">
                    <span>Secondary Color</span>
                    <input type="color" value={preferences.profileBranding.secondary_color || '#F0F4F8'} onChange={(event) => updateBrandingPreference('secondary_color', event.target.value)} />
                  </label>
                </div>
              </div>

              <div className="settings-card">
                <h2>Workflow</h2>
                <div className="settings-field-grid">
                  <label className="settings-field">
                    <span>Default Layout</span>
                    <select value={preferences.layout} onChange={(event) => handleLayoutChange(event.target.value as LayoutMode)}>
                      <option value="split">Split</option>
                      <option value="editor">Editor</option>
                      <option value="preview">Preview</option>
                    </select>
                  </label>
                  <label className="settings-field">
                    <span>Theme</span>
                    <select value={preferences.theme} onChange={(event) => updatePreferences({ theme: event.target.value as AppPreferences['theme'] })}>
                      <option value="light">Light</option>
                      <option value="dark">Dark</option>
                    </select>
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>

        <VoiceOverlay
          isOpen={isVoiceActive}
          onClose={() => setIsVoiceActive(false)}
          onConfirm={handleVoiceData}
          existingInvoice={invoice}
        />
        <Toaster />
      </main>
    </div>
  );
}
