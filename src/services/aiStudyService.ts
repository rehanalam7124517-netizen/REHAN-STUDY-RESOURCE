import { getGenerativeModel, Schema, type Content } from 'firebase/ai';
import { ai } from '../firebase';

export type AiExplainMode = 'mistake' | 'note' | 'question';

export interface AiExplainRequest {
  mode: AiExplainMode;
  subject: string;
  topic: string;
  content?: string;
  question?: string;
  userAnswer?: string;
  correctAnswer?: string;
  errorType?: string;
}

export interface AiExplainResponse {
  explanation: string;
  keyTakeaway: string;
  quickTip: string;
  practiceHint: string;
}

export interface AiDailyPlanRequest {
  date: string;
  targetHours: number;
  examYear: number;
  subjects: string[];
  pendingLectures: string[];
  dueRevisions: string[];
  openMistakes: string[];
  syllabusInProgress: string[];
  peakWindow?: string;
  focusMood?: string;
}

export interface AiPlanBlock {
  timeLabel: string;
  subject: string;
  title: string;
  durationMinutes: number;
  type: 'LECTURE' | 'PRACTICE' | 'REVISION' | 'MISTAKE_FIX' | 'MOCK';
  reason: string;
}

export interface AiDailyPlanResponse {
  focusSummary: string;
  priorityTip: string;
  blocks: AiPlanBlock[];
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  createdAt: string;
}

export interface AiChatRequest {
  messages: Array<{ role: 'user' | 'model'; text: string }>;
  subject?: string;
  examYear?: number;
  studentContext?: string;
}

export interface AiChatResponse {
  reply: string;
}

const DEFAULT_MODEL = 'gemini-2.5-flash';

function ensureAiReady() {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('You appear to be offline. Reconnect to use Firebase AI Logic.');
  }
  if (!ai) {
    throw new Error('Firebase AI Logic is not initialized. Check your Firebase configuration.');
  }
  return ai;
}

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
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

function formatAiError(err: unknown): Error {
  if (err instanceof DOMException && err.name === 'AbortError') {
    return err;
  }
  const msg = err instanceof Error ? err.message : String(err || 'AI request failed.');
  const low = msg.toLowerCase();

  if (low.includes('api-not-enabled') || low.includes('firebase ai') && low.includes('enable')) {
    return new Error(
      'Firebase AI Logic (Gemini Developer API) is not enabled yet for this project in the Firebase Console.'
    );
  }
  if (low.includes('quota') || low.includes('429') || low.includes('resource_exhausted')) {
    return new Error('AI rate limit reached. Please wait a moment and try again.');
  }
  if (low.includes('permission_denied') || low.includes('403') || low.includes('app check')) {
    return new Error('Firebase AI access denied. Verify Firebase AI Logic and domain/App Check settings.');
  }
  if (low.includes('network') || low.includes('failed to fetch')) {
    return new Error('Could not reach Firebase AI Logic. Check your internet connection and retry.');
  }
  return new Error(msg.slice(0, 260) || 'AI request failed. Please try again.');
}

