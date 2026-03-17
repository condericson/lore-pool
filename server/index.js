import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import axios from 'axios';
import { fileURLToPath } from 'url';

const app = express();
export default app;
const PORT = process.env.PORT || 3000;
const MANAPOOL_BASE = 'https://manapool.com/api/v1';

// ── Middleware ──────────────────────────────────────────────────────────────
app.use(express.json());
app.use(cors({
  origin: ['http://localhost:4200'],
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type'],
}));

// ── ManaPool auth headers (injected server-side, never exposed to browser) ──
function manapoolHeaders() {
  return {
    'x-email': process.env.MANAPOOL_EMAIL ?? '',
    'x-access-token': process.env.MANAPOOL_TOKEN ?? '',
    'Accept': 'application/json',
  };
}

// ── GET /api/health ─────────────────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

/**
 * GET /api/products/singles?scryfall_ids=uuid1,uuid2,...
 *
 * Accepts up to 100 Scryfall IDs (comma-separated or repeated params).
 * Calls ManaPool GET /products/singles and returns a map of:
 *   { scryfallId: lowestPriceCents }
 *
 * Cards not listed on ManaPool are omitted from the response.
 */
app.get('/api/products/singles', async (req, res) => {
  try {
    // Support both ?scryfall_ids=a,b,c and ?scryfall_ids=a&scryfall_ids=b
    // Express (via qs) can parse query params as strings, arrays, or nested objects.
    // We normalize everything to a flat string[] before processing.
    let ids = [];
    console.log('[ManaPool Proxy] Raw Query:', JSON.stringify(req.query));

    if (req.query.scryfall_ids) {
      let raw;
      if (Array.isArray(req.query.scryfall_ids)) {
        raw = req.query.scryfall_ids;
      } else if (typeof req.query.scryfall_ids === 'object' && req.query.scryfall_ids !== null) {
        // Handle indexed objects from qs parser: { "0": "...", "1": "..." }
        raw = Object.values(req.query.scryfall_ids);
      } else {
        raw = [req.query.scryfall_ids];
      }

      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

      ids = raw
        .flatMap(id => String(id).split(',').map(s => s.trim()))
        .filter(id => {
          const isValid = uuidRegex.test(id);
          if (!isValid && id) {
            console.warn(`[ManaPool Proxy] Dropping invalid UUID: "${id}"`);
          }
          return isValid;
        });
    }

    const rawQuality = String(req.query.quality || 'ANY').toUpperCase();
    const rawFinish = String(req.query.finish || 'NON').toUpperCase();

    // Map labels to codes if needed
    const quality = rawQuality.includes('NEAR MINT') ? 'NM' : (rawQuality.includes('LIGHTLY PLAYED') ? 'LP' : rawQuality);
    const finish = rawFinish.includes('FOIL') && !rawFinish.includes('NON') ? 'FO' : (rawFinish.includes('NON') ? 'NON' : rawFinish);

    console.log(`[ManaPool Proxy] Processed ${ids.length} valid UUIDs. Prefs original: Q=${rawQuality}, F=${rawFinish} -> Mapped: Q=${quality}, F=${finish}`);

    if (ids.length === 0) {
      console.warn('[ManaPool Proxy] No valid IDs found, returning 400.');
      return res.status(400).json({ error: 'At least one valid scryfall_id is required.' });
    }
    if (ids.length > 100) {
      return res.status(400).json({ error: 'Maximum 100 scryfall_ids per request.' });
    }

    // Build query string — ManaPool expects repeated params: ?scryfall_ids=a&scryfall_ids=b
    const params = new URLSearchParams();
    ids.forEach(id => params.append('scryfall_ids', id));

    const mpRes = await axios.get(`${MANAPOOL_BASE}/products/singles`, {
      params,
      headers: manapoolHeaders(),
    });

    const data = mpRes.data?.data ?? [];

    // Build map: scryfallId → specific price in cents based on preferences
    const priceMap = {};
    for (const product of data) {
      const scryfallId = product.scryfall_id;
      if (!scryfallId) continue;

      let price = null;
      let inventoryId = null;

      if (finish === 'FO') {
        if (quality === 'NM') price = product.price_cents_nm_foil;
        else if (quality === 'LP') price = product.price_cents_lp_plus_foil;
        else price = product.price_cents_foil;
      } else if (finish === 'NON') {
        if (quality === 'NM') price = product.price_cents_nm_nonfoil;
        else if (quality === 'LP') price = product.price_cents_lp_plus_nonfoil;
        else price = product.price_cents_nonfoil;
      } else {
        // ANY finish
        if (quality === 'NM') price = product.price_cents_nm;
        else if (quality === 'LP') price = product.price_cents_lp_plus;
        else price = product.price_cents;
      }

      // ── Fallback logic: If top-level fields didn't provide a price, scan variants ──
      const variants = product.variants || [];
      const matching = variants.filter(v => {
        const finishMatch = finish === 'ANY' || v.finish_id === finish;
        const qualityMatch = quality === 'ANY' ||
          (quality === 'NM' && v.condition_id === 'NM') ||
          (quality === 'LP' && (v.condition_id === 'NM' || v.condition_id === 'LP'));
        return finishMatch && qualityMatch && v.low_price > 0;
      });

      if (price === null || price === undefined) {
        if (matching.length > 0) {
          const cheapest = matching.reduce((min, v) => v.low_price < min.low_price ? v : min, matching[0]);
          price = cheapest.low_price;
          inventoryId = cheapest.product_id;
        }
      } else if (matching.length > 0) {
        // If we have a price but need the ID, pick the cheapest matching variant's ID
        const cheapest = matching.reduce((min, v) => v.low_price < min.low_price ? v : min, matching[0]);
        inventoryId = cheapest.product_id;
      }

      if (price) {
        priceMap[scryfallId] = price;
        if (inventoryId) {
          priceMap[`${scryfallId}_inventory_id`] = inventoryId;
        }
      } else {
        console.warn(`[ManaPool Proxy] No matching variants/prices found for card: ${product.name} (${scryfallId})`);
      }

      // Also attach the ManaPool product URL for buy links
      if (!priceMap[`${scryfallId}_url`] && product.url) {
        priceMap[`${scryfallId}_url`] = product.url;
      }
    }

    console.log(`[ManaPool Proxy] Successfully priced ${Object.keys(priceMap).filter(k => !k.endsWith('_url')).length} cards.`);
    res.json({ prices: priceMap });
  } catch (err) {
    const status = err?.response?.status ?? 500;
    const errorBody = err?.response?.data;

    console.error(`[ManaPool Proxy Error] HTTP ${status}`);
    if (errorBody) {
      console.error('Body:', JSON.stringify(errorBody, null, 2));
    } else {
      console.error('Message:', err.message);
    }

    res.status(status).json({
      error: 'Failed to fetch prices from ManaPool.',
      details: errorBody ?? err.message,
    });
  }
});

