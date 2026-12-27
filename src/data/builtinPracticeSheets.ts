import { MATHS_SETS_SHEET } from './sheets/mathsSetsSheet';
import type { BuiltinPracticeSheet, PracticeQuestion } from '../types/practiceSheet';

/**
 * Central registry for all native, single-page built-in Practice Sheets.
 * Future chapters simply import their data file and append here.
 */
export const BUILTIN_PRACTICE_SHEETS: BuiltinPracticeSheet[] = [
  MATHS_SETS_SHEET,
];

export interface SheetQuestionProgress {
  /** Selected option id ('a'..'d'), comma-separated multi ('a,b,c,d'), numerical string, or 'done' */
  selected?: string;
  /** True once the student has entered/picked a response */
  checked?: boolean;
  /** Computed when sheet is submitted */
  correct?: boolean;
}

export type SheetProgressMap = Record<number, SheetQuestionProgress>;

export interface SheetSessionState {
  answers: SheetProgressMap;
  elapsedSeconds: number;
  submitted: boolean;
  submittedAt?: number;
}

const LEGACY_KEY = 'ss_builtin_sheet_progress_v1';
const SESSION_KEY = 'ss_builtin_sheet_session_v2';

type AllSessions = Record<string, SheetSessionState>;

function readAllSessions(): AllSessions {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as AllSessions) : {};
  } catch {
    return {};
  }
}

function writeAllSessions(data: AllSessions): void {
  try {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export function normalizeMulti(value: string): string {
  return value
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
    .sort()
    .join(',');
}

export function normalizeNumeric(value: string): string {
  const trimmed = value.trim().replace(/,/g, '');
  if (!trimmed) return '';
  const n = Number(trimmed);
  return Number.isFinite(n) ? String(n) : trimmed.toLowerCase();
}

export function evaluateQuestionResponse(
  q: PracticeQuestion,
  selected: string | undefined
): boolean | undefined {
  if (q.kind === 'SUBJECTIVE') return undefined;
  const val = (selected || '').trim();
  if (!val) return false;
  if (q.kind === 'MCQ') return val.toLowerCase() === q.answer.toLowerCase();
  if (q.kind === 'MULTI') return normalizeMulti(val) === normalizeMulti(q.answer);
  if (q.kind === 'NUMERICAL') return normalizeNumeric(val) === normalizeNumeric(q.answer);
  return false;
}

export function loadSheetSession(sheetId: string): SheetSessionState {
  const all = readAllSessions();
  const existing = all[sheetId];
  if (existing && typeof existing === 'object') {
    return {
      answers: existing.answers && typeof existing.answers === 'object' ? existing.answers : {},
      elapsedSeconds: Number.isFinite(existing.elapsedSeconds) ? Math.max(0, Math.floor(existing.elapsedSeconds)) : 0,
      submitted: Boolean(existing.submitted),
      submittedAt: existing.submittedAt,
    };
  }

  // Fallback migration from v1 answers map
  try {
    const legacyRaw = window.localStorage.getItem(LEGACY_KEY);
    if (legacyRaw) {
      const legacyParsed = JSON.parse(legacyRaw) as Record<string, SheetProgressMap>;
      if (legacyParsed?.[sheetId]) {
        return {
          answers: legacyParsed[sheetId],
          elapsedSeconds: 0,
          submitted: false,
        };
      }
    }
  } catch {
    // Ignore parse errors
  }

  return {
    answers: {},
    elapsedSeconds: 0,
    submitted: false,
  };
}

export function saveSheetSession(sheetId: string, session: SheetSessionState): void {
  const all = readAllSessions();
  all[sheetId] = session;
  writeAllSessions(all);
}

export function clearSheetSession(sheetId: string): void {
  const all = readAllSessions();
  delete all[sheetId];
  writeAllSessions(all);
  try {
    const legacyRaw = window.localStorage.getItem(LEGACY_KEY);
    if (legacyRaw) {
      const legacyParsed = JSON.parse(legacyRaw) as Record<string, SheetProgressMap>;
      if (legacyParsed?.[sheetId]) {
        delete legacyParsed[sheetId];
        window.localStorage.setItem(LEGACY_KEY, JSON.stringify(legacyParsed));
      }
    }
  } catch {
    // Ignore
  }
}

export function formatElapsedTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

export function summarizeSheetSession(
  sheet: BuiltinPracticeSheet,
  session: SheetSessionState
): {
  attempted: number;
  correct: number;
  wrong: number;
  skipped: number;
  gradedTotal: number;
  total: number;
  pct: number;
  accuracy: number;
  submitted: boolean;
  elapsedSeconds: number;
} {
  const total = sheet.questions.length;
  let attempted = 0;
  let correct = 0;
  let wrong = 0;
  let gradedTotal = 0;

  for (const q of sheet.questions) {
    const isGraded = q.kind !== 'SUBJECTIVE';
    if (isGraded) gradedTotal += 1;

    const entry = session.answers[q.num];
    const hasAnswer = Boolean(entry?.selected && entry.selected.trim().length > 0);
    if (hasAnswer) attempted += 1;

    if (session.submitted && isGraded) {
      if (hasAnswer) {
        const ok =
          entry?.correct !== undefined
            ? entry.correct
            : evaluateQuestionResponse(q, entry?.selected);
        if (ok) correct += 1;
        else wrong += 1;
      }
    }
  }

  const skipped = Math.max(0, gradedTotal - (correct + wrong));
  const accuracy =
    correct + wrong > 0 ? Math.round((correct / (correct + wrong)) * 100) : 0;

  return {
    attempted,
    correct,
    wrong,
    skipped,
    gradedTotal,
    total,
    pct: total ? Math.round((attempted / total) * 100) : 0,
    accuracy,
    submitted: session.submitted,
    elapsedSeconds: session.elapsedSeconds,
  };
}