function prepareChatSessionPayload(payload: AiChatRequest): {
  systemInstruction: string;
  history: Content[];
  latestMessage: string;
} {
  const sanitized = (Array.isArray(payload.messages) ? payload.messages : [])
    .filter(
      (m): m is { role: 'user' | 'model'; text: string } =>
        Boolean(m) &&
        (m.role === 'user' || m.role === 'model') &&
        typeof m.text === 'string' &&
        m.text.trim().length > 0
    )
    .slice(-10)
    .map((m) => ({
      role: m.role,
      text: m.text.trim().slice(0, 2200),
    }));

  if (sanitized.length === 0 || sanitized[sanitized.length - 1].role !== 'user') {
    throw new Error('Send a non-empty message to discuss with AI Tutor.');
  }

  const latestMessage = sanitized[sanitized.length - 1].text;
  const rawPrior = sanitized.slice(0, -1);

  // Merge consecutive same-role messages and enforce strict user -> model alternation
  const normalizedPrior: Array<{ role: 'user' | 'model'; text: string }> = [];
  for (const msg of rawPrior) {
    // History must start with a user turn
    if (normalizedPrior.length === 0 && msg.role !== 'user') continue;
    const prev = normalizedPrior[normalizedPrior.length - 1];
    if (prev && prev.role === msg.role) {
      prev.text = `${prev.text}\n\n${msg.text}`.slice(0, 2200);
    } else {
      normalizedPrior.push({ role: msg.role, text: msg.text });
    }
  }

  // Because we send latestMessage with role 'user' next, history MUST end with a 'model' turn
  while (
    normalizedPrior.length > 0 &&
    normalizedPrior[normalizedPrior.length - 1].role !== 'model'
  ) {
    normalizedPrior.pop();
  }

  const history: Content[] = normalizedPrior.map((m) => ({
    role: m.role,
    parts: [{ text: m.text }],
  }));

  const subject = cleanText(payload.subject, 50) || 'All Subjects';
  const examYear =
    Number.isFinite(Number(payload.examYear))
      ? Math.max(2025, Math.min(2035, Number(payload.examYear)))
      : 2028;
  const studentContext = cleanText(payload.studentContext, 450);

  const systemInstruction = [
    `You are StudySync AI Tutor — a crisp, accurate JEE/NEET mentor (target: JEE ${examYear}).`,
    `Focus subject: ${subject}.`,
    studentContext ? `Context: ${studentContext}` : '',
    'Mirror the student language naturally (English, Hindi, or Hinglish).',
    'Be fast, direct, and structured for mobile reading: short headings (###), bullet steps, bold key formulas, and plain Unicode math symbols (², ³, √, Δ, π, →, ≤, ≥, ≠, ∫, ∑) instead of raw LaTeX dollar signs. Skip fluff and long intros.',
  ]
    .filter(Boolean)
    .join(' ');

  return { systemInstruction, history, latestMessage };
}

const EXPLAIN_SCHEMA = Schema.object({
  properties: {
    explanation: Schema.string({
      description: 'Clear step-by-step explanation in 3-5 short sentences or bullet lines.',
    }),
    keyTakeaway: Schema.string({
      description: 'Single crisp rule/formula/concept to remember (1-2 sentences).',
    }),
    quickTip: Schema.string({
      description: 'Practical exam-hall trap warning or memory hook (1 sentence).',
    }),
    practiceHint: Schema.string({
      description: 'One fast self-check prompt or follow-up problem idea (1 sentence).',
    }),
  },
});

const DAILY_PLAN_SCHEMA = Schema.object({
  properties: {
    focusSummary: Schema.string({
      description: 'Brief 1-2 sentence overview of today strategy.',
    }),
    priorityTip: Schema.string({
      description: 'One high-leverage tip for sticking to the plan today.',
    }),
    blocks: Schema.array({
      items: Schema.object({
        properties: {
          timeLabel: Schema.string({
            description: 'Suggested slot such as "Morning · 6:30–8:00 AM" or "Block 1".',
          }),
          subject: Schema.string({
            description: 'Subject name (Physics, Chemistry, Mathematics, Biology, or Mixed).',
          }),
          title: Schema.string({
            description: 'Clear actionable task title under 80 characters.',
          }),
          durationMinutes: Schema.integer({
            description: 'Duration in minutes matching the full lecture length (15 to 360).',
          }),
          type: Schema.enumString({
            enum: ['LECTURE', 'PRACTICE', 'REVISION', 'MISTAKE_FIX', 'MOCK'],
          }),
          reason: Schema.string({
            description: 'Short 1-sentence reason why this block is prioritized today.',
          }),
        },
      }),
    }),
  },
});

