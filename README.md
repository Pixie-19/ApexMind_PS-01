# 🧾 InvoiceForge

> **Voice-First GST-Compliant Invoice Generation with AI & Customer Management**

A production-ready React application for creating, managing, and exporting professional invoices using natural speech commands, intelligent parsing, and smart customer database.

---

## 🎯 Overview

InvoiceForge transforms how businesses create invoices:
- **🎤 Voice-Driven**: Speak invoice details naturally, system extracts and structures data
- **🤖 AI-Powered**: Google Gemini API with intelligent fallback parsing
- **📊 Live Calculations**: Real-time GST, discounts, and total calculations
- **👥 Customer Management**: Auto-save customers, search, and reuse details
- **📁 Export Ready**: PDF, CSV, and shareable URL support
- **📱 Responsive**: Works on desktop and mobile devices

---

## ✨ Key Features

### Voice Commands
- Natural language parsing: `"2 laptops 50000 each GST 18%"`
- Multiple items: `"Add 3 phones 25k and 2 tablets 15k"`
- Number normalization: `"1 lakh"` → `100,000`, `"50k"` → `50,000`
- Multi-language support with Web Speech API

### Invoice Management
- ✅ Real-time editor with expandable sections
- ✅ Professional invoice preview with GST calculations
- ✅ Automatic GSTIN generation for sellers/buyers
- ✅ HSN code auto-population based on item description
- ✅ Support for IGST/SGST/CGST tax types
- ✅ Discount and tax rate flexibility

### Customer Management System
- 🔄 Auto-save customers on invoice save
- 🔍 Fuzzy search for customer matching
- 💾 Reusable customer profiles
- 📈 Customer stats (invoices count, total revenue, last used date)
- 🎤 Voice commands auto-match saved customers
- 🗑️ Safe delete with confirmation

### Data Export
-  PDF export with html2canvas
-  CSV export for accounting systems
-  Shareable URL with LZ-string compression
-  Local storage for offline access

---

## 🏗️ System Architecture

```mermaid
graph TB
    subgraph UI["User Interface Layer"]
        VO["Voice Overlay<br/>(Web Speech API)"]
        ED["Invoice Editor<br/>(React Form)"]
        PV["Invoice Preview<br/>(Print Ready)"]
        CD["Customer Dashboard<br/>(Search & Grid)"]
    end

    subgraph Parser["AI Parsing Layer"]
        VOIP["Voice Item Parser<br/>(Advanced)"]
        GEM["Gemini API<br/>(Google)"]
        FALL["Fallback Parser<br/>(Local)"]
    end

    subgraph Core["State Management"]
        INV["Invoice State<br/>(normalizeInvoice)"]
        CUST["Customer Manager<br/>(CRUD)"]
    end

    subgraph Utils["Utilities"]
        CALC["Calculation Engine<br/>(GST/Discount)"]
        GEN["Code Generator<br/>(GSTIN/HSN)"]
        EXP["Export Utils<br/>(PDF/CSV/Link)"]
    end

    subgraph Storage["Storage Layer"]
        LS["LocalStorage<br/>(Browser)"]
        SCHEMA["Zod Validation<br/>(Type Safety)"]
    end

    VO --> VOIP
    VO --> GEM
    GEM --> FALL
    VOIP --> INV
    FALL --> INV
    ED --> INV
    INV --> CALC
    INV --> GEN
    INV --> PV
    INV --> EXP
    CD --> CUST
    CUST --> INV
    INV --> LS
    LS --> SCHEMA

    style UI fill:#e1f5ff
    style Parser fill:#f3e5f5
    style Core fill:#e8f5e9
    style Utils fill:#fff3e0
    style Storage fill:#fce4ec
```

---

## 🔄 Data Flow Diagrams

### Voice Command Processing

```mermaid
sequenceDiagram
    actor User
    participant VO as Voice Overlay
    participant VIP as Voice Item Parser
    participant GEM as Gemini API
    participant INV as Invoice State
    participant ED as Invoice Editor
    participant PV as Invoice Preview

    User->>VO: Speak: "2 laptops 50k GST 18%"
    VO->>VIP: normalizedText
    
    alt API Available
        VIP->>GEM: Parse with context
        GEM-->>VIP: Structured JSON
    else API Unavailable
        VIP->>VIP: Local parsing
        VIP-->>VIP: Fallback result
    end
    
    VIP->>INV: parseVoiceCommand()
    INV->>CALC: calculateItemTotals()
    CALC-->>INV: subtotal, gst, total
    INV-->>VO: Confirmation dialog
    
    User->>VO: Confirm "Yes"
    VO->>ED: updateInvoice()
    ED->>PV: Re-render
    PV-->>User: Live preview update
```

