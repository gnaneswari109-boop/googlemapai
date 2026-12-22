import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Lazy shared server-side Gemini client so container startup never fails before listening on PORT
let aiClient: GoogleGenAI | null = null;
function getAiClient(): GoogleGenAI {
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return aiClient;
}

const app = express();
app.use(express.json({ limit: '1mb' }));

interface GroundedPlace {
  name?: string;
  url: string;
  reviewSnippets?: string[];
}

interface WebSource {
  title?: string;
  url: string;
}

function getApiErrorInfo(err: unknown): { status: number; message: string; code?: string } {
  const error = err as { status?: number; code?: string | number; message?: string };
  const rawMessage = error?.message || 'An unexpected server error occurred.';
  const lower = rawMessage.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || error?.status === 403) {
    return {
      status: 403,
      code: 'API_KEY_INVALID',
      message: 'Please verify your Gemini API key in Settings > Secrets and try again.',
    };
  }
  if (lower.includes('resource_exhausted') || error?.status === 429) {
    return {
      status: 429,
      code: 'RESOURCE_EXHAUSTED',
      message: 'Rate limit or quota reached for AI travel planning. Please wait a moment and retry.',
    };
  }
  return {
    status: typeof error?.status === 'number' && error.status >= 400 && error.status < 600 ? error.status : 500,
    message: rawMessage,
  };
}

function extractReviewStrings(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && item.trim()) {
      out.push(item.trim());
    } else if (item && typeof item === 'object') {
      const obj = item as { text?: string; snippet?: string; content?: string };
      const text = obj.text || obj.snippet || obj.content;
      if (typeof text === 'string' && text.trim()) out.push(text.trim());
    }
  }
  return out.slice(0, 2);
}

const groundingCooldownUntil: Record<'maps' | 'search', number> = {
  maps: 0,
  search: 0,
};
const GROUNDING_COOLDOWN_MS = 5 * 60 * 1000;

function isQuotaOrToolError(err: unknown): boolean {
  const error = err as { status?: number; statusCode?: number; message?: string };
  const status = error?.status ?? error?.statusCode;
  const lower = (error?.message || '').toLowerCase();
  return (
    status === 429 ||
    lower.includes('resource_exhausted') ||
    lower.includes('quota') ||
    lower.includes('rate limit')
  );
}

function logConciseError(scope: string, err: unknown): void {
  const info = getApiErrorInfo(err);
  console.warn(`[${scope}] (${info.status}) ${info.message.slice(0, 220)}`);
}

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, geminiConfigured: Boolean(process.env.GEMINI_API_KEY) });
});

/**
 * AI Travel Concierge endpoint powered by Gemini Interactions API
 * Uses Google Maps grounding (`google_maps`) when quota allows, and cleanly falls back to
 * ungrounded `gemini-helium` with honest attribution if grounding quota is unavailable.
 */
