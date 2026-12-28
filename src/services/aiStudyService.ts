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

async function postJson<T>(url: string, body: unknown): Promise<T> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('You appear to be offline. Reconnect to use Gemini AI Study Helper.');
  }

  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('Could not reach the AI server. Check your connection and try again.');
  }

  let data: Record<string, unknown> = {};
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    // non-JSON response (e.g., static hosting without server backend)
    throw new Error(
      res.ok
        ? 'AI endpoint returned an invalid response.'
        : 'AI server endpoint is unavailable in this environment.'
    );
  }

  if (!res.ok) {
    const errMsg = typeof data.error === 'string' && data.error.trim()
      ? data.error.trim()
      : `AI request failed (${res.status}).`;
    throw new Error(errMsg);
  }

  return data as unknown as T;
}

export function requestAiExplanation(payload: AiExplainRequest): Promise<AiExplainResponse> {
  return postJson<AiExplainResponse>('/api/ai/explain', payload);
}

export function requestAiDailyPlan(payload: AiDailyPlanRequest): Promise<AiDailyPlanResponse> {
  return postJson<AiDailyPlanResponse>('/api/ai/daily-plan', payload);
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

export function requestAiChat(payload: AiChatRequest): Promise<AiChatResponse> {
  return postJson<AiChatResponse>('/api/ai/chat', payload);
}
