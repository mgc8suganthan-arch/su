import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const MODEL = 'gemini-helium';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

function extractCitations(interaction: any): Array<{ url: string; title?: string }> {
  const seen = new Set<string>();
  const sources: Array<{ url: string; title?: string }> = [];

  for (const step of interaction?.steps ?? []) {
    if (step?.type === 'model_output') {
      for (const block of step?.content ?? []) {
        if (block?.type === 'text') {
          for (const ann of block?.annotations ?? []) {
            if (ann?.type === 'url_citation' && ann?.url && !seen.has(ann.url)) {
              seen.add(ann.url);
              sources.push({
                url: ann.url,
                title: ann.title || undefined,
              });
            }
          }
        }
      }
    }
  }

  return sources;
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 503,
      message: 'GEMINI_API_KEY is not configured in Secrets. Add a Gemini API key in Settings > Secrets.',
    };
  }
  if (raw.includes('403') || raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'Gemini API authentication failed. Check your API key in Settings > Secrets.',
    };
  }
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'Gemini API rate limit reached. Please wait a moment and try again.',
    };
  }
  return {
    status: 500,
    message: raw || 'Failed to complete AI shopping request.',
  };
}

const searchResultSchema = {
  type: 'object',
  properties: {
    summary: {
      type: 'string',
      description: 'Concise 1-2 sentence buying summary tailored to Indian buyers and the stated budget.',
    },
    products: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          brand: { type: 'string' },
          category: { type: 'string' },
          tagline: { type: 'string' },
          matchScore: { type: 'integer' },
          matchBreakdown: {
            type: 'object',
            properties: {
              valueForMoney: { type: 'integer' },
              specFit: { type: 'integer' },
              storeReliability: { type: 'integer' },
              deliverySpeed: { type: 'integer' },
            },
            required: ['valueForMoney', 'specFit', 'storeReliability', 'deliverySpeed'],
          },
          matchReasons: {
            type: 'array',
            items: { type: 'string' },
          },
          specs: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                label: { type: 'string' },
                value: { type: 'string' },
              },
              required: ['label', 'value'],
            },
          },
          storeOffers: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                store: { type: 'string' },
                priceInr: { type: 'integer' },
                mrpInr: { type: 'integer' },
                bankOffer: { type: 'string' },
                deliveryNote: { type: 'string' },
                inStock: { type: 'boolean' },
                reliabilityNote: { type: 'string' },
                url: { type: 'string' },
              },
              required: [
                'store',
                'priceInr',
                'mrpInr',
                'bankOffer',
                'deliveryNote',
                'inStock',
                'reliabilityNote',
                'url',
              ],
            },
          },
          bestStore: { type: 'string' },
          bestPriceInr: { type: 'integer' },
          mrpInr: { type: 'integer' },
          priceTrend: {
            type: 'string',
            enum: ['Near 90-day low', 'Typical street price', 'Above average'],
          },
        },
        required: [
          'id',
          'name',
          'brand',
          'category',
          'tagline',
          'matchScore',
          'matchBreakdown',
          'matchReasons',
          'specs',
          'storeOffers',
          'bestStore',
          'bestPriceInr',
          'mrpInr',
          'priceTrend',
        ],
      },
    },
  },
  required: ['summary', 'products'],
};