export async function requestAiExplanation(payload: AiExplainRequest): Promise<AiExplainResponse> {
  const aiInstance = ensureAiReady();

  const subject = cleanText(payload.subject, 60) || 'JEE Subject';
  const topic = cleanText(payload.topic, 200);
  const content = cleanText(payload.content, 5000);
  const question = cleanText(payload.question, 2500);
  const userAnswer = cleanText(payload.userAnswer, 500);
  const correctAnswer = cleanText(payload.correctAnswer, 500);
  const errorType = cleanText(payload.errorType, 40);

  if (!topic && !content && !question) {
    throw new Error('Provide a topic, note, or question to explain.');
  }

  let prompt = '';
  if (payload.mode === 'mistake') {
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
  } else if (payload.mode === 'question') {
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
    const model = getGenerativeModel(aiInstance, {
      model: DEFAULT_MODEL,
      systemInstruction:
        'You are an encouraging, razor-sharp JEE/NEET tutor. Keep explanations concise, accurate, friendly, and easy to revise on a phone. Never use markdown code fences inside JSON strings. Use plain Unicode math symbols (², ³, √, Δ, π, →, ≤, ≥, ≠) instead of raw LaTeX dollar signs.',
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: EXPLAIN_SCHEMA,
      },
    });

    const result = await model.generateContent(prompt);
    const parsed = parseJsonSafe<Partial<AiExplainResponse> | null>(result.response.text(), null);

    if (!parsed || !parsed.explanation) {
      throw new Error('Received an unexpected AI response format. Please retry.');
    }

    return {
      explanation: cleanText(parsed.explanation, 3000),
      keyTakeaway: cleanText(parsed.keyTakeaway, 800),
      quickTip: cleanText(parsed.quickTip, 600),
      practiceHint: cleanText(parsed.practiceHint, 600),
    };
  } catch (err) {
    throw formatAiError(err);
  }
}

