import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { listServices } from './src/db/charterRepository.ts';
import { ensureSeededOnRequest } from './src/db/seed.ts';
import { requireAuth, requireAdmin } from './src/middleware/auth.ts';
import {
  getPublicServices,
  getPublicServiceDetail,
  getCurrentAdminProfile,
  getAdminDashboardData,
  createAdminService,
  updateAdminService,
  deleteAdminService,
  runAdminSeedReset,
  updateAdminUserRole,
  exportLaravelSeeder,
} from './src/controllers/charterController.ts';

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

async function getGroundedCharterServices() {
  let services = await listServices(false);
  if (services.length === 0) {
    await ensureSeededOnRequest();
    services = await listServices(false);
  }
  return services;
}

function formatCharterContext(services: Awaited<ReturnType<typeof listServices>>): string {
  return services
    .map((s) =>
      [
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
        .join('\n')
    )
    .join('\n---\n');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  const publicDir = path.resolve(__dirname, 'public');
  if (fs.existsSync(publicDir)) {
    app.use(express.static(publicDir));
  }

  // Public Citizen Charter REST API (Cloud SQL PostgreSQL + Drizzle)
  app.get('/api/services', getPublicServices);
  app.get('/api/services/:sn', getPublicServiceDetail);

  // Authenticated Admin Profile & RBAC Routes (Firebase Auth + Cloud SQL)
  app.get('/api/admin/me', requireAuth, getCurrentAdminProfile);
  app.get('/api/admin/dashboard', requireAdmin, getAdminDashboardData);
  app.post('/api/admin/services', requireAdmin, createAdminService);
  app.put('/api/admin/services/:sn', requireAdmin, updateAdminService);
  app.delete('/api/admin/services/:sn', requireAdmin, deleteAdminService);
  app.post('/api/admin/seed', requireAdmin, runAdminSeedReset);
  app.patch('/api/admin/users/:id/role', requireAdmin, updateAdminUserRole);
  app.get('/api/admin/export/laravel', requireAdmin, exportLaravelSeeder);

  // Friendly AI Citizen Charter Assistant (grounded live from Cloud SQL)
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
          'The AI Assistant is currently unavailable because GEMINI_API_KEY is not configured. You can still use instant search and browse all services below.',
      });
      return;
    }

    try {
      const liveServices = await getGroundedCharterServices();
      const charterContext = formatCharterContext(liveServices);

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
4. Populate "matchedServiceSNs" with the exact S.N. integers of the 1 to 3 most relevant services from the charter.
5. Add one practical, friendly "followUpTip" (e.g., bringing current fiscal year tax receipts, taking an online token first, or bringing guardians for Sanakhat).

OFFICIAL CITIZEN CHARTER DATA:
${charterContext}`,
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
      const matchedServices = liveServices.filter((s) => matchedSNs.includes(s.sn));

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
