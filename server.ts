import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const apiKey = process.env.GEMINI_API_KEY;
const ai = apiKey
  ? new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

const audioAi = apiKey
  ? new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

// In-memory cache for Quran/Tafsir proxy responses
const jsonCache = new Map<string, { data: unknown; ts: number }>();
const CACHE_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

async function fetchJsonCached(url: string): Promise<unknown> {
  const now = Date.now();
  const cached = jsonCache.get(url);
  if (cached && now - cached.ts < CACHE_TTL_MS) {
    return cached.data;
  }
  const resp = await fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': 'TaratilQuranApp/1.0' },
  });
  if (!resp.ok) {
    throw new Error(`Upstream HTTP ${resp.status} for ${url}`);
  }
  const data = await resp.json();
  jsonCache.set(url, { data, ts: now });
  // Bound cache size
  if (jsonCache.size > 400) {
    const oldestKey = jsonCache.keys().next().value;
    if (oldestKey) jsonCache.delete(oldestKey);
  }
  return data;
}

const ALLOWED_TAFSIR_SLUGS = new Set([
  // Uyghur
  'uyghur-mokhtasar',
  // Turkish
  'turkish-mokhtasar',
  'turkish-tafsir-as-saadi-turkish',
  'tr-tafsir-ibne-kathir',
  // Arabic classic & modern
  'ar-tafsir-al-mukhtasar',
  'ar-tafsir-muyassar',
  'ar-tafsir-as-saadi',
  'ar-tafsir-ibn-kathir',
  'ar-tafsir-al-jalalayn',
  'ar-tafsir-al-tabari',
  'ar-tafseer-al-qurtubi',
  'ar-tafsir-al-baghawi',
  'tafsir-ibn-uthaymeen',
  'ar-asbab-al-nuzul-al-wahidi',
  'ar-tafsir-al-wasit',
  'asseraj-fi-bayan-gharib-alquran',
  'tadabbur-wa-amal',
  // English
  'en-tafsir-al-mukhtasar',
]);

const ALLOWED_QURANENC_KEYS = new Set([
  'uyghur_saleh',
  'turkish_rwwad',
  'turkish_shaban',
  'turkish_shahin',
  'uzbek_rwwad',
  'uzbek_mansour',
]);

