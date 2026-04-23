# InvoiceForge - Setup & Quick Start Guide

## ⚡ 30-Second Setup

```bash
# 1. Navigate to project
cd ApexMind_PS-01

# 2. Install dependencies (if not already done)
npm install

# 3. Create .env.local file with:
VITE_GEMINI_API_KEY=your_gemini_key_here

# 4. Start dev server
npm run dev

# 5. Open browser
# Visit http://localhost:5173/
```

---

## 🎯 What You Built

**InvoiceForge** - An AI-powered invoice generation platform with:

1. **Voice-First Invoicing** (Wispr-style overlay)
   - Global shortcut: `Ctrl+Shift+I`
   - Speak naturally to add items
   - AI parses and confirms

2. **Live Editor + Preview**
   - Real-time sync (no lag)
   - Edit seller, buyer, items
   - See calculations instantly

3. **Professional Invoice**
   - GST-compliant layout
   - Multiple export formats (PDF, CSV, shareable links)
   - Print-ready design

4. **Smart AI Integration**
   - Google Gemini API for parsing
   - Handles Indian number formats
   - Fallback to local parser (offline mode)

---

## 🎮 Try These First

### 1. Voice Command Demo
- Press `Ctrl+Shift+I`
- Say: "Add 3 iPhones at 50000 each, 18% GST for Apple"
- Watch it parse!
- Click "Yes" to add

### 2. Live Editor
- Click "✎ Editor" button
- Edit any field (seller name, buyer, etc.)
- See preview update instantly

### 3. Split View (Default)
- Left side: Editor form
- Right side: Professional invoice preview
- Edit left → See changes right immediately

### 4. Export Invoice
- `Ctrl+Shift+X` → Download PDF
- `Ctrl+Shift+L` → Copy shareable link
- Button → Export CSV

---

## 📁 File Structure

```
src/
├── components/
│   ├── VoiceOverlay.tsx       ← Wispr-style voice overlay
│   ├── InvoiceEditor.tsx      ← Live form editor
│   └── InvoicePreview.tsx     ← Professional invoice display
├── types/
│   └── invoice.ts             ← Zod schemas & TypeScript types
├── utils/
│   ├── calculationEngine.ts   ← GST/discount math
│   ├── aiParser.ts            ← Claude API integration
│   └── exportUtils.ts         ← PDF, CSV, URL sharing
├── css/
│   ├── App.css
│   ├── voice-overlay.css
│   ├── invoice-editor.css
│   └── invoice-preview.css
├── App.tsx                    ← Main component
├── main.tsx                   ← Entry point
└── index.css                  ← Global styles
```

---

## 🔧 Key Features Breakdown

### Voice Overlay (VoiceOverlay.tsx)
- Floating pill at bottom of screen
- Uses Web Speech API for STT
- Animated waveform during listening
- 1.2s silence auto-triggers processing
- Shows confirmation before adding data

### Invoice Editor (InvoiceEditor.tsx)
- Collapsible sections (seller, buyer, items, notes)
- Add/remove line items dynamically
- Real-time item total calculations
- Quantity, unit price, discount, GST inputs

### Invoice Preview (InvoicePreview.tsx)
- Professional GST-compliant layout
- Tables for line items and summary
- Color-coded sections
- Amount-to-words conversion (Indian format)
- Print-optimized CSS

### Calculation Engine (calculationEngine.ts)
- Subtotal = qty × unit_price
- Discount = subtotal × (discount_percent / 100)
- Taxable = subtotal - discount
- GST = taxable × (gst_percent / 100)
- Total = taxable + GST

### AI Parser (aiParser.ts)
- Sends natural language to Claude Sonnet 4
- Extracts: client, items, quantities, prices, GST, discounts
- Handles Indian number formats (1,20,000 → 120000)
- Falls back to local regex parser if API fails

---

## 🎨 Customization

### Change Primary Color
Edit `INVOICE_DEFAULTS` in `calculationEngine.ts`:
```typescript
PRIMARY_COLOR: '#1D9E75' // Change this hex color
```

### Add Logo to Invoice
In editor, set:
```
Branding → Logo URL: https://yourlogo.png
```

### Modify Default GST
```typescript
GST_RATE: 18 // Default GST percentage
```

---

## 🚀 Deployment

### Build for Production
```bash
npm run build      # Creates dist/ folder
npm run preview    # Test production build locally
```

### Deploy to Vercel (Free)
```bash
npm install -g vercel
vercel
# Follow prompts to deploy
```