export async function requestAiDailyPlan(payload: AiDailyPlanRequest): Promise<AiDailyPlanResponse> {
  const aiInstance = ensureAiReady();

  const date = cleanText(payload.date, 20) || new Date().toISOString().slice(0, 10);
  const targetHoursRaw = Number(payload.targetHours);
  const targetHours = Number.isFinite(targetHoursRaw)
    ? Math.max(1, Math.min(16, targetHoursRaw))
    : 6;
  const examYearRaw = Number(payload.examYear);
  const examYear = Number.isFinite(examYearRaw) ? Math.max(2025, Math.min(2035, examYearRaw)) : 2028;
  const peakWindow = cleanText(payload.peakWindow, 80);
  const focusMood = cleanText(payload.focusMood, 120);

  const pendingLectures = (payload.pendingLectures || []).slice(0, 10);
  const dueRevisions = (payload.dueRevisions || []).slice(0, 10);
  const openMistakes = (payload.openMistakes || []).slice(0, 8);
  const syllabusInProgress = (payload.syllabusInProgress || []).slice(0, 10);
  const subjects = (payload.subjects || []).slice(0, 6);

  const contextPrompt = [
    `Create a realistic, strict sequential daily study plan for ${date} (Target exam: JEE ${examYear}).`,
    `Daily study budget: ${targetHours} hours total (do NOT split lectures!).`,
    subjects.length ? `Active subjects: ${subjects.join(', ')}.` : '',
    peakWindow
      ? `Student's peak focus window from analytics: ${peakWindow}. Schedule the hardest full lecture cycle here.`
      : '',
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
      "3. Immediately AFTER each LECTURE block, schedule a PRACTICE block (solve that exact lecture's Practice Sheet / DPP).",
      '4. Immediately AFTER that PRACTICE block, schedule a REVISION block (revise notes, formulas, and mistakes from that exact lecture).',
      "5. Only after completing [FULL LECTURE → PRACTICE SHEET → REVISION] for Lecture 1 may you start Lecture 2's [FULL LECTURE → PRACTICE SHEET → REVISION] cycle.",
      '6. Fit as many complete cycles as fit comfortably inside the daily study budget. If lectures are empty, create a focused Practice → Revision cycle from due revisions or open mistakes.',
    ].join('\n'),
  ]
    .filter(Boolean)
    .join('\n\n');

  try {
    const model = getGenerativeModel(aiInstance, {
      model: DEFAULT_MODEL,
      systemInstruction:
        'You are an expert JEE/NEET study strategist. Strictly follow the complete-cycle method: NEVER split a lecture into fractions like 1.5 or interrupt a lecture. Every lecture must follow the exact sequence: (1) Full Lecture -> (2) Practice Sheet / DPP for that lecture -> (3) Revision for that lecture. Keep block titles clear with the lecture name and exact cycle step.',
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: DAILY_PLAN_SCHEMA,
      },
    });

    const result = await model.generateContent(contextPrompt);
    const parsed = parseJsonSafe<{
      focusSummary?: string;
      priorityTip?: string;
      blocks?: Array<{
        timeLabel?: string;
        subject?: string;
        title?: string;
        durationMinutes?: number;
        type?: string;
        reason?: string;
      }>;
    } | null>(result.response.text(), null);

    if (!parsed || !Array.isArray(parsed.blocks) || parsed.blocks.length === 0) {
      throw new Error('Received an unexpected AI plan format. Please retry.');
    }

    const allowedTypes = new Set<AiPlanBlock['type']>([
      'LECTURE',
      'PRACTICE',
      'REVISION',
      'MISTAKE_FIX',
      'MOCK',
    ]);

    return {
      focusSummary: cleanText(parsed.focusSummary, 400),
      priorityTip: cleanText(parsed.priorityTip, 300),
      blocks: parsed.blocks.slice(0, 9).map((b) => {
        const normalizedType = String(b.type || '').toUpperCase() as AiPlanBlock['type'];
        return {
          timeLabel: cleanText(b.timeLabel, 50) || 'Focus Block',
          subject: cleanText(b.subject, 40) || 'Mixed',
          title: cleanText(b.title, 120) || 'Focused Study Session',
          durationMinutes: Math.max(15, Math.min(360, Math.round(Number(b.durationMinutes) || 60))),
          type: allowedTypes.has(normalizedType) ? normalizedType : 'REVISION',
          reason: cleanText(b.reason, 220),
        };
      }),
    };
  } catch (err) {
    throw formatAiError(err);
  }
}

export async function requestAiChat(payload: AiChatRequest): Promise<AiChatResponse> {
  const aiInstance = ensureAiReady();
  const { systemInstruction, history, latestMessage } = prepareChatSessionPayload(payload);

  try {
    const model = getGenerativeModel(aiInstance, {
      model: DEFAULT_MODEL,
      systemInstruction,
    });
    const chat = model.startChat({ history });
    const result = await chat.sendMessage(latestMessage);
    const reply = cleanText(result.response.text(), 6000);
    if (!reply) {
      throw new Error('Received an empty reply from AI Tutor. Please retry.');
    }
    return { reply };
  } catch (err) {
    throw formatAiError(err);
  }
}

export async function streamAiChat(
  payload: AiChatRequest,
  options: {
    onDelta: (chunk: string) => void;
    signal?: AbortSignal;
  }
): Promise<string> {
  const aiInstance = ensureAiReady();
  const { systemInstruction, history, latestMessage } = prepareChatSessionPayload(payload);

  try {
    const model = getGenerativeModel(aiInstance, {
      model: DEFAULT_MODEL,
      systemInstruction,
    });
    const chat = model.startChat({ history });
    const streamResult = await chat.sendMessageStream(latestMessage, {
      signal: options.signal,
    });

    let accumulated = '';
    for await (const chunk of streamResult.stream) {
      if (options.signal?.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }
      const text = chunk.text();
      if (text) {
        accumulated += text;
        options.onDelta(text);
      }
    }

    return accumulated;
  } catch (err) {
    throw formatAiError(err);
  }
}