const ALLOWED_QURANAPI_EDITIONS = new Set([
  'uig-muhammadsaleh',
  'uig-shaykhmuhammads',
  'tur-elmallsadelesti',
  'tur-elmalilihamdiya',
  'tur-hasanbasricanta',
  'tur-fizilalilkuran',
  'tur-tefhimulkuran',
  'tur-ibnikesir',
  'tur-muhammedesed',
  'tur-alifikriyavuz',
  'tur-celalyldrm',
  'tur-ademugur',
  'tur-suatyildirim',
  'tur-diyanetvakfi',
  'tur-muhammetabay',
]);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Safe cached proxy for Tafsir (Uyghur, Turkish, Arabic classics, Asbab al-Nuzul, English)
  app.get('/api/tafsir/:slug/:surah/:ayah', async (req, res) => {
    try {
      const { slug, surah, ayah } = req.params;
      const s = Number(surah);
      const a = Number(ayah);
      if (!ALLOWED_TAFSIR_SLUGS.has(slug) || !Number.isInteger(s) || s < 1 || s > 114 || !Number.isInteger(a) || a < 1 || a > 286) {
        return res.status(400).json({ error: 'Invalid tafsir parameters' });
      }
      const url = `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/${encodeURIComponent(slug)}/${s}/${a}.json`;
      const data = await fetchJsonCached(url);
      return res.json(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch tafsir';
      return res.status(502).json({ error: message });
    }
  });

  // Safe cached proxy for QuranEnc translations (Uyghur Muhammad Saleh, Turkish, Uzbek)
  app.get('/api/quranenc/aya/:key/:surah/:ayah', async (req, res) => {
    try {
      const { key, surah, ayah } = req.params;
      const s = Number(surah);
      const a = Number(ayah);
      if (!ALLOWED_QURANENC_KEYS.has(key) || !Number.isInteger(s) || s < 1 || s > 114 || !Number.isInteger(a) || a < 1 || a > 286) {
        return res.status(400).json({ error: 'Invalid QuranEnc parameters' });
      }
      const url = `https://quranenc.com/api/v1/translation/aya/${encodeURIComponent(key)}/${s}/${a}`;
      const data = await fetchJsonCached(url);
      return res.json(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch QuranEnc translation';
      return res.status(502).json({ error: message });
    }
  });

  app.get('/api/quranenc/sura/:key/:surah', async (req, res) => {
    try {
      const { key, surah } = req.params;
      const s = Number(surah);
      if (!ALLOWED_QURANENC_KEYS.has(key) || !Number.isInteger(s) || s < 1 || s > 114) {
        return res.status(400).json({ error: 'Invalid QuranEnc parameters' });
      }
      const url = `https://quranenc.com/api/v1/translation/sura/${encodeURIComponent(key)}/${s}`;
      const data = await fetchJsonCached(url);
      return res.json(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch QuranEnc surah';
      return res.status(502).json({ error: message });
    }
  });

  // Safe cached proxy for fawazahmed0/quran-api open CDN editions (Uyghur + Turkish classic meals/tafsirs)
  app.get('/api/quranapi/aya/:edition/:surah/:ayah', async (req, res) => {
    try {
      const { edition, surah, ayah } = req.params;
      const s = Number(surah);
      const a = Number(ayah);
      if (!ALLOWED_QURANAPI_EDITIONS.has(edition) || !Number.isInteger(s) || s < 1 || s > 114 || !Number.isInteger(a) || a < 1 || a > 286) {
        return res.status(400).json({ error: 'Invalid edition parameters' });
      }
      const url = `https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1/editions/${encodeURIComponent(edition)}/${s}/${a}.json`;
      const data = await fetchJsonCached(url);
      return res.json(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch edition ayah';
      return res.status(502).json({ error: message });
    }
  });

  app.get('/api/quranapi/sura/:edition/:surah', async (req, res) => {
    try {
      const { edition, surah } = req.params;
      const s = Number(surah);
      if (!ALLOWED_QURANAPI_EDITIONS.has(edition) || !Number.isInteger(s) || s < 1 || s > 114) {
        return res.status(400).json({ error: 'Invalid edition parameters' });
      }
      const url = `https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1/editions/${encodeURIComponent(edition)}/${s}.json`;
      const data = await fetchJsonCached(url);
      return res.json(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch edition surah';
      return res.status(502).json({ error: message });
    }
  });

  // Safe cached proxy for Okyanus Uyghur Quran dataset (uyghur-language/uyghur-language.github.io)
  app.get('/api/okyanus/sura/:surah', async (req, res) => {
    try {
      const s = Number(req.params.surah);
      if (!Number.isInteger(s) || s < 1 || s > 114) {
        return res.status(400).json({ error: 'Invalid surah parameter' });
      }
      const url = `https://raw.githubusercontent.com/uyghur-language/uyghur-language.github.io/main/quran/data/surah/${s}.json`;
      const data = await fetchJsonCached(url);
      return res.json(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch Okyanus surah';
      return res.status(502).json({ error: message });
    }
  });

  app.get('/api/okyanus/aya/:surah/:ayah', async (req, res) => {
    try {
      const s = Number(req.params.surah);
      const a = Number(req.params.ayah);
      if (!Number.isInteger(s) || s < 1 || s > 114 || !Number.isInteger(a) || a < 1 || a > 286) {
        return res.status(400).json({ error: 'Invalid ayah parameters' });
      }
      const url = `https://raw.githubusercontent.com/uyghur-language/uyghur-language.github.io/main/quran/data/surah/${s}.json`;
      const list = (await fetchJsonCached(url)) as Array<{
        surah: number;
        ayah: number;
        text_ug?: string;
        text_en?: string;
      }>;
      const item = Array.isArray(list) ? list.find((row) => Number(row.ayah) === a) : undefined;
      if (!item) {
        return res.status(404).json({ error: 'Ayah not found in Okyanus dataset' });
      }
      return res.json(item);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch Okyanus ayah';
      return res.status(502).json({ error: message });
    }
  });

  // Server-side audio transcription for recitation verification fallback (when browser Web Speech API fails or Tajweed audio check requested)
  app.post('/api/recitation/transcribe', async (req, res) => {
    try {
      if (!audioAi) {
        return res.status(503).json({ error: 'Server audio transcription service is not configured.' });
      }
      const { audioBase64, mimeType, expectedArabic } = req.body as {
        audioBase64?: string;
        mimeType?: string;
        expectedArabic?: string;
      };
      if (!audioBase64 || typeof audioBase64 !== 'string') {
        return res.status(400).json({ error: 'audioBase64 is required' });
      }
      const safeMime =
        typeof mimeType === 'string' && mimeType.startsWith('audio/')
          ? mimeType.split(';')[0]
          : 'audio/webm';

      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.5-transcribe',
        input: [
          {
            type: 'audio',
            data: audioBase64,
            mime_type: safeMime,
          },
          {
            type: 'text',
            text: expectedArabic
              ? `Transcribe the Quranic Arabic recitation in this audio accurately in Arabic script only (no translation, no extra commentary). Reference verse context: ${expectedArabic.slice(0, 300)}`
              : 'Transcribe the Arabic speech in this audio accurately in Arabic script only.',
          },
        ],
        store: false,
      });

      const transcript = (interaction.output_text || '').trim();
      return res.json({ transcript });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Audio transcription failed';
      return res.status(500).json({ error: message });
    }
  });

  // Server-side Tajweed coaching feedback (optional on-demand analysis for a recited verse)
  app.post('/api/recitation/tajweed-tip', async (req, res) => {
    try {
      if (!ai) {
        return res.status(503).json({ error: 'Server AI feedback service is not configured.' });
      }
      const { expectedArabic, spokenArabic, score, strictMode, language } = req.body as {
        expectedArabic?: string;
        spokenArabic?: string;
        score?: number;
        strictMode?: boolean;
        language?: 'tr' | 'ug' | 'ar' | 'en';
      };
      if (!expectedArabic) {
        return res.status(400).json({ error: 'expectedArabic is required' });
      }
      const langNames: Record<string, string> = {
        tr: 'Turkish',
        ug: 'Uyghur (in Arabic script / ئۇيغۇرچە)',
        ar: 'Arabic',
        en: 'English',
      };
      const targetLang = langNames[language || 'tr'] || 'Turkish';
      const prompt = [
        `You are a concise, encouraging Quran Tajweed teacher.`,
        `Expected ayah: ${expectedArabic}`,
        `Student recited transcript: ${spokenArabic || '(unclear)'}`,
        `Word match score: ${typeof score === 'number' ? Math.round(score) : 0}% (mode: ${strictMode ? 'Tecvitli 80%' : 'Normal 50%'}).`,
        `Write 2 short, practical sentences in ${targetLang} focusing on specific pronunciation, makhraj, madd, or ghunnah reminders for the missed words. Keep it warm, clear, and concise.`,
      ].join('\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      return res.json({ tip: (interaction.output_text || '').trim() });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Tajweed feedback failed';
      return res.status(500).json({ error: message });
    }
  });

  const ALLOWED_LANGS = new Set(['tr', 'ug', 'ar', 'en']);
  const safeClean = (value: unknown, maxLen: number): string =>
    typeof value === 'string' ? value.trim().slice(0, maxLen) : '';

  // Server-side spoken Arabic voice correction via Gemini TTS (from Quranim repo)
  app.post('/api/recite/tts-correct', async (req, res) => {
    try {
      if (!audioAi) {
        return res.status(503).json({
          error: 'Voice correction service is not configured.',
        });
      }
      const body = req.body ?? {};
      const mode = body.mode === 'word' ? 'word' : 'summary';
      const rawLang = typeof body.language === 'string' ? body.language.toLowerCase() : 'tr';
      const language = ALLOWED_LANGS.has(rawLang) ? rawLang : 'tr';

      let spokenText = '';
      let style =
        'Calm, clear, dignified Quran teacher pronouncing every Arabic letter and vowel slowly and distinctly.';

      if (mode === 'word') {
        const targetWord = safeClean(body.targetText, 240);
        if (!targetWord) {
          return res.status(400).json({ error: 'Missing target Arabic word or phrase.' });
        }
        spokenText = targetWord;
      } else {
        const rawMistakes = Array.isArray(body.mistakes) ? body.mistakes : [];
        const items = rawMistakes
          .filter((m: any) => m && typeof m.expectedText === 'string' && m.expectedText.trim().length > 0)
          .slice(0, 8)
          .map((m: any) => ({
            expectedText: safeClean(m.expectedText, 120),
            status: m.status === 'extra' ? 'extra' : 'wrong',
          }));

        if (items.length === 0) {
          const praise: Record<string, string> = {
            tr: 'Maşallah! Okumanızda herhangi bir hata tespit edilmedi. Allah ezberinizi mübarek eylesin.',
            ug: 'ماشائاللاھ! قىرائىتىڭىزدا ھېچقانداق خاتالىق بايقالمىدى. ئاللاھ ھىفزىڭىزنى مۇبارەك قىلسۇن.',
            ar: 'ما شاء الله! قراءتك صحيحة دون أخطاء. بارك الله في حفظك وثبّت القرآن في قلبك.',
            en: 'MashaAllah! No mistakes were detected in your recitation. May your memorization be blessed.',
          };
          spokenText = praise[language];
          style = 'Warm, calm, encouraging Quran teacher speaking gently.';
        } else {
          const intro: Record<string, string> = {
            tr: 'Dikkat edilmesi gereken kelimeler şunlardır. Her kelimeyi dikkatle dinleyip tekrar edin: ',
            ug: 'دىققەت قىلىشقا تېگىشلىك سۆزلەر تۆۋەندىكىچە. ھەر بىر سۆزنى دىققەت بىلەن ئاڭلاپ قايتا ئوقۇڭ: ',
            ar: 'الكلمات التي تحتاج إلى تصحيح هي. استمع لكل كلمة وأعد قراءتها بالتشكيل الصحيح: ',
            en: 'Here are the words to correct. Listen carefully and repeat each one: ',
          };
          const toSpeak = items
            .filter((m: { expectedText: string; status: string }) => m.status !== 'extra')
            .map((m: { expectedText: string }) => m.expectedText)
            .filter(Boolean);
          spokenText =
            toSpeak.length > 0
              ? `${intro[language]}${toSpeak.join(' ... ')} .`
              : intro[language];
        }
      }

      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text: spokenText,
            annotations: [{ type: 'speech_metadata', style }],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [{ voice: 'Charon' }],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        return res.status(502).json({ error: 'Voice synthesis returned no audio.' });
      }
      return res.json({
        audioBase64: audio.data,
        mimeType: audio.mime_type || 'audio/wav',
        spokenText,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Voice correction failed';
      return res.status(500).json({ error: message });
    }
  });

  // Server-side concise written Hifz coach note (tr / ug / ar / en)
  app.post('/api/recite/coach', async (req, res) => {
    try {
      if (!ai) {
        return res.status(503).json({ error: 'Coach service is not configured.' });
      }
      const body = req.body ?? {};
      const rawLang = typeof body.language === 'string' ? body.language.toLowerCase() : 'tr';
      const language = ALLOWED_LANGS.has(rawLang) ? rawLang : 'tr';
      const langNames: Record<string, string> = {
        tr: 'Turkish',
        ug: 'Uyghur (Arabic script / ئۇيغۇرچە)',
        ar: 'Arabic',
        en: 'English',
      };
      const rawMistakes = Array.isArray(body.mistakes) ? body.mistakes : [];
      const mistakes = rawMistakes.slice(0, 8).map((m: any) => ({
        status: m?.status === 'skipped' ? 'skipped' : m?.status === 'extra' ? 'extra' : 'wrong',
        expected: safeClean(m?.expectedText, 80),
        spoken: safeClean(m?.spokenText, 80),
        ayah: Number(m?.ayah) || 0,
      }));
      if (mistakes.length === 0) {
        return res.json({ tip: '' });
      }
      const summary = mistakes
        .map(
          (m: { ayah: number; status: string; expected: string; spoken: string }) =>
            `- Ayah ${m.ayah} (${m.status}): expected "${m.expected}", recited "${m.spoken || '(skipped)'}"`
        )
        .join('\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input:
          `You are a gentle, knowledgeable Quran memorization (Hifz) teacher.\n` +
          `Review these recitation mistakes:\n${summary}\n\n` +
          `Write 2 concise, practical sentences in ${langNames[language]} giving encouragement and a brief memory or pronunciation tip for the missed words. ` +
          `Do not use markdown headers or bullet lists.`,
        generation_config: { thinking_level: 'minimal' },
        store: false,
      });

      return res.json({ tip: (interaction.output_text || '').trim() });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Coach note failed';
      return res.status(500).json({ error: message });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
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

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Taratil server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