app.post('/api/concierge/plan', async (req: Request, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: 'Gemini API key is not configured on the server. Please check Settings > Secrets.',
      });
      return;
    }

    const {
      origin = '',
      destination = '',
      startDate = '',
      endDate = '',
      travellers = 2,
      budget = '',
      interests = '',
      preferences = '',
      followUpMessage = '',
      history = [],
      latitude,
      longitude,
    } = req.body ?? {};

    const cleanDest = String(destination).trim();
    const cleanOrigin = String(origin).trim();
    const cleanFollowUp = String(followUpMessage).trim();

    if (!cleanDest && !cleanFollowUp) {
      res.status(400).json({ error: 'Please enter a destination or question for the concierge.' });
      return;
    }

    const systemInstruction = `You are the private luxury travel concierge for Google Maps AI.
Craft refined, calm, practical travel plans tailored to the traveller's budget and interests.
Guidelines:
- Write clear, well-structured Markdown using concise headings (## and ###), bullet lists, and compact comparison tables where helpful.
- Never invent live seat availability, confirmation numbers, fake hotel room inventories, or pretend a booking is confirmed.
- Label all costs clearly as indicative estimates in the appropriate currency.
- When recommending transportation (flights, trains, buses, driving), hotels, tourist attractions, and restaurants, avoid fabricating street addresses, exact ratings, or booking confirmation codes.
- Include:
  1. Transportation Comparison (table comparing flight, rail, coach/bus, or road options with typical travel durations and indicative fare ranges)
  2. Curated Stay Recommendations (luxury, boutique, and value-conscious neighborhoods/properties)
  3. Day-wise Itinerary (morning, afternoon, evening rhythm with dining stops)
  4. Notable Attractions & Restaurants
  5. Estimated Trip Expense Breakdown (table)
  6. Suggested Route Flow (highlighting logical day-by-day geographic clustering to minimize transit time).
- If the user asks a follow-up question, respond directly and concisely while staying aligned with the ongoing trip plan.`;

    const mapsTool: { type: 'google_maps'; latitude?: number; longitude?: number } = {
      type: 'google_maps',
    };
    if (
      typeof latitude === 'number' &&
      Number.isFinite(latitude) &&
      typeof longitude === 'number' &&
      Number.isFinite(longitude)
    ) {
      mapsTool.latitude = latitude;
      mapsTool.longitude = longitude;
    }

    const safeHistory = Array.isArray(history)
      ? history
          .slice(-8)
          .filter((m): m is { role: string; text: string } => Boolean(m && typeof m.text === 'string' && m.text.trim()))
      : [];

    let input: string | Array<Record<string, unknown>>;

    if (cleanFollowUp && safeHistory.length > 0) {
      const blocks: Array<Record<string, unknown>> = safeHistory.map((turn) =>
        turn.role === 'user'
          ? { type: 'user_input', content: [{ type: 'text', text: turn.text.slice(0, 4000) }] }
          : { type: 'model_output', content: [{ type: 'text', text: turn.text.slice(0, 8000) }] }
      );
      blocks.push({
        type: 'user_input',
        content: [{ type: 'text', text: cleanFollowUp.slice(0, 2000) }],
      });
      input = blocks;
    } else {
      const promptParts = [
        cleanOrigin ? `Starting location: ${cleanOrigin}` : null,
        cleanDest ? `Destination: ${cleanDest}` : null,
        startDate || endDate ? `Travel dates: ${startDate || 'Flexible'} to ${endDate || 'Flexible'}` : 'Travel dates: Flexible',
        `Travellers: ${Number(travellers) || 2}`,
        budget ? `Budget: ${String(budget).trim()}` : 'Budget: Balanced luxury / flexible',
        interests ? `Interests: ${String(interests).trim()}` : null,
        preferences ? `Travel preferences: ${String(preferences).trim()}` : null,
        cleanFollowUp ? `Specific request: ${cleanFollowUp}` : null,
      ].filter(Boolean);

      input = `Design a bespoke, geographically grounded travel plan based on the following details:\n\n${promptParts.join('\n')}`;
    }

    let groundedWithMaps = false;
    let interaction;
    const mapsCooldownActive = Date.now() < groundingCooldownUntil.maps;

    if (!mapsCooldownActive) {
      try {
        interaction = await getAiClient().interactions.create({
          model: 'gemini-helium',
          input: input as never,
          system_instruction: systemInstruction,
          tools: [mapsTool],
          generation_config: { thinking_level: 'low' },
          store: false,
        });
        groundedWithMaps = true;
      } catch (groundingErr) {
        if (!isQuotaOrToolError(groundingErr)) {
          throw groundingErr;
        }
        groundingCooldownUntil.maps = Date.now() + GROUNDING_COOLDOWN_MS;
        logConciseError('concierge/plan maps grounding fallback', groundingErr);
      }
    }

    if (!interaction) {
      interaction = await getAiClient().interactions.create({
        model: 'gemini-helium',
        input: input as never,
        system_instruction:
          `${systemInstruction}\n\nNote: Live Google Maps grounding tool is temporarily unavailable on this API key tier. Explicitly remind the traveller to verify exact addresses, ratings, opening hours, and live routes in the Google Maps Explorer below.`,
        generation_config: { thinking_level: 'low' },
        store: false,
      });
    }

    const text = interaction.output_text?.trim() || '';
    if (!text) {
      res.status(502).json({ error: 'The concierge did not return a response. Please try again.' });
      return;
    }

    // Extract clickable Google Maps places and review snippets from tool results & annotations
    const placesByUrl = new Map<string, GroundedPlace>();
    for (const step of (interaction.steps ?? []) as Array<Record<string, unknown>>) {
      if (step.type === 'google_maps_result') {
        const results = (step.result ?? []) as Array<{ places?: Array<Record<string, unknown>> }>;
        for (const entry of results) {
          for (const place of entry.places ?? []) {
            const url = typeof place.url === 'string' ? place.url : '';
            if (url) {
              placesByUrl.set(url, {
                name: typeof place.name === 'string' ? place.name : undefined,
                url,
                reviewSnippets: extractReviewStrings(place.review_snippets),
              });
            }
          }
        }
      } else if (step.type === 'model_output') {
        const content = (step.content ?? []) as Array<Record<string, unknown>>;
        for (const block of content) {
          if (block.type === 'text') {
            const annotations = (block.annotations ?? []) as Array<Record<string, unknown>>;
            for (const ann of annotations) {
              const url = typeof ann.url === 'string' ? ann.url : '';
              if (!url || placesByUrl.has(url)) continue;
              if (ann.type === 'place_citation') {
                placesByUrl.set(url, {
                  name: typeof ann.name === 'string' ? ann.name : undefined,
                  url,
                  reviewSnippets: extractReviewStrings(ann.review_snippets),
                });
              } else if (ann.type === 'url_citation') {
                placesByUrl.set(url, {
                  name: typeof ann.title === 'string' ? ann.title : undefined,
                  url,
                });
              }
            }
          }
        }
      }
    }

    res.json({
      text,
      places: Array.from(placesByUrl.values()),
      groundedWithMaps,
      ...(!groundedWithMaps
        ? {
            note: 'Plan generated by Gemini without live Google Maps grounding (grounding quota limit on current API key). Use the interactive Google Maps Explorer below to confirm exact addresses, ratings, and live routes.',
          }
        : {}),
    });
  } catch (err) {
    logConciseError('concierge/plan', err);
    const info = getApiErrorInfo(err);
    res.status(info.status).json({ error: info.message, code: info.code });
  }
});