/**
 * POST /api/orders/pending
 * 
 * Create a pending order on ManaPool.
 * Request body: { line_items: [{ inventory_id: string, quantity_selected: number }] }
 */
app.post('/api/orders/pending', async (req, res) => {
  try {
    console.log('[ManaPool Proxy] Creating pending order with', req.body.line_items?.length, 'items');

    // Augment request with hardcoded shipping address as requested by user
    const orderRequest = {
      ...req.body,
      shipping_address: {
        line1: '129 Piedmont Lane',
        city: 'Woodstock',
        state: 'GA',
        postal_code: '30189',
        country: 'US'
      }
    };

    const mpRes = await axios.post(`${MANAPOOL_BASE}/buyer/orders/pending-orders`, orderRequest, {
      headers: manapoolHeaders(),
    });
    console.log(mpRes);

    res.json(mpRes.data);
  } catch (err) {
    const status = err?.response?.status ?? 500;
    const errorBody = err?.response?.data;

    console.error(`[ManaPool Proxy Order Error] HTTP ${status}`, JSON.stringify(errorBody));
    res.status(status).json({
      error: 'Failed to create pending order on ManaPool.',
      details: errorBody ?? err.message,
    });
  }
});

// ── Start ───────────────────────────────────────────────────────────────────
const isMain = process.argv[1] && (process.argv[1] === fileURLToPath(import.meta.url));

if (isMain) {
  app.listen(PORT, () => {
    console.log(`🧙 Lore-to-Commander server running at http://localhost:${PORT}`);
    console.log(`   ManaPool auth: ${process.env.MANAPOOL_EMAIL ? '✅ configured' : '⚠️  NOT configured (set MANAPOOL_EMAIL + MANAPOOL_TOKEN in .env)'}`);
  });
}
