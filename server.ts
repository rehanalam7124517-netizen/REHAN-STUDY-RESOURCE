import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
// Fast free-tier model: ~0.37s first streaming token (vs >90s on gemini-helium)
const MODEL = 'gemini-3.5-flash-lite';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

// Lightweight per-IP rate limiter for AI routes (prevents accidental double-click bursts)
const rateMap = new Map<string, { count: number; resetAt: number }>();
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 25;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateMap.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_MAX_REQUESTS) {
    return false;
  }
  entry.count += 1;
  return true;
}

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function cleanStringArray(value: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((v): v is string => typeof v === 'string')
    .map((v) => v.trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function getApiErrorPayload(err: unknown): { status: number; message: string } {
  const raw = err as { status?: number; code?: number; message?: string };
  const msg = raw?.message || 'AI request failed.';
  const status = Number(raw?.status || raw?.code) || 500;

  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 503,
      message: 'Gemini API key is not configured yet. Set GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (status === 403 || msg.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message: 'Gemini API access denied. Check your API key in Settings > Secrets.',
    };
  }
  if (status === 400 && msg.includes('API_KEY_INVALID')) {
    return {
      status: 400,
      message: 'Gemini API key appears invalid. Verify it in Settings > Secrets.',
    };
  }
  if (status === 429 || msg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'AI rate limit reached. Please wait a moment and try again.',
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: msg.slice(0, 280),
  };
}

function parseJsonSafe<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(trimmed.slice(start, end + 1)) as T;
      } catch {
        return fallback;
      }
    }
    return fallback;
  }
}

