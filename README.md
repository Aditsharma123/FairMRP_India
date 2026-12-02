# FairMRP India

A single-screen, mobile-friendly web application that helps shoppers, commuters, and travelers across India spot illegal Maximum Retail Price (MRP) overcharging, tampered price stickers, and hidden cooling or fridge fees—and generate a ready-to-send National Consumer Helpline (NCH 1915) complaint in seconds.

## Overview

Across Indian retail shops, highway dhabas, railway platforms, bus stands, airports, malls, and cinema halls, pre-packaged goods are frequently sold above their printed MRP or billed with unlawful "cooling" and "chilling" surcharges. **FairMRP India** lets a user snap or upload photos of a product's MRP label and the shop bill, verifies pricing against Indian Legal Metrology rules using multimodal Gemini vision extraction paired with deterministic rupee math, and drafts an editable, privacy-preserving NCH complaint.

### Key Capabilities

- **Dual or Single-Photo Inspection**: Snap directly with a phone camera or upload photos of the product's printed MRP label and shop bill/UPI receipt (or mark that one photo shows both).
- **Legal Metrology Rule Evaluation**:
  - **Sale Above MRP (`Rule 18(2)`)**: Detects billing above the factory-printed MRP (which is inclusive of all taxes).
  - **Cooling / Service Surcharges (`Section 36` & `Rule 18(2)`)**: Flags illegal "cooling", "fridge", or extra service charges added to packaged beverages, water, or dairy.
  - **Tampered Stickers (`Rule 18(3)` & `Rule 6`)**: Flags double-stickered, overwritten, scratched, or marker-obscured MRP labels.
  - **Dine-In Exemption Awareness**: Distinguishes unpacked, freshly prepared restaurant meals from pre-packaged commodities.
- **Deterministic Overcharge Math & Complaint Drafting**: Server-side calculation computes exact INR and percentage overcharges from extracted figures and builds a structured complaint addressed to the National Consumer Helpline (`1915` / WhatsApp `8800001915` / [consumerhelpline.gov.in](https://consumerhelpline.gov.in/)).
- **Built-in Demo Cases**: Includes two client-side canvas-generated sample cases (`₹20 Water billed ₹35` at a highway stall and `Cold Drink + ₹10 Cooling Fee` with sticker tampering at a railway kiosk) for immediate end-to-end testing without physical photos.
- **Accessibility Controls**: Dedicated Accessibility drawer with:
  - **Text Size**: `Normal` (`100%`), `Large` (`114%`), and `Extra Large` (`128%`) root scaling.
  - **High Contrast Mode**: Switches the obsidian smoked-glass interface to opaque `#FFFFFF` cards and `#000000` ink, borders, and switches.
  - **Dyslexia-Friendly Spacing**: Expands letter spacing, word spacing, and line height.
  - **Reduce Motion**: Disables CSS transitions and Motion spring animations (`MotionConfig`).
  - **Read Aloud & Auto-Read Verdict**: Plain-English readout via the Web Speech API (`en-IN`), saved locally on-device (`localStorage`).
- **Privacy & Transparency**: Collects zero personal data (no name, phone number, email, or address fields) and includes an explicit disclaimer that AI image reading can make mistakes.

## Architecture & Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, `motion/react`, `lucide-react`
- **Backend**: Express (`server.ts`) serving both `/api/*` endpoints and Vite middleware in development (or built `dist/` static files in production)
- **AI Integration**: Server-side `@google/genai` SDK calling `gemini-4-hydrogen` with structured JSON schema output (`responseSchema`) and automatic fallback to `gemini-3.1-flash-lite` on transient `503` / `429` availability spikes

### Project Structure

```text
├── server.ts                        # Express + Vite server & POST /api/analyze route
├── index.html                       # Document shell, metadata, fonts (Plus Jakarta Sans & IBM Plex Mono)
├── metadata.json                    # App manifest & camera/server-side Gemini capability declarations
├── src/
│   ├── App.tsx                      # Single-screen layout, upload flow, accessibility state, & results view
│   ├── index.css                    # Obsidian smoked-glass styling & High Contrast / Dyslexia / Reduced Motion overrides
│   ├── components/
│   │   ├── AccessibilityPanel.tsx   # Expandable Accessibility Controls drawer
│   │   ├── PhotoUploadCard.tsx      # Camera/file picker, client-side resize preview, & clear controls
│   │   ├── VerdictPanel.tsx         # Verdict banner, tabular INR breakdown, & Legal Metrology rule cards
│   │   └── ComplaintDraft.tsx       # Editable NCH complaint box, clipboard copy, & 1915 submission guide
│   └── utils/
│       ├── metrology.ts             # Overcharge math, violation evaluator, NCH draft builder, & submission validator
│       ├── metrology.test.ts        # Node unit tests for metrology rules & math
│       ├── accessibility.ts         # Preference normalization, root scaling, & spoken verdict script builder
│       ├── accessibility.test.ts    # Node unit tests for accessibility helpers
│       ├── imageHelper.ts           # Client-side image compression/resizing (max 1400px)
│       ├── sampleImages.ts          # Canvas-rendered sample MRP & bill images
│       └── appleMotion.ts           # Shared Motion spring physics presets
```

## Getting Started

### Prerequisites

- Node.js 20+
- A Gemini API key set in `GEMINI_API_KEY`

### Installation & Local Development

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment variables based on `.env.example`:
   ```bash
   GEMINI_API_KEY="your_gemini_api_key"
   ```

3. Start the full-stack server (Express + Vite on port `3000`):
   ```bash
   npm run dev
   ```
   The app will be available at `http://localhost:3000`.

### Scripts & Verification

- **Run unit tests**:
  ```bash
  npx --yes tsx --test src/utils/metrology.test.ts src/utils/accessibility.test.ts
  ```
- **Type-check (`tsc --noEmit`)**:
  ```bash
  npm run lint
  ```
- **Production build & start**:
  ```bash
  npm run build
  npm start
  ```

## Disclaimer

This tool assists shoppers by extracting visible pricing details with AI and mapping them to Indian Legal Metrology rules. Blurry photos, glare, or crumpled thermal receipts can be misread—always double-check the printed MRP, billed amount, and seller details before submitting a formal complaint.
