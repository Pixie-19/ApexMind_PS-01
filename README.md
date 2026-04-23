InvoiceForge

InvoiceForge is a voice-first invoice generation engine for fast GST-compliant billing, live editing, AI-assisted parsing, and shareable invoice links. It runs as a client-side React app for the core workflow.

## What It Does

- Captures voice commands through a Wispr-style overlay
- Converts natural language into structured invoice data
- Lets users edit invoices with live calculations
- Renders a professional invoice preview for export
- Supports PDF, CSV, and shareable URL output

## Mermaid Overview

### System Architecture

```mermaid
flowchart LR
  Voice[Voice Overlay] --> Parser[AI Parser]
  Parser --> State[Invoice State]
  Editor[Live Editor] --> State
  State --> Preview[Invoice Preview]
  State --> Export[PDF / CSV / Share Link]
  Parser --> Fallback[Local Parser Fallback]
```

### Voice Command Flow

```mermaid
sequenceDiagram
  participant User
  participant Overlay as Voice Overlay
  participant AI as Gemini API
  participant App as Invoice State

  User->>Overlay: Speak command
  Overlay->>AI: Send transcript + context
  AI-->>Overlay: Structured invoice JSON
  Overlay->>App: Confirm and merge changes
  App-->>User: Update editor and preview
```

### Data Flow

```mermaid
flowchart TD
  Input[Command or Edit] --> Normalize[Normalize and validate]
  Normalize --> Calc[Recalculate totals]
  Calc --> Render[Render preview]
  Calc --> Exportable[Make PDF / CSV / link]
```

## Core Screens

- Voice overlay for speaking invoice commands
- Editor for manual invoice changes
- Preview for print-ready invoice output
- Export actions for PDF, CSV, and shareable links

## Tech Stack

- React
- TypeScript
- Vite
- Framer Motion
- Web Speech API
- Google Gemini API
- html2canvas
- jsPDF
- Zod
- LZ-string

## Setup

1. Install dependencies.
2. Create a `.env.local` file.
3. Add your Gemini API key to `VITE_GEMINI_API_KEY`.
4. Start the development server.

```bash
npm install
npm run dev
```

## Environment Variables

Set the API key used by the parser:

```env
VITE_GEMINI_API_KEY=
```

## Keyboard Shortcuts

- `Ctrl+Shift+I` or `Cmd+Shift+I` opens the voice overlay
- `Ctrl+Shift+E` toggles the editor layout
- `Ctrl+Shift+P` toggles the preview layout
- `Ctrl+Shift+X` exports as PDF
- `Ctrl+Shift+L` generates a shareable link
- `Esc` closes the voice overlay

## How the Parser Works

- Uses Gemini for natural language extraction
- Falls back to a local parser when the API is unavailable
- Normalizes item totals, GST, and discounts before saving to state

## Troubleshooting

- If the app does not start, reinstall dependencies and restart Vite.
- If voice input fails, check browser microphone permissions.
- If AI parsing fails, verify the Gemini API key in `.env.local`.

## Project Structure

```text
src/
├── components/
├── css/
├── types/
├── utils/
├── App.tsx
├── main.tsx
└── index.css
```

## License

Built for ApexMind Problem Statement 01.

