import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  buildNchComplaintDraft,
  calculateOverchargeSummary,
  evaluateLegalMetrologyViolations,
  validatePhotoSubmission,
  type MetrologyAnalysisResult,
  type PurchaseContext,
  PURCHASE_CONTEXT_LABELS,
} from './src/utils/metrology.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function parseDataUrl(dataUrl: string): { mimeType: string; data: string } | null {
  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(dataUrl.trim());
  if (!match) {
    return null;
  }
  return {
    mimeType: match[1],
    data: match[2],
  };
}

interface GeminiExtractedData {
  printedMrp: number | null;
  billedTotal: number | null;
  coolingOrExtraFee: number | null;
  extraFeeLabel: string;
  stickerTampered: boolean;
  tamperingNotes: string;
  isUnpackedServedFood: boolean;
  itemName: string;
  shopName: string;
  shopLocation: string;
  billDate: string;
  plainEnglishSummary: string;
  confidenceNote: string;
}

const VALID_CONTEXTS = new Set<PurchaseContext>([
  'retail_shop',
  'highway_stall',
  'railway_bus_hub',
  'airport_mall',
  'cinema_event',
]);

async function createServer() {
  const app = express();

  app.use(express.json({ limit: '20mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/analyze', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        res.status(500).json({
          error:
            'Gemini API key is not configured on the server. Please add GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const body = req.body as {
        mrpImage?: string | null;
        billImage?: string | null;
        singlePhotoShowsBoth?: boolean;
        purchaseContext?: PurchaseContext;
      };

      const mrpImage = typeof body.mrpImage === 'string' ? body.mrpImage : null;
      const billImage = typeof body.billImage === 'string' ? body.billImage : null;
      const singlePhotoShowsBoth = Boolean(body.singlePhotoShowsBoth);
      const purchaseContext: PurchaseContext = VALID_CONTEXTS.has(
        body.purchaseContext as PurchaseContext,
      )
        ? (body.purchaseContext as PurchaseContext)
        : 'retail_shop';

      const validation = validatePhotoSubmission({
        mrpImage,
        billImage,
        singlePhotoShowsBoth,
      });

      if (!validation.valid) {
        res.status(400).json({ error: validation.message });
        return;
      }

      const parts: Array<
        { inlineData: { mimeType: string; data: string } } | { text: string }
      > = [];

      if (mrpImage) {
        const parsedMrp = parseDataUrl(mrpImage);
        if (!parsedMrp) {
          res.status(400).json({ error: 'The MRP label photo format is not valid.' });
          return;
        }
        parts.push({ text: 'Photo 1 (Product MRP label / package):' });
        parts.push({ inlineData: parsedMrp });
      }

      if (billImage) {
        const parsedBill = parseDataUrl(billImage);
        if (!parsedBill) {
          res.status(400).json({ error: 'The shop bill photo format is not valid.' });
          return;
        }
        parts.push({ text: 'Photo 2 (Shop bill / receipt):' });
        parts.push({ inlineData: parsedBill });
      }

      parts.push({
        text: [
          `Purchase context selected by user: ${PURCHASE_CONTEXT_LABELS[purchaseContext]}.`,
          singlePhotoShowsBoth
            ? 'The user indicated that a single uploaded photo shows both the MRP label and the shop bill.'
            : 'Compare the product MRP label photo and the shop bill photo.',
          'Extract the exact printed MRP, total amount billed for this packaged product, any extra cooling/chilling/fridge/service fee, and whether the MRP sticker appears tampered, overwritten, smudged, or double-stickered.',
          'Do not invent or guess personal details like customer name, phone, or email.',
        ].join(' '),
      });

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const runModel = (model: string) =>
        ai.models.generateContent({
          model,
          contents: { parts },
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            systemInstruction: [
              'You are an Indian Legal Metrology consumer rights assistant.',
              'Your job is to inspect photos of a product MRP label and a shop bill/receipt, and extract pricing facts accurately in plain English.',
              'Under the Legal Metrology Act, 2009 and Legal Metrology (Packaged Commodities) Rules, 2011 in India:',
              '- Rule 18(2): No retail dealer or person (including shops, highway stalls, railway stations, bus stands, airports, malls, or cinemas) can sell any pre-packaged commodity above the printed MRP (Maximum Retail Price, inclusive of all taxes).',
              '- Cooling, chilling, refrigeration, or extra service fees on top of MRP for packaged beverages/water/snacks are illegal.',
              '- Rule 18(3): Altering, erasing, smudging, scratching out, or pasting a higher sticker over the original printed MRP is illegal.',
              '- Exception: Unpacked food/beverages prepared and served by a restaurant or hotel on premises are not covered by MRP rules.',
              'If a number is not visible or illegible, return null for that number and explain clearly in confidenceNote.',
            ].join('\n'),
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                printedMrp: {
                  type: Type.NUMBER,
                  nullable: true,
                  description:
                    'Printed Maximum Retail Price (MRP) in INR on the product package, or null if unreadable.',
                },
                billedTotal: {
                  type: Type.NUMBER,
                  nullable: true,
                  description:
                    'Total price charged to the shopper for this packaged item on the bill (including any cooling/chilling/extra fee for this item), or null if unreadable.',
                },
                coolingOrExtraFee: {
                  type: Type.NUMBER,
                  nullable: true,
                  description:
                    'Separate cooling, chilling, fridge, or service fee amount in INR charged on the packaged item, or 0 if none.',
                },
                extraFeeLabel: {
                  type: Type.STRING,
                  description:
                    'Label of any extra fee shown on the bill (e.g., "Cooling Charge", "Fridge Fee"), or empty string if none.',
                },
                stickerTampered: {
                  type: Type.BOOLEAN,
                  description:
                    'True if the MRP label shows double stickers, pasted-over price, black marker, scratching, or altered MRP digits.',
                },
                tamperingNotes: {
                  type: Type.STRING,
                  description:
                    'Plain-English description of any sticker tampering seen, or empty string if none.',
                },
                isUnpackedServedFood: {
                  type: Type.BOOLEAN,
                  description:
                    'True only if the bill is clearly for unpacked freshly cooked/served restaurant meals rather than a packaged MRP item.',
                },
                itemName: {
                  type: Type.STRING,
                  description: 'Plain-English name of the product.',
                },
                shopName: {
                  type: Type.STRING,
                  description: 'Seller or shop name shown on the bill, or empty string if unclear.',
                },
                shopLocation: {
                  type: Type.STRING,
                  description: 'Location, highway, station, or address shown on the bill, or empty string.',
                },
                billDate: {
                  type: Type.STRING,
                  description: 'Purchase date shown on the bill, or empty string.',
                },
                plainEnglishSummary: {
                  type: Type.STRING,
                  description:
                    '2-3 short sentences in plain everyday English explaining what the photos show and whether it violates Legal Metrology rules.',
                },
                confidenceNote: {
                  type: Type.STRING,
                  description:
                    'Short plain-English warning if any text or number in the photos was blurry, cut off, or hard to read, otherwise empty string.',
                },
              },
              required: [
                'printedMrp',
                'billedTotal',
                'coolingOrExtraFee',
                'extraFeeLabel',
                'stickerTampered',
                'tamperingNotes',
                'isUnpackedServedFood',
                'itemName',
                'shopName',
                'shopLocation',
                'billDate',
                'plainEnglishSummary',
                'confidenceNote',
              ],
            },
          },
        });

      const generateWithRetry = async () => {
        const modelsToTry = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
        let lastError: unknown;
        for (let i = 0; i < modelsToTry.length; i++) {
          try {
            return await runModel(modelsToTry[i]);
          } catch (err) {
            lastError = err;
            const errStr = err instanceof Error ? err.message : String(err);
            const isTransient =
              errStr.includes('503') ||
              errStr.includes('UNAVAILABLE') ||
              errStr.includes('high demand') ||
              errStr.includes('429') ||
              errStr.includes('RESOURCE_EXHAUSTED');
            if (!isTransient || i === modelsToTry.length - 1) {
              throw err;
            }
          }
        }
        throw lastError;
      };

      const response = await generateWithRetry();

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({
          error: 'Could not read a response from the AI image checker. Please try again.',
        });
        return;
      }

      const extracted = JSON.parse(rawText) as GeminiExtractedData;

      const math = calculateOverchargeSummary(
        extracted.printedMrp,
        extracted.billedTotal,
        extracted.coolingOrExtraFee,
      );

      const violations = evaluateLegalMetrologyViolations({
        math,
        stickerTampered: Boolean(extracted.stickerTampered),
        tamperingNotes: extracted.tamperingNotes,
        extraFeeLabel: extracted.extraFeeLabel,
        isUnpackedServedFood: Boolean(extracted.isUnpackedServedFood),
      });

      let verdict: MetrologyAnalysisResult['verdict'] = 'UNCLEAR';
      let headline = 'Could not confirm the MRP or bill price clearly';

      if (violations.length > 0) {
        verdict = 'VIOLATION';
        if (math.isOvercharged) {
          headline = `Illegal Overcharge Found: ₹${math.overchargeAmount.toLocaleString('en-IN')} extra`;
        } else if (extracted.stickerTampered) {
          headline = 'Tampered MRP Sticker Suspected';
        } else {
          headline = 'Illegal Extra Fee Detected';
        }
      } else if (math.mrp !== null && math.billedAmount !== null) {
        verdict = 'COMPLIANT';
        headline = 'Price Matches Printed MRP';
      }

      const complaintDraft = buildNchComplaintDraft({
        itemName: extracted.itemName,
        shopName: extracted.shopName,
        shopLocation: extracted.shopLocation,
        billDate: extracted.billDate,
        purchaseContext,
        math,
        extraFeeLabel: extracted.extraFeeLabel,
        stickerTampered: Boolean(extracted.stickerTampered),
        tamperingNotes: extracted.tamperingNotes,
        violations,
      });

      const result: MetrologyAnalysisResult = {
        verdict,
        headline,
        summary: extracted.plainEnglishSummary,
        itemName: extracted.itemName || 'Packaged item',
        shopName: extracted.shopName || '',
        shopLocation: extracted.shopLocation || '',
        billDate: extracted.billDate || '',
        extraFeeLabel: extracted.extraFeeLabel || '',
        stickerTampered: Boolean(extracted.stickerTampered),
        tamperingNotes: extracted.tamperingNotes || '',
        math,
        violations,
        complaintDraft,
        confidenceNote: extracted.confidenceNote || '',
      };

      res.json(result);
    } catch (error) {
      const rawMessage =
        error instanceof Error ? error.message : 'Unexpected error analyzing photos.';
      console.error('Error in /api/analyze:', error);

      if (
        rawMessage.includes('503') ||
        rawMessage.includes('UNAVAILABLE') ||
        rawMessage.includes('high demand')
      ) {
        res.status(503).json({
          error:
            'The AI price checker is temporarily busy due to high demand. Please wait a few seconds and tap "Check Price & Draft Complaint" again.',
        });
        return;
      }

      if (rawMessage.includes('429') || rawMessage.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error:
            'Daily AI usage limit was reached right now. Please wait a minute and try again.',
        });
        return;
      }

      if (rawMessage.includes('403') || rawMessage.includes('API_KEY_INVALID')) {
        res.status(403).json({
          error:
            'The Gemini API key could not be verified. Please check your key in Settings > Secrets.',
        });
        return;
      }

      res.status(500).json({
        error:
          'Could not finish checking these photos right now. Please try again with clear, well-lit photos.',
      });
    }
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`FairMRP India server running on http://localhost:${PORT}`);
  });
}

createServer();