### Customer Search & Load Flow

```mermaid
flowchart LR
    A["Type in<br/>Customer Search"] --> B["searchCustomers()"]
    B --> C{Fuzzy Match<br/>Found?}
    C -->|Yes| D["Show matched<br/>customers"]
    C -->|No| E["Show recent<br/>customers"]
    D --> F["Click customer"]
    E --> F
    F --> G["Load customer<br/>details"]
    G --> H["Fill buyer<br/>section"]
    H --> I["Update invoice<br/>state"]
```

### Invoice Calculation Flow

```mermaid
flowchart TD
    A["Input: qty,<br/>price, discount,<br/>gst %"] --> B["subtotal =<br/>qty × price"]
    B --> C["discount_amount =<br/>subtotal × discount%"]
    C --> D["taxable_amount =<br/>subtotal - discount"]
    D --> E["gst_amount =<br/>taxable × gst%"]
    E --> F["total =<br/>taxable + gst"]
    F --> G["Round to<br/>2 decimals"]
    G --> H["Display in<br/>preview"]

    style A fill:#fff3cd
    style H fill:#d4edda
```

---

## 🎤 Advanced Voice Parser

The voice parser handles complex natural language patterns:

### Input Examples & Output

| Input | Parsed Items | GST | Discount |
|-------|--------------|-----|----------|
| `"2 laptops 50000 each"` | Laptop (qty: 2, price: 50K) | 18% (default) | 0% |
| `"3 phones 25k GST 12%"` | Phone (qty: 3, price: 25K) | 12% (user specified) | 0% |
| `"1 lakh rupees"` | Item (qty: 1, price: 100K) | 18% | 0% |
| `"2 items at 15000 each and 3 cables 500 each"` | 2 items parsed separately | 18% | 0% |
| `"5 books 200 each 10% discount"` | Book (qty: 5, price: 200) | 18% | 10% |

### Features
- ✅ Multi-item parsing with separators (and, comma, period)
- ✅ Number normalization (lakhs, thousands, commas)
- ✅ Currency symbol removal (₹, Rs, Rupees)
- ✅ Intelligent GST detection (respects user input)
- ✅ Discount percentage extraction
- ✅ Item description cleaning (plurals → singular)
- ✅ Partial input handling (fills missing defaults)
- ✅ Accurate calculations with proper rounding

---

## 📁 Project Structure

```
ApexMind_PS-01/
├── src/
│   ├── components/
│   │   ├── InvoiceEditor.tsx          # Live form editor
│   │   ├── InvoicePreview.tsx         # Print-ready invoice
│   │   ├── VoiceOverlay.tsx           # Voice input UI
│   │   ├── CustomerDropdown.tsx       # Customer search dropdown
│   │   ├── CustomerDashboard.tsx      # Customer management grid
│   │   └── ui/                        # shadcn/ui components
│   ├── utils/
│   │   ├── aiParser.ts                # Gemini API integration
│   │   ├── voiceItemParser.ts         # Advanced voice parsing
│   │   ├── invoiceState.ts            # State normalization
│   │   ├── customerManager.ts         # Customer CRUD operations
│   │   ├── generateCodes.ts           # GSTIN/HSN generation
│   │   ├── calculationEngine.ts       # GST/discount calculations
│   │   └── exportUtils.ts             # PDF/CSV/Link export
│   ├── types/
│   │   └── invoice.ts                 # TypeScript schemas (Zod)
│   ├── css/
│   │   ├── styles.css                 # Component styles
│   │   └── invoice-editor.css         # Editor styles
│   ├── App.tsx                        # Main application
│   ├── main.tsx                       # React entry point
│   └── index.css                      # Global styles
├── public/
├── .env.local                         # API keys (git ignored)
├── package.json
├── tsconfig.json
├── vite.config.js
├── eslint.config.js
└── README.md
```

---

## 🧠 Core Utilities

### Voice Item Parser (`voiceItemParser.ts`)
Converts natural speech into structured invoice items:
```typescript
parseVoiceItems(text: string): VoiceParsedItem[]
// Input: "2 laptops 50000 each GST 18%"
// Output: [{ description: "Laptop", qty: 2, unit_price: 50000, gst_percent: 18, ... }]
```

### Invoice State Manager (`invoiceState.ts`)
Normalizes invoice data and applies validations:
```typescript
normalizeInvoice(invoice: Partial<Invoice>): Invoice
createEmptyInvoice(): Invoice
applyVoiceCommandToInvoice(invoice: Invoice, command: VoiceParsedCommand): Invoice
```