### Deploy to Netlify (Free)
```bash
# Drag dist/ folder to netlify.com
```

---

## 🔐 API Keys

### Getting Anthropic API Key
1. Go to https://console.anthropic.com/
2. Sign up (free $5 trial)
3. Create API key
4. Add to `.env.local`:
   ```
   VITE_ANTHROPIC_API_KEY=sk-ant-...
   ```

---

## 💡 Pro Tips

1. **Voice Commands Are Case-Insensitive**
   - "Add 3 MacBooks" ✅
   - "add 3 macbooks" ✅
   - Both work!

2. **Use Split View (Default)**
   - Shows editor + preview side-by-side
   - No need to toggle between views
   - Real-time feedback

3. **Keyboard Shortcuts**
   - `Ctrl+Shift+I` - Voice (fastest!)
   - `Ctrl+Shift+E` - Editor toggle
   - `Ctrl+Shift+P` - Preview toggle
   - `Ctrl+Shift+X` - PDF export
   - `Ctrl+Shift+L` - Share link

4. **Shareable Links**
   - Contains all invoice data compressed in URL
   - Recipients can view and edit
   - No backend needed
   - Copy and paste anywhere

---

## 🐛 Quick Fixes

### Voice Not Working?
```bash
# 1. Check browser console (F12)
# 2. Grant microphone permission
# 3. Try Chrome/Edge (most compatible)
# 4. Check VITE_ANTHROPIC_API_KEY is set
```

### Dev Server Won't Start?
```bash
# Clear cache and reinstall
npm install
npm run dev
```

### Preview Not Updating?
```bash
# Hard refresh browser
# Ctrl+Shift+R (Windows)
# Cmd+Shift+R (Mac)
```

---

## 📊 Invoice Components

### Seller Section
- Company name
- GSTIN (optional)
- Address
- Email

### Buyer Section
- Company name
- GSTIN (optional)
- Address
- Email

### Line Items (Add Multiple)
- Description/Product name
- HSN Code (optional)
- Quantity
- Unit (pcs, box, kg, ltr, hrs)
- Unit Price
- Discount %
- GST %
- **Auto-calculated**: Subtotal, Discount Amount, Taxable, GST, Total

### Summary (Auto-calculated)
- Subtotal
- Total Discount
- Total Taxable Amount
- Total GST
- **Grand Total**
- Amount in Words

---

## 🎓 For Smart India Hackathon Judges

### Innovation Highlights
✅ **Voice-First UX** - Not just another form app  
✅ **AI Integration** - Real NLP parsing (Claude Sonnet 4)  
✅ **No Backend** - Everything client-side, shareable URLs  
✅ **Professional Output** - GST-compliant, print-ready PDFs  
✅ **Offline Capable** - Works without internet  

### Quick Demo Flow (2 minutes)
1. Press `Ctrl+Shift+I` → Voice overlay appears
2. Say: "Add 2 MacBook Airs, 80000 each, 18% GST for Microsoft India"
3. Click "Yes" → Item added instantly
4. Show split view with editor + preview
5. Press `Ctrl+Shift+X` → PDF downloads
6. Press `Ctrl+Shift+L` → Share link copied

---

## 📞 Troubleshooting Guide

| Issue | Solution |
|-------|----------|
| Dev server won't start | `npm install` then `npm run dev` |
| Voice not working | Check microphone, try Chrome, enable mic permission |
| AI parsing fails | Verify API key in `.env.local`, check Anthropic quota |
| PDF export fails | Ensure preview loaded, try different browser |
| Shareable link doesn't work | Make sure `.env.local` is configured |
| Preview not updating | Hard refresh (Ctrl+Shift+R or Cmd+Shift+R) |

---

## 📈 Next Steps (Future Enhancements)

- [ ] Add real database (Firebase/Supabase)
- [ ] User authentication
- [ ] Invoice templates library
- [ ] Payment gateway integration
- [ ] Multi-language support
- [ ] Real-time collaboration
- [ ] Advanced analytics dashboard
- [ ] Mobile app (React Native)

---

## 🏁 You're All Set!

Your InvoiceForge application is ready to use. Start with the voice commands and explore the split-view editor.

**Remember:**
- `Ctrl+Shift+I` for voice
- `Ctrl+Shift+X` for PDF
- `Ctrl+Shift+L` to share

**Happy invoicing!** 📄✨

---

*InvoiceForge - From Idea to Invoice in Seconds*
