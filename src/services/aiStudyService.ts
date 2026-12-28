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

export async function streamAiChat(
  payload: AiChatRequest,
  options: {
    onDelta: (chunk: string) => void;
    signal?: AbortSignal;
  }
): Promise<string> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('You appear to be offline. Reconnect to use AI Tutor.');
  }

  let res: Response;
  try {
    res = await fetch('/api/ai/chat/stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: options.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new Error('Could not reach the AI server. Check your connection and try again.');
  }

  const contentType = res.headers.get('content-type') || '';

  if (!res.ok) {
    if (contentType.includes('application/json')) {
      try {
        const data = (await res.json()) as Record<string, unknown>;
        if (typeof data.error === 'string' && data.error.trim()) {
          throw new Error(data.error.trim());
        }
      } catch (e) {
        if (e instanceof Error && e.message) throw e;
      }
    }
    throw new Error(`AI request failed (${res.status}).`);
  }

  // Fallback if environment buffered or returned plain JSON
  if (!res.body || !contentType.includes('text/event-stream')) {
    const data = (await res.json()) as { reply?: string; error?: string };
    if (data.error) throw new Error(data.error);
    const full = data.reply || '';
    if (full) options.onDelta(full);
    return full;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let accumulated = '';

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith('data:')) continue;
        const jsonStr = line.slice(5).trim();
        if (!jsonStr) continue;

        let event: { text?: string; error?: string; done?: boolean };
        try {
          event = JSON.parse(jsonStr) as { text?: string; error?: string; done?: boolean };
        } catch {
          continue;
        }

        if (event.error) {
          throw new Error(event.error);
        }
        if (event.text) {
          accumulated += event.text;
          options.onDelta(event.text);
        }
      }
    }
  } finally {
    reader.releaseLock();
  }

  return accumulated;
}