function parseIsoDurationSeconds(iso: string): number {
  const match = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i);
  if (!match) return 0;
  const h = Number(match[1] || 0);
  const m = Number(match[2] || 0);
  const s = Number(match[3] || 0);
  return h * 3600 + m * 60 + s;
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  // Allow cross-origin calls to /api/* (for Capacitor APK / static frontend pointing at this server)
  app.use('/api', (req: Request, res: Response, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, model: MODEL, aiConfigured: Boolean(process.env.GEMINI_API_KEY) });
  });

  // Reliable server-side YouTube metadata + exact duration lookup (strict 11-char ID allowlist)
  app.get('/api/youtube-meta', async (req: Request, res: Response) => {
    const id = typeof req.query.id === 'string' ? req.query.id.trim() : '';
    if (!/^[a-zA-Z0-9_-]{11}$/.test(id)) {
      res.status(400).json({ error: 'Invalid YouTube video ID.' });
      return;
    }

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6500);
    try {
      const watchUrl = `https://www.youtube.com/watch?v=${id}&hl=en`;
      const resp = await fetch(watchUrl, {
        signal: ctrl.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      });
      if (!resp.ok) {
        res.status(502).json({ error: 'Could not read YouTube watch page.' });
        return;
      }
      const html = await resp.text();

      let durationSeconds = 0;
      const isLiveMatch = html.match(/"isLive"\s*:\s*true/);
      const isLiveNow = Boolean(isLiveMatch);

      if (!isLiveNow) {
        // Primary: exact videoDetails.lengthSeconds inside ytInitialPlayerResponse
        const lenMatch = html.match(/"lengthSeconds"\s*:\s*"(\d{1,6})"/);
        if (lenMatch) {
          durationSeconds = Number(lenMatch[1]);
        }

        // Secondary: ISO 8601 duration meta tag (e.g. PT11M55S)
        if (!durationSeconds || durationSeconds <= 0) {
          const metaDur = html.match(/itemprop="duration"\s+content="(PT[^"]+)"/i);
          if (metaDur) {
            durationSeconds = parseIsoDurationSeconds(metaDur[1]);
          }
        }

        // Tertiary: approxDurationMs from adaptiveFormats
        if (!durationSeconds || durationSeconds <= 0) {
          const approxMs = html.match(/"approxDurationMs"\s*:\s*"(\d{3,9})"/);
          if (approxMs) {
            durationSeconds = Math.round(Number(approxMs[1]) / 1000);
          }
        }
      }

      // Sanity bound: reject clearly bogus values (> 24 hours)
      if (!Number.isFinite(durationSeconds) || durationSeconds <= 0 || durationSeconds > 86400) {
        durationSeconds = 0;
      }

      let title: string | undefined;
      const titleMatch =
        html.match(/<meta\s+name="title"\s+content="([^"]+)"/i) ||
        html.match(/<meta\s+property="og:title"\s+content="([^"]+)"/i);
      if (titleMatch?.[1]) {
        title = decodeHtmlEntities(titleMatch[1]).trim().slice(0, 180);
      }

      let authorName: string | undefined;
      const authorMatch = html.match(/"author"\s*:\s*"([^"]{1,120})"/);
      if (authorMatch?.[1]) {
        authorName = authorMatch[1].replace(/\\u0026/g, '&').trim();
      }

      res.json({
        id,
        title,
        authorName,
        isLive: isLiveNow,
        durationSeconds: durationSeconds > 0 ? durationSeconds : undefined,
        durationMinutes:
          durationSeconds > 0 ? Math.max(1, Math.min(1440, Math.round(durationSeconds / 60))) : undefined,
      });
    } catch {
      res.status(502).json({ error: 'Timed out fetching YouTube metadata.' });
    } finally {
      clearTimeout(timer);
    }
  });

  app.post('/api/ai/explain', async (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'Too many requests. Wait a minute and try again.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Check Settings > Secrets to enable AI Study Helper.',
      });
      return;
    }

    const modeRaw = cleanText(req.body?.mode, 20);
    const mode = modeRaw === 'mistake' || modeRaw === 'note' || modeRaw === 'question' ? modeRaw : null;
    if (!mode) {
      res.status(400).json({ error: 'Invalid mode. Use mistake, note, or question.' });
      return;
    }

    const subject = cleanText(req.body?.subject, 60) || 'JEE Subject';
    const topic = cleanText(req.body?.topic, 200);
    const content = cleanText(req.body?.content, 5000);
    const question = cleanText(req.body?.question, 2500);
    const userAnswer = cleanText(req.body?.userAnswer, 500);
    const correctAnswer = cleanText(req.body?.correctAnswer, 500);
    const errorType = cleanText(req.body?.errorType, 40);

    if (!topic && !content && !question) {
      res.status(400).json({ error: 'Provide a topic, note, or question to explain.' });
      return;
    }

    let prompt = '';
    if (mode === 'mistake') {
      prompt = [
        `A JEE/NEET student logged a mistake in ${subject}.`,
        `Topic: ${topic}`,
        errorType ? `Error Type: ${errorType}` : '',
        `What went wrong: ${content}`,
        correctAnswer ? `Existing fix note: ${correctAnswer}` : '',
        'Explain clearly why this mistake happens, give the exact step-by-step concept/rule to fix it, and provide a short exam-hall memory hook.',
      ]
        .filter(Boolean)
        .join('\n');
    } else if (mode === 'question') {
      prompt = [
        `A JEE/NEET student got a practice question wrong in ${subject}.`,
        topic ? `Sheet / Topic: ${topic}` : '',
        `Question: ${question}`,
        userAnswer ? `Student's answer: ${userAnswer}` : '',
        correctAnswer ? `Correct answer: ${correctAnswer}` : '',
        content ? `Solution context: ${content}` : '',
        'Explain intuitively why the correct answer works, point out the likely trap in the wrong attempt, and give a crisp shortcut or check for exam speed.',
      ]
        .filter(Boolean)
        .join('\n');
    } else {
      prompt = [
        `A JEE/NEET student wants a crystal-clear revision breakdown of this study note in ${subject}.`,
        `Title: ${topic}`,
        `Note content:\n${content}`,
        'Simplify the core concept, pull out the highest-yield exam takeaway, and suggest a quick active-recall self-check.',
      ].join('\n');
    }

    try {
      const interaction = await ai.interactions.create({
        model: MODEL,
        system_instruction:
          'You are an encouraging, razor-sharp JEE/NEET tutor. Keep explanations concise, accurate, friendly, and easy to revise on a phone. Never use markdown code fences inside JSON strings. Use plain Unicode math symbols (², ³, √, Δ, π, →, ≤, ≥, ≠) instead of raw LaTeX dollar signs.',
        input: prompt,
        store: false,
        generation_config: { thinking_level: 'minimal' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              explanation: {
                type: 'string',
                description: 'Clear step-by-step explanation in 3-5 short sentences or bullet lines.',
              },
              keyTakeaway: {
                type: 'string',
                description: 'Single crisp rule/formula/concept to remember (1-2 sentences).',
              },
              quickTip: {
                type: 'string',
                description: 'Practical exam-hall trap warning or memory hook (1 sentence).',
              },
              practiceHint: {
                type: 'string',
                description: 'One fast self-check prompt or follow-up problem idea (1 sentence).',
              },
            },
            required: ['explanation', 'keyTakeaway', 'quickTip', 'practiceHint'],
          },
        },
      });

      const parsed = parseJsonSafe<{
        explanation: string;
        keyTakeaway: string;
        quickTip: string;
        practiceHint: string;
      } | null>(interaction.output_text, null);

      if (!parsed || !parsed.explanation) {
        res.status(502).json({ error: 'Received an unexpected AI response format. Please retry.' });
        return;
      }

      res.json({
        explanation: cleanText(parsed.explanation, 3000),
        keyTakeaway: cleanText(parsed.keyTakeaway, 800),
        quickTip: cleanText(parsed.quickTip, 600),
        practiceHint: cleanText(parsed.practiceHint, 600),
      });
    } catch (err) {
      const { status, message } = getApiErrorPayload(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/daily-plan', async (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'Too many requests. Wait a minute and try again.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Check Settings > Secrets to enable AI Daily Planner.',
      });
      return;
    }

    const date = cleanText(req.body?.date, 20) || new Date().toISOString().slice(0, 10);
    const targetHoursRaw = Number(req.body?.targetHours);
    const targetHours = Number.isFinite(targetHoursRaw)
      ? Math.max(1, Math.min(16, targetHoursRaw))
      : 6;
    const examYearRaw = Number(req.body?.examYear);
    const examYear = Number.isFinite(examYearRaw) ? Math.max(2025, Math.min(2035, examYearRaw)) : 2028;
    const peakWindow = cleanText(req.body?.peakWindow, 80);
    const focusMood = cleanText(req.body?.focusMood, 120);

    const pendingLectures = cleanStringArray(req.body?.pendingLectures, 10, 120);
    const dueRevisions = cleanStringArray(req.body?.dueRevisions, 10, 120);
    const openMistakes = cleanStringArray(req.body?.openMistakes, 8, 120);
    const syllabusInProgress = cleanStringArray(req.body?.syllabusInProgress, 10, 120);
    const subjectNames = cleanStringArray(req.body?.subjects, 6, 40);

    const contextPrompt = [
      `Create a realistic, strict sequential daily study plan for ${date} (Target exam: JEE ${examYear}).`,
      `Daily study budget: ${targetHours} hours total (do NOT split lectures!).`,
      subjectNames.length ? `Active subjects: ${subjectNames.join(', ')}.` : '',
      peakWindow ? `Student's peak focus window from analytics: ${peakWindow}. Schedule the hardest full lecture cycle here.` : '',
      focusMood ? `Student note / priority today: ${focusMood}.` : '',
      pendingLectures.length
        ? `Pending lecture queue (with exact lengths):\n- ${pendingLectures.join('\n- ')}`
        : 'Pending lecture queue: Clear (no backlog lectures).',
      dueRevisions.length
        ? `Due spaced revisions:\n- ${dueRevisions.join('\n- ')}`
        : 'Due spaced revisions: None due right now.',
      openMistakes.length
        ? `Open mistake log topics:\n- ${openMistakes.join('\n- ')}`
        : 'Open mistakes: None open.',
      syllabusInProgress.length
        ? `Syllabus chapters currently studying:\n- ${syllabusInProgress.join('\n- ')}`
        : 'Syllabus chapters in progress: None tagged yet.',
      [
        'MANDATORY SEQUENTIAL STUDY RULE (follow strictly for EVERY lecture):',
        '1. NEVER write "1.5 lecture", "half lecture", or jump away mid-lecture to another task.',
        '2. Always complete the ENTIRE lecture in one single LECTURE block matching its exact length (use its listed minutes).',
        '3. Immediately AFTER each LECTURE block, schedule a PRACTICE block (solve that exact lecture\'s Practice Sheet / DPP).',
        '4. Immediately AFTER that PRACTICE block, schedule a REVISION block (revise notes, formulas, and mistakes from that exact lecture).',
        '5. Only after completing [FULL LECTURE → PRACTICE SHEET → REVISION] for Lecture 1 may you start Lecture 2\'s [FULL LECTURE → PRACTICE SHEET → REVISION] cycle.',
        '6. Fit as many complete cycles as fit comfortably inside the daily study budget. If lectures are empty, create a focused Practice → Revision cycle from due revisions or open mistakes.',
      ].join('\n'),
    ]
      .filter(Boolean)
      .join('\n\n');

    try {
      const interaction = await ai.interactions.create({
        model: MODEL,
        system_instruction:
          'You are an expert JEE/NEET study strategist. Strictly follow the complete-cycle method: NEVER split a lecture into fractions like 1.5 or interrupt a lecture. Every lecture must follow the exact sequence: (1) Full Lecture -> (2) Practice Sheet / DPP for that lecture -> (3) Revision for that lecture. Keep block titles clear with the lecture name and exact cycle step.',
        input: contextPrompt,
        store: false,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              focusSummary: {
                type: 'string',
                description: 'Brief 1-2 sentence overview of today strategy.',
              },
              priorityTip: {
                type: 'string',
                description: 'One high-leverage tip for sticking to the plan today.',
              },
              blocks: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    timeLabel: {
                      type: 'string',
                      description: 'Suggested slot such as "Morning · 6:30–8:00 AM" or "Block 1".',
                    },
                    subject: {
                      type: 'string',
                      description: 'Subject name (Physics, Chemistry, Mathematics, Biology, or Mixed).',
                    },
                    title: {
                      type: 'string',
                      description: 'Clear actionable task title under 80 characters.',
                    },
                    durationMinutes: {
                      type: 'integer',
                      description: 'Duration in minutes (between 20 and 120).',
                    },
                    type: {
                      type: 'string',
                      description: 'One of: LECTURE, PRACTICE, REVISION, MISTAKE_FIX, MOCK',
                    },
                    reason: {
                      type: 'string',
                      description: 'Short 1-sentence reason why this block is prioritized today.',
                    },
                  },
                  required: ['timeLabel', 'subject', 'title', 'durationMinutes', 'type', 'reason'],
                },
              },
            },
            required: ['focusSummary', 'priorityTip', 'blocks'],
          },
        },
      });

      const parsed = parseJsonSafe<{
        focusSummary: string;
        priorityTip: string;
        blocks: Array<{
          timeLabel: string;
          subject: string;
          title: string;
          durationMinutes: number;
          type: string;
          reason: string;
        }>;
      } | null>(interaction.output_text, null);

      if (!parsed || !Array.isArray(parsed.blocks) || parsed.blocks.length === 0) {
        res.status(502).json({ error: 'Received an unexpected AI plan format. Please retry.' });
        return;
      }

      const allowedTypes = new Set(['LECTURE', 'PRACTICE', 'REVISION', 'MISTAKE_FIX', 'MOCK']);
      res.json({
        focusSummary: cleanText(parsed.focusSummary, 400),
        priorityTip: cleanText(parsed.priorityTip, 300),
        blocks: parsed.blocks.slice(0, 9).map((b) => ({
          timeLabel: cleanText(b.timeLabel, 50) || 'Focus Block',
          subject: cleanText(b.subject, 40) || 'Mixed',
          title: cleanText(b.title, 120) || 'Focused Study Session',
          durationMinutes: Math.max(15, Math.min(360, Math.round(Number(b.durationMinutes) || 60))),
          type: allowedTypes.has(String(b.type || '').toUpperCase())
            ? String(b.type).toUpperCase()
            : 'REVISION',
          reason: cleanText(b.reason, 220),
        })),
      });
    } catch (err) {
      const { status, message } = getApiErrorPayload(err);
      res.status(status).json({ error: message });
    }
  });

  // Helper to sanitize chat payload consistently for streaming and standard routes
  function parseChatPayload(req: Request): {
    error?: string;
    messages: Array<{ role: 'user' | 'model'; text: string }>;
    systemInstruction: string;
  } {
    const rawMessages: unknown[] = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const messages = rawMessages
      .filter(
        (m: unknown): m is { role: 'user' | 'model'; text: string } =>
          Boolean(m) &&
          typeof m === 'object' &&
          ((m as { role?: string }).role === 'user' || (m as { role?: string }).role === 'model') &&
          typeof (m as { text?: string }).text === 'string' &&
          (m as { text: string }).text.trim().length > 0
      )
      .slice(-10)
      .map((m: { role: 'user' | 'model'; text: string }) => ({
        role: m.role,
        text: m.text.trim().slice(0, 2200),
      }));

    if (messages.length === 0 || messages[messages.length - 1].role !== 'user') {
      return {
        error: 'Send a non-empty message to discuss with AI Tutor.',
        messages: [],
        systemInstruction: '',
      };
    }

    const subject = cleanText(req.body?.subject, 50) || 'All Subjects';
    const examYearRaw = Number(req.body?.examYear);
    const examYear = Number.isFinite(examYearRaw) ? Math.max(2025, Math.min(2035, examYearRaw)) : 2028;
    const studentContext = cleanText(req.body?.studentContext, 450);

    const systemInstruction = [
      `You are StudySync AI Tutor — a crisp, accurate JEE/NEET mentor (target: JEE ${examYear}).`,
      `Focus subject: ${subject}.`,
      studentContext ? `Context: ${studentContext}` : '',
      'Mirror the student language naturally (English, Hindi, or Hinglish).',
      'Be fast, direct, and structured for mobile reading: short headings (###), bullet steps, bold key formulas, and plain Unicode math symbols (², ³, √, Δ, π, →, ≤, ≥, ≠, ∫, ∑) instead of raw LaTeX dollar signs. Skip fluff and long intros.',
    ]
      .filter(Boolean)
      .join(' ');

    return { messages, systemInstruction };
  }

  function buildChatInputBlocks(messages: Array<{ role: 'user' | 'model'; text: string }>) {
    return messages.length === 1
      ? messages[0].text
      : messages.map((m) =>
          m.role === 'user'
            ? { type: 'user_input' as const, content: [{ type: 'text' as const, text: m.text }] }
            : { type: 'model_output' as const, content: [{ type: 'text' as const, text: m.text }] }
        );
  }

  // Fast streaming SSE endpoint for AI Tutor (instant first-token display)
  app.post('/api/ai/chat/stream', async (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'Too many messages. Wait a minute and try again.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Check Settings > Secrets to enable AI Tutor.',
      });
      return;
    }

    const parsed = parseChatPayload(req);
    if (parsed.error) {
      res.status(400).json({ error: parsed.error });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    let closed = false;
    res.on('close', () => {
      if (!res.writableEnded) {
        closed = true;
      }
    });

    const sendEvent = (payload: Record<string, unknown>) => {
      if (closed || res.writableEnded) return;
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    try {
      const stream = await ai.interactions.create({
        model: MODEL,
        system_instruction: parsed.systemInstruction,
        input: buildChatInputBlocks(parsed.messages),
        store: false,
        stream: true,
        generation_config: { thinking_level: 'minimal' },
      });

      let emittedChars = 0;
      for await (const event of stream) {
        if (closed) break;
        if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
          emittedChars += event.delta.text.length;
          sendEvent({ text: event.delta.text });
        }
      }

      if (!closed) {
        if (emittedChars === 0) {
          sendEvent({ error: 'Received an empty reply from AI Tutor. Please retry.' });
        } else {
          sendEvent({ done: true });
        }
      }
    } catch (err) {
      if (!closed) {
        const { message } = getApiErrorPayload(err);
        sendEvent({ error: message });
      }
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
  });

  // Multi-turn AI Study Tutor chat endpoint (non-streaming fallback)
  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'Too many messages. Wait a minute and try again.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Check Settings > Secrets to enable AI Tutor.',
      });
      return;
    }

    const parsed = parseChatPayload(req);
    if (parsed.error) {
      res.status(400).json({ error: parsed.error });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: MODEL,
        system_instruction: parsed.systemInstruction,
        input: buildChatInputBlocks(parsed.messages),
        store: false,
        generation_config: { thinking_level: 'minimal' },
      });

      const reply = cleanText(interaction.output_text, 6000);
      if (!reply) {
        res.status(502).json({ error: 'Received an empty reply from AI Tutor. Please retry.' });
        return;
      }

      res.json({ reply });
    } catch (err) {
      const { status, message } = getApiErrorPayload(err);
      res.status(status).json({ error: message });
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
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

void startServer();
