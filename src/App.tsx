import React, { useState } from 'react';
import { Invoice } from './types/invoice';
import { VoiceOverlay } from './components/VoiceOverlay';
import { InvoiceEditor } from './components/InvoiceEditor';
import { InvoicePreview } from './components/InvoicePreview';
import { Toaster } from './components/ui/toaster';
import { 
  Sparkles, 
  LayoutDashboard, 
  Settings, 
  User, 
  Plus, 
  FileText, 
  Share2, 
  Download,
  Mic,
  Moon,
  Sun,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from './components/ui/card';
import { Button } from './components/ui/button';
import {
  generateInvoiceId,
  getFutureDate,
  calculateInvoiceSummary,
  INVOICE_DEFAULTS,
} from './utils/calculationEngine';
import { exportInvoiceToPDF, generateShareableLink, copyToClipboard, downloadCSV, generateInvoiceCSV } from './utils/exportUtils';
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

  return (
    <div className="flex h-screen w-full bg-background text-foreground overflow-hidden font-sans">
      <aside className="w-16 md:w-20 border-r border-border flex flex-col items-center py-6 gap-8 bg-card/30 backdrop-blur-md">
        <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shadow-lg shadow-primary/20">
          <Sparkles className="text-white w-6 h-6" />
        </div>
        <nav className="flex flex-col gap-4 flex-1">
          <Button variant="ghost" size="icon" className="w-12 h-12 rounded-xl bg-primary/10 text-primary">
            <LayoutDashboard className="w-6 h-6" />
          </Button>
          <Button variant="ghost" size="icon" className="w-12 h-12 rounded-xl text-muted-foreground">
            <FileText className="w-6 h-6" />
          </Button>
          <Button variant="ghost" size="icon" className="w-12 h-12 rounded-xl text-muted-foreground">
            <User className="w-6 h-6" />
          </Button>
          <Button variant="ghost" size="icon" className="w-12 h-12 rounded-xl text-muted-foreground">
            <Settings className="w-6 h-6" />
          </Button>
        </nav>
        <Button variant="ghost" size="icon" className="w-12 h-12 rounded-xl text-muted-foreground">
          <Moon className="w-6 h-6" />
        </Button>
      </aside>

      <main className="flex-1 flex flex-col overflow-hidden relative">
        <header className="h-16 border-b border-border flex items-center justify-between px-6 bg-card/20 backdrop-blur-sm z-10">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight">Invoice<span className="text-primary">Forge</span></h1>
            <div className="ml-4 px-2 py-0.5 bg-primary/10 text-primary text-[10px] uppercase font-bold rounded tracking-wider border border-primary/20">Pro</div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden md:flex bg-secondary/50 p-1 rounded-lg border border-border mr-4">
              <Button variant={activeTab === 'editor' ? 'default' : 'ghost'} size="sm" onClick={() => setActiveTab('editor')}>Editor</Button>
              <Button variant={activeTab === 'preview' ? 'default' : 'ghost'} size="sm" onClick={() => setActiveTab('preview')}>Preview</Button>
            </div>
            <Button size="sm" className="bg-primary hover:bg-primary/90 text-white gap-2" onClick={() => setIsVoiceActive(true)}>
              <Mic className="w-4 h-4" />
              <span>Voice</span>
            </Button>
            <Button variant="outline" size="sm" className="hidden sm:flex gap-2" onClick={() => exportInvoiceToPDF('invoice-preview')}>
              <Download className="w-4 h-4" />
              <span>Export</span>
            </Button>
          </div>
        </header>

        <div className="flex-1 overflow-hidden p-6 relative">
          <div className="h-full flex gap-6 overflow-hidden">
            <div className={`flex-1 flex flex-col gap-4 ${activeTab === 'preview' ? 'hidden md:flex max-w-sm lg:max-w-md' : 'flex'}`}>
              <Card className="flex-1 border-border/50 bg-card/40 backdrop-blur-md flex flex-col overflow-hidden shadow-none">
                <CardHeader className="py-4 px-6 border-b border-border/50 shrink-0">
                   <CardTitle className="text-lg">Invoice Details</CardTitle>
                </CardHeader>
                <CardContent className="flex-1 overflow-y-auto p-4 scrollbar-hide">
                  <InvoiceEditor invoice={invoice} onChange={setInvoice} />
                </CardContent>
              </Card>
            </div>
            <div className={`flex-[1.5] flex flex-col gap-4 ${activeTab === 'editor' ? 'hidden md:flex' : 'flex'}`}>
               <Card className="flex-1 border-border/50 shadow-2xl bg-white text-black overflow-hidden relative">
                  <div className="h-full overflow-y-auto" id="invoice-preview">
                    <InvoicePreview invoice={invoice} />
                  </div>
               </Card>
            </div>
          </div>
        </div>

      </main>
    </div>
  );
}
