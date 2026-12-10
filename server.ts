import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { CHARTER_SERVICES, CATEGORIES } from './src/data/charterServices.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Compact charter knowledge base sent as grounding context to Gemini
const CHARTER_CONTEXT_TEXT = CHARTER_SERVICES.map((s) => {
  return [
    `S.N. ${s.sn}: ${s.titleNe} (${s.titleEn})`,
    `Category: ${s.category}`,
    `Documents (NE): ${s.documentsNe.join('; ')}`,
    `Documents (EN): ${s.documentsEn.join('; ')}`,
    `Fee: ${s.feeNe} | ${s.feeEn}`,
    `Time: ${s.timeNe} | ${s.timeEn}`,
    `Officer: ${s.officerNe} (${s.officerEn})`,
    s.onlinePortalUrl ? `Online Portal: ${s.onlinePortalUrl}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}).join('\n---\n');

async function startServer() {
  const app = express();
  app.use(express.json());

  // Serve public assets in both dev and production (e.g. original PDF charter)
  const publicDir = path.resolve(__dirname, 'public');
  if (fs.existsSync(publicDir)) {
    app.use(express.static(publicDir));
  }

  // REST API: List & filter services
  app.get('/api/services', (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    const category = String(req.query.category || 'all');
    const freeOnly = req.query.freeOnly === 'true';

    const filtered = CHARTER_SERVICES.filter((service) => {
      if (category !== 'all' && service.category !== category) return false;
      if (freeOnly && !service.isFree) return false;
      if (!q) return true;

      const haystack = [
        String(service.sn),
        service.titleNe,
        service.titleEn,
        service.summaryNe,
        service.summaryEn,
        service.feeNe,
        service.feeEn,
        service.officerNe,
        service.officerEn,
        ...service.documentsNe,
        ...service.documentsEn,
        ...service.keywords,
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });

    res.json({
      total: filtered.length,
      categories: CATEGORIES,
      services: filtered,
    });
  });

  // REST API: Single service detail
  app.get('/api/services/:sn', (req, res) => {
    const sn = Number(req.params.sn);
    const service = CHARTER_SERVICES.find((s) => s.sn === sn);
    if (!service) {
      res.status(404).json({ error: 'Service not found' });
      return;
    }
    res.json(service);
  });

  // REST API: Friendly AI Citizen Charter Assistant
  app.post('/api/ask', async (req, res) => {
    const question = String(req.body?.question || '').trim();
    const lang = req.body?.lang === 'ne' ? 'ne' : 'en';

    if (!question) {
      res.status(400).json({ error: 'Please enter a question.' });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'The AI Assistant is currently unavailable because GEMINI_API_KEY is not configured. You can still use instant search and browse all 62 services below.',
      });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Citizen Question (UI Language preference: ${lang === 'ne' ? 'Nepali' : 'English'}):\n${question}`,
        config: {
          systemInstruction: `You are a warm, knowledgeable, and patient Citizen Helpdesk Assistant for Kathmandu Metropolitan City Ward Office (काठमाडौँ महानगरपालिका वडा कार्यालय - नागरिक बडापत्र).

Rules:
1. Answer ONLY using facts from the Official Citizen Charter provided below. Never invent fees, documents, or timelines not in the charter.
2. Detect the language of the citizen's question:
   - If the user writes in Nepali (Devanagari), answer in clear, polite Nepali.
   - If the user writes in Romanized Nepali (e.g., "janma darta garna k chahincha?"), answer warmly in easy Nepali or bilingual Nepali+English so it is effortless to understand.
   - If the user writes in English, answer in clear, friendly English (and mention key Nepali terms like "Lalpurja", "Sanakhat", "Naksa Pass", or "public.donidcr.gov.np" where helpful).
3. Keep the main "answer" concise, structured, and encouraging (mention exact fee, processing time, responsible officer, and key documents).
4. Populate "matchedServiceSNs" with the exact S.N. integers (1 to 63, noting 59 does not exist) of the 1 to 3 most relevant services from the charter.
5. Add one practical, friendly "followUpTip" (e.g., bringing current fiscal year tax receipts, taking an online token first, or bringing guardians for Sanakhat).

OFFICIAL CITIZEN CHARTER DATA:
${CHARTER_CONTEXT_TEXT}`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              answer: {
                type: Type.STRING,
                description: 'A clear, friendly, accurate response answering the citizen question.',
              },
              matchedServiceSNs: {
                type: Type.ARRAY,
                items: { type: Type.INTEGER },
                description: 'List of relevant service S.N. numbers from the charter (max 3).',
              },
              followUpTip: {
                type: Type.STRING,
                description: 'One short practical tip to save the citizen a wasted trip.',
              },
            },
            required: ['answer', 'matchedServiceSNs', 'followUpTip'],
          },
        },
      });

      const rawText = (response.text || '').trim();
      const parsed = JSON.parse(rawText || '{}');
      const matchedSNs: number[] = Array.isArray(parsed.matchedServiceSNs)
        ? parsed.matchedServiceSNs.filter((n: unknown) => typeof n === 'number')
        : [];
      const matchedServices = CHARTER_SERVICES.filter((s) => matchedSNs.includes(s.sn));

      res.json({
        answer: parsed.answer || '',
        followUpTip: parsed.followUpTip || '',
        matchedServices,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to process question';
      console.error('Gemini /api/ask error:', message);
      res.status(502).json({
        error: `Unable to reach the AI Helpdesk right now (${message}). Please try instant keyword search below.`,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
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
    console.log(`Nagarik Badapatra server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