/**
 * Multi-modal Travel Search endpoint powered by Gemini Interactions API + Google Search grounding.
 * Surfaces real carriers, operators, typical schedules, indicative fare guidance, and verified booking URLs
 * without fabricating fake seat inventories or fake confirmation numbers.
 */
app.post('/api/travel/search', async (req: Request, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: 'Gemini API key is not configured on the server. Please check Settings > Secrets.',
      });
      return;
    }

    const {
      category = 'flights',
      origin = '',
      destination = '',
      departureDate = '',
      returnDate = '',
      travellers = 2,
      travelClass = '',
      stayType = '',
    } = req.body ?? {};

    const cleanCategory = ['flights', 'buses', 'trains', 'hotels'].includes(String(category))
      ? String(category)
      : 'flights';
    const cleanOrigin = String(origin).trim();
    const cleanDest = String(destination).trim();

    if (!cleanDest) {
      res.status(400).json({ error: 'Please specify a destination to search.' });
      return;
    }

    const searchDescription =
      cleanCategory === 'hotels'
        ? `accommodations (${stayType || 'luxury hotels, resorts, homestays, and well-rated stays'}) in ${cleanDest} for ${Number(travellers) || 2} guests from ${departureDate || 'flexible check-in'} to ${returnDate || 'flexible check-out'}`
        : `${cleanCategory} from ${cleanOrigin || 'major nearby hub'} to ${cleanDest} departing ${departureDate || 'flexible date'}${returnDate ? ` returning ${returnDate}` : ''} for ${Number(travellers) || 2} traveller(s)${travelClass ? ` (${travelClass})` : ''}`;

    const systemInstruction = `You are a factual travel research assistant.
Strict honesty rules:
- Report well-known real airlines, rail operators, bus/coach operators, or established accommodation options and neighborhoods.
- Clearly note indicative typical pricing ranges and typical durations; NEVER fabricate live seat inventory counts, exact flight numbers unless verified, fake booking availability guarantees, or confirmation references.
- Always state that final real-time pricing, seat/room availability, and booking confirmation happen on the official carrier or booking provider website.
- Format your response cleanly in Markdown with:
  1. A short executive summary of real options for the route or stay.
  2. A crisp Markdown comparison table (Operator/Property · Type/Class · Typical Duration or Location · Indicative Range · Booking Channel).
  3. Practical booking advice (best stations/airports/neighborhoods, advance booking tips, cancellation considerations).`;

    let groundedWithSearch = false;
    let interaction;
    const searchCooldownActive = Date.now() < groundingCooldownUntil.search;

    if (!searchCooldownActive) {
      try {
        interaction = await getAiClient().interactions.create({
          model: 'gemini-helium',
          input: `Research real current options, providers, indicative pricing ranges, and official booking channels for: ${searchDescription}.`,
          system_instruction: systemInstruction,
          tools: [{ type: 'google_search' }],
          generation_config: { thinking_level: 'low' },
          store: false,
        });
        groundedWithSearch = true;
      } catch (groundingErr) {
        if (!isQuotaOrToolError(groundingErr)) {
          throw groundingErr;
        }
        groundingCooldownUntil.search = Date.now() + GROUNDING_COOLDOWN_MS;
        logConciseError('travel/search grounding fallback', groundingErr);
      }
    }

    if (!interaction) {
      interaction = await getAiClient().interactions.create({
        model: 'gemini-helium',
        input: `Provide an accurate overview of well-known operators, typical travel durations or neighborhoods, indicative fare/rate ranges (clearly labeled as estimates), and official booking channels for: ${searchDescription}.`,
        system_instruction:
          `${systemInstruction}\n\nNote: Live Google Search grounding is temporarily unavailable on this API key tier. Do not claim real-time prices; label figures as typical indicative ranges and direct users to the official partner links below for live pricing and availability.`,
        generation_config: { thinking_level: 'low' },
        store: false,
      });
    }

    const text = interaction.output_text?.trim() || '';
    if (!text) {
      res.status(502).json({ error: 'Unable to retrieve travel research results. Please try again.' });
      return;
    }

    const sourcesByUrl = new Map<string, WebSource>();
    for (const step of (interaction.steps ?? []) as Array<Record<string, unknown>>) {
      if (step.type === 'model_output') {
        const content = (step.content ?? []) as Array<Record<string, unknown>>;
        for (const block of content) {
          if (block.type === 'text') {
            const annotations = (block.annotations ?? []) as Array<Record<string, unknown>>;
            for (const ann of annotations) {
              if (ann.type === 'url_citation' && typeof ann.url === 'string' && ann.url) {
                sourcesByUrl.set(ann.url, {
                  url: ann.url,
                  title: typeof ann.title === 'string' ? ann.title : undefined,
                });
              }
            }
          }
        }
      }
    }

    res.json({
      category: cleanCategory,
      summary: text,
      sources: Array.from(sourcesByUrl.values()).slice(0, 10),
      groundedWithSearch,
      ...(!groundedWithSearch
        ? {
            note: 'Showing typical operator & fare guidance (live web search grounding quota reached on current API key). Confirm real-time prices and availability using the official booking links below.',
          }
        : {}),
    });
  } catch (err) {
    logConciseError('travel/search', err);
    const info = getApiErrorInfo(err);
    res.status(info.status).json({ error: info.message, code: info.code });
  }
});

async function startServer() {
  const distDir = path.resolve(__dirname, 'dist');
  const distIndex = path.join(distDir, 'index.html');

  if (!isProduction) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      if (fs.existsSync(distIndex)) {
        res.sendFile(distIndex);
      } else {
        res.status(503).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Google Maps AI server running on http://0.0.0.0:${PORT} (${isProduction ? 'production' : 'development'})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