### Customer Manager (`customerManager.ts`)
CRUD operations for saved customers:
```typescript
upsertCustomer(party: Party): Customer
searchCustomers(query: string): Customer[]
fuzzyMatchCustomer(input: string): Customer | null
deleteCustomer(id: string): boolean
```

### Code Generator (`generateCodes.ts`)
Auto-generates realistic business codes:
```typescript
generateGSTIN(partyName: string): string  // 15-digit GSTIN
generateHSNCode(itemDescription: string): string  // 4-6 digit HSN
```

### Calculation Engine (`calculationEngine.ts`)
Precise GST and discount calculations:
```typescript
calculateItemTotals(item: Partial<InvoiceItem>): InvoiceItem
calculateInvoiceSummary(items: InvoiceItem[]): InvoiceSummary
convertAmountToWords(amount: number): string  // "1,00,000" → "One Lakh Only"
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js 16+ and npm/yarn
- Google Gemini API key (free tier available)
- Modern browser with microphone access

### Installation

```bash
# Clone repository
cd ApexMind_PS-01

# Install dependencies
npm install

# Create .env.local file
echo "VITE_GEMINI_API_KEY=your_api_key_here" > .env.local

# Start development server
npm run dev
```

### Environment Variables

```env
# Google Gemini API Key (get from: console.cloud.google.com)
VITE_GEMINI_API_KEY=AIzaSy...your_key_here
```

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+Shift+I` / `Cmd+Shift+I` | Open voice overlay |
| `Ctrl+Shift+E` / `Cmd+Shift+E` | Toggle editor layout |
| `Ctrl+Shift+P` / `Cmd+Shift+P` | Toggle preview layout |
| `Ctrl+Shift+X` / `Cmd+Shift+X` | Export as PDF |
| `Ctrl+Shift+L` / `Cmd+Shift+L` | Generate shareable link |
| `Ctrl+Shift+S` / `Cmd+Shift+S` | Save invoice |
| `Ctrl+Shift+N` / `Cmd+Shift+N` | New invoice |
| `Esc` | Close voice overlay |

---

## 📊 Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend Framework** | React 19 + TypeScript |
| **Build Tool** | Vite 8 |
| **Styling** | Tailwind CSS 3 + shadcn/ui |
| **UI Components** | Framer Motion |
| **State Management** | React Hooks + localStorage |
| **API Integration** | Google Gemini API |
| **Voice Recognition** | Web Speech API (browser native) |
| **Validation** | Zod TypeScript schemas |
| **Export** | html2canvas + jsPDF |
| **Data Compression** | LZ-string |
| **Icons** | Lucide React |

---

## 🔐 Security & Privacy

- ✅ **Client-side processing**: All calculations happen in the browser
- ✅ **No backend required**: Fully decentralized, uses localStorage
- ✅ **Data privacy**: Invoices stored locally, never sent to servers
- ✅ **Optional API**: Gemini API used only for voice parsing
- ✅ **Secure export**: Shareable links use LZ-string compression
- ✅ **Type-safe**: TypeScript + Zod validation throughout

---

## 🐛 Troubleshooting

| Issue | Solution |
|-------|----------|
| App won't start | `npm install && npm run dev` |
| Voice input not working | Check browser microphone permissions in settings |
| AI parsing fails | Verify `VITE_GEMINI_API_KEY` in `.env.local` |
| Calculations wrong | Check item unit_price isn't 0 |
| Can't export PDF | Ensure preview panel is visible |
| Customer not saving | Customer name must be non-empty |

---

## 📈 Features Roadmap

- [ ] Multi-currency support (USD, EUR, GBP)
- [ ] Email invoice delivery
- [ ] Recurring invoice templates
- [ ] Payment reminder automation
- [ ] Multi-language UI (Hindi, Gujarati, Marathi)
- [ ] Mobile app (React Native)
- [ ] Blockchain invoice verification
- [ ] Integration with GST portal API

---

## 👥 Contributing

This project is built for ApexMind Problem Statement 01 (Hackathon).

For improvements and bug reports, please open an issue or submit a pull request.

---

## 📜 License

Built for **ApexMind Problem Statement 01**

**Created by**: Rishita Seal  
**Date**: April 2026  
**Status**: Production Ready ✅

---

## 🙏 Acknowledgments

- **Google Gemini API** for intelligent parsing
- **shadcn/ui** for beautiful components
- **Tailwind CSS** for rapid styling
- **Vite** for lightning-fast development

---

## 📞 Support

For questions or issues:
- Check the [Troubleshooting](#-troubleshooting) section
- Review the [System Architecture](#-system-architecture)
- Check browser console for detailed logs (prefix: `[VoiceParser]`, `[MockParser]`)

---

**Happy invoicing! 🧾✨**