const comparisonSchema = {
  type: 'object',
  properties: {
    overallWinnerId: { type: 'string' },
    overallWinnerName: { type: 'string' },
    valueWinnerName: { type: 'string' },
    summary: { type: 'string' },
    indianMarketCaveats: {
      type: 'array',
      items: { type: 'string' },
    },
    productNotes: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          productId: { type: 'string' },
          productName: { type: 'string' },
          bestFor: { type: 'string' },
          tradeOff: { type: 'string' },
        },
        required: ['productId', 'productName', 'bestFor', 'tradeOff'],
      },
    },
  },
  required: [
    'overallWinnerId',
    'overallWinnerName',
    'valueWinnerName',
    'summary',
    'indianMarketCaveats',
    'productNotes',
  ],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, hasGeminiKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.post('/api/shop/search', async (req, res) => {
    const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    const maxBudgetInr =
      typeof req.body?.maxBudgetInr === 'number' && req.body.maxBudgetInr > 0
        ? req.body.maxBudgetInr
        : null;
    const focus = typeof req.body?.focus === 'string' ? req.body.focus : 'balanced';

    if (!query) {
      return res.status(400).json({ error: 'Please enter a product or shopping need.' });
    }
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is missing. Configure it in Settings > Secrets to run live AI searches.',
      });
    }

    try {
      const budgetText = maxBudgetInr
        ? `Strict maximum budget: ₹${maxBudgetInr.toLocaleString('en-IN')} INR.`
        : 'No hard maximum budget specified; cover sensible value-to-flagship options in INR.';

      const focusLabelMap: Record<string, string> = {
        balanced: 'Balance price value, product quality, warranty reliability, and delivery speed.',
        lowest_price: 'Prioritize lowest effective checkout price and bank/card discounts.',
        fast_delivery: 'Prioritize metro next-day delivery, Prime/Assured stock, and physical store pickup.',
        official_warranty: 'Prioritize authorized brand stores, Croma, Reliance Digital, and clear India warranty coverage.',
      };

      const researchPrompt = [
        `Research 4 to 5 real products currently sold in India matching this buyer brief: "${query}".`,
        budgetText,
        `Buyer priority: ${focusLabelMap[focus] || focusLabelMap.balanced}`,
        `Find real Indian e-commerce prices in INR (₹) across major Indian stores such as Amazon.in, Flipkart, Croma, Reliance Digital, Tata Cliq, Vijay Sales, Myntra, Ajio, Nykaa, Decathlon.in, or official brand India stores.`,
        `For each product, include exact model name, brand, key specs, MRP vs current selling price across 3–4 Indian stores, realistic card/bank offers, delivery timing, warranty/seller reliability notes, and official store domain URLs.`,
      ].join('\n');

      // Step 1: Grounded Indian retail research via Google Search
      const researchInteraction = await ai.interactions.create({
        model: MODEL,
        input: researchPrompt,
        system_instruction:
          'You are an expert Indian consumer product researcher. Always report real Indian market models and realistic INR prices grounded in live web search.',
        tools: [{ type: 'google_search' }],
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const groundedNotes = researchInteraction.output_text ?? '';
      const sources = extractCitations(researchInteraction);

      // Step 2: Convert grounded research into strictly validated JSON for the comparison UI
      const structuringInteraction = await ai.interactions.create({
        model: MODEL,
        input: [
          `Buyer query: "${query}"`,
          budgetText,
          `Priority focus: ${focus}`,
          '',
          'Grounded Indian retail research:',
          groundedNotes,
          '',
          'Synthesize 4 to 5 real products from the research above into clean structured JSON.',
          'Ensure every storeOffers entry uses realistic INR integers (no decimals), valid store names (Amazon.in, Flipkart, Croma, Reliance Digital, Tata Cliq, Vijay Sales, Myntra, etc.), and realistic store base URLs (e.g., https://www.amazon.in, https://www.flipkart.com, https://www.croma.com).',
          'Sort storeOffers by priceInr ascending and set bestStore and bestPriceInr to the lowest in-stock offer (or lowest offer overall).',
          'Score matchScore (0-100) honestly based on budget fit, spec fit, and Indian store availability.',
        ].join('\n'),
        system_instruction:
          'Return only valid JSON matching the schema. All prices must be integers in INR (₹). Keep matchReasons crisp (max 3 per product) and specs concise (3–4 items).',
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: searchResultSchema,
        },
        generation_config: { thinking_level: 'minimal' },
        store: false,
      });

      const rawJson = structuringInteraction.output_text?.trim() || '{}';
      const parsed = JSON.parse(rawJson);

      const products = Array.isArray(parsed.products)
        ? parsed.products.map((p: any, index: number) => {
            const offers = Array.isArray(p.storeOffers)
              ? [...p.storeOffers].sort((a, b) => (a.priceInr || 0) - (b.priceInr || 0))
              : [];
            const inStockLowest = offers.find((o) => o.inStock) || offers[0];
            return {
              ...p,
              id: p.id || `product-${Date.now()}-${index}`,
              storeOffers: offers,
              bestStore: inStockLowest?.store || p.bestStore || 'Amazon.in',
              bestPriceInr: inStockLowest?.priceInr || p.bestPriceInr || 0,
              mrpInr: p.mrpInr || inStockLowest?.mrpInr || inStockLowest?.priceInr || 0,
            };
          })
        : [];

      return res.json({
        query,
        summary: parsed.summary || 'Compared matching products across Indian retailers.',
        products,
        sources: sources.slice(0, 8),
        searchedAt: new Date().toISOString(),
      });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      return res.status(status).json({ error: message });
    }
  });

  app.post('/api/shop/compare', async (req, res) => {
    const products = Array.isArray(req.body?.products) ? req.body.products : [];
    const userNeed = typeof req.body?.userNeed === 'string' ? req.body.userNeed.trim() : '';

    if (products.length < 2) {
      return res.status(400).json({ error: 'Select at least 2 products to compare.' });
    }
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is missing. Configure it in Settings > Secrets to generate AI verdicts.',
      });
    }

    try {
      const compactProducts = products.slice(0, 3).map((p: any) => ({
        id: p.id,
        name: p.name,
        brand: p.brand,
        category: p.category,
        bestStore: p.bestStore,
        bestPriceInr: p.bestPriceInr,
        mrpInr: p.mrpInr,
        matchScore: p.matchScore,
        specs: p.specs,
        matchReasons: p.matchReasons,
      }));

      const interaction = await ai.interactions.create({
        model: MODEL,
        input: [
          userNeed ? `Buyer goal: ${userNeed}` : 'Buyer goal: Choose the smartest buy in India among these options.',
          'Products to compare:',
          JSON.stringify(compactProducts, null, 2),
        ].join('\n\n'),
        system_instruction:
          'You are an objective Indian consumer buying advisor. Compare these products clearly, highlighting practical Indian ownership realities (service center reach, card discount caveats, open-box delivery, and long-term value).',
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: comparisonSchema,
        },
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const verdict = JSON.parse(interaction.output_text?.trim() || '{}');
      return res.json(verdict);
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      return res.status(status).json({ error: message });
    }
  });

  app.post('/api/shop/ask', async (req, res) => {
    const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
    const activeProduct = req.body?.activeProduct ?? null;
    const contextSummary = typeof req.body?.contextSummary === 'string' ? req.body.contextSummary : '';

    if (!question) {
      return res.status(400).json({ error: 'Please enter a question for the shopping advisor.' });
    }
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is missing. Configure it in Settings > Secrets to ask the AI advisor.',
      });
    }

    try {
      const promptParts = [
        activeProduct
          ? `Active product under review: ${activeProduct.name} (${activeProduct.brand}) — Best Price ₹${Number(
              activeProduct.bestPriceInr || 0
            ).toLocaleString('en-IN')} at ${activeProduct.bestStore}. Specs: ${JSON.stringify(activeProduct.specs ?? [])}.`
          : '',
        contextSummary ? `Current search context: ${contextSummary}` : '',
        `User question: ${question}`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const interaction = await ai.interactions.create({
        model: MODEL,
        input: promptParts,
        system_instruction:
          'You are FindWise, a sharp, practical Indian personal shopping advisor. Answer concisely in 2–4 crisp sentences or short bullets using INR (₹). Mention Indian retailer caveats (warranty, bank card offers, open-box delivery, authorized sellers) when relevant.',
        tools: [{ type: 'google_search' }],
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      return res.json({
        answer: interaction.output_text?.trim() || 'No response returned.',
        sources: extractCitations(interaction).slice(0, 5),
      });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      return res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FindWise server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start FindWise server:', err);
  process.exit(1);
});
