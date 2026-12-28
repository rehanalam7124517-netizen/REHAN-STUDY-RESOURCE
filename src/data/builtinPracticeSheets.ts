import { MATHS_BASIC_SHEET } from './sheets/mathsBasicSheet';
import { MATHS_SETS_SHEET } from './sheets/mathsSetsSheet';
import { MATHS_TRIG_RATIOS_SHEET } from './sheets/mathsTrigRatiosSheet';
import { MATHS_TRIG_EQUATIONS_SHEET } from './sheets/mathsTrigEquationsSheet';
import { MATHS_QUADRATIC_SHEET } from './sheets/mathsQuadraticSheet';
import { MATHS_SEQUENCE_SHEET } from './sheets/mathsSequenceSheet';
import { MATHS_BINOMIAL_SHEET } from './sheets/mathsBinomialSheet';
import { PHYSICS_BASIC_MATHS_SHEET } from './sheets/physicsBasicMathsSheet';
import { PHYSICS_UNITS_SHEET } from './sheets/physicsUnitsSheet';
import { PHYSICS_VECTOR_SHEET } from './sheets/physicsVectorSheet';
import { PHYSICS_MOTION_PLANE_SHEET } from './sheets/physicsMotionPlaneSheet';
import { PHYSICS_RELATIVE_MOTION_SHEET } from './sheets/physicsRelativeMotionSheet';
import { PHYSICS_NLM_SHEET } from './sheets/physicsNlmSheet';
import { PHYSICS_FRICTION_SHEET } from './sheets/physicsFrictionSheet';
import { PHYSICS_CIRCULAR_MOTION_SHEET } from './sheets/physicsCircularMotionSheet';
import { PHYSICS_WORK_POWER_ENERGY_SHEET } from './sheets/physicsWorkPowerEnergySheet';
import { CHEM_MOLE_CONCEPT_SHEET } from './sheets/chemMoleConceptSheet';
import { CHEM_STRUCTURE_ATOM_SHEET } from './sheets/chemStructureAtomSheet';
import { CHEM_PERIODIC_TABLE_SHEET } from './sheets/chemPeriodicTableSheet';
import { CHEM_CHEMICAL_BONDING_SHEET } from './sheets/chemChemicalBondingSheet';
import { CHEM_IUPAC_SHEET } from './sheets/chemIupacSheet';
import { CHEM_IUPAC_WORKSHEET } from './sheets/chemIupacPracticeSheet';
import { CHEM_ISOMERISM_SHEET } from './sheets/chemIsomerismSheet';
import type { BuiltinPracticeSheet, PracticeQuestion } from '../types/practiceSheet';

/**
 * Central registry for all native, single-page built-in Practice Sheets.
 * Grouped by subject:
 *   Mathematics (7) → Physics (9) → Physical Chemistry (2) → Inorganic Chemistry (2) → Organic Chemistry (3)
 */
export const BUILTIN_PRACTICE_SHEETS: BuiltinPracticeSheet[] = [
  // Mathematics (exact original order)
  MATHS_BASIC_SHEET,
  MATHS_SETS_SHEET,
  MATHS_TRIG_RATIOS_SHEET,
  MATHS_TRIG_EQUATIONS_SHEET,
  MATHS_QUADRATIC_SHEET,
  MATHS_SEQUENCE_SHEET,
  MATHS_BINOMIAL_SHEET,
  // Physics
  PHYSICS_BASIC_MATHS_SHEET,
  PHYSICS_UNITS_SHEET,
  PHYSICS_VECTOR_SHEET,
  PHYSICS_MOTION_PLANE_SHEET,
  PHYSICS_RELATIVE_MOTION_SHEET,
  PHYSICS_NLM_SHEET,
  PHYSICS_FRICTION_SHEET,
  PHYSICS_CIRCULAR_MOTION_SHEET,
  PHYSICS_WORK_POWER_ENERGY_SHEET,
  // Physical Chemistry
  CHEM_MOLE_CONCEPT_SHEET,
  CHEM_STRUCTURE_ATOM_SHEET,
  // Inorganic Chemistry
  CHEM_PERIODIC_TABLE_SHEET,
  CHEM_CHEMICAL_BONDING_SHEET,
  // Organic Chemistry (both IUPAC sheets + Isomerism)
  CHEM_IUPAC_WORKSHEET,
  CHEM_IUPAC_SHEET,
  CHEM_ISOMERISM_SHEET,
];

export interface SheetQuestionProgress {
  /** Selected option id ('a'..'d'), comma-separated multi ('a,b,c,d'), numerical string, or JSON map of sub-part answers for SUBJECTIVE */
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
  const cleaned = value
    .trim()
    .replace(/,/g, '')
    .replace(/−/g, '-')
    .replace(/×/g, '*')
    .replace(/π/g, 'pi')
    .replace(/√/g, 'sqrt')
    .replace(/°/g, '')
    .replace(/±/g, '+-')
    .replace(/θ/g, 'theta');
  if (!cleaned) return '';
  // Match simple fractions like "5/2" or "-3/4" to numeric equivalents
  const fracMatch = cleaned.match(/^(-?\d+(?:\.\d+)?)\s*\/\s*(-?\d+(?:\.\d+)?)$/);
  if (fracMatch) {
    const den = Number(fracMatch[2]);
    if (Number.isFinite(den) && den !== 0) {
      const val = Number(fracMatch[1]) / den;
      if (Number.isFinite(val)) return String(Number(val.toFixed(6)));
    }
  }
  const n = Number(cleaned);
  if (Number.isFinite(n)) return String(Number(n.toFixed(6)));
  // For letters, expressions, units, or text answers, compare case-insensitively with collapsed whitespace
  return cleaned.replace(/\s+/g, ' ').toLowerCase();
}

/**
 * Normalizes final answers across numbers, sets ("{5, 6, 7, 8}"), letters ("a, b, c"),
 * expressions ("2pi", "sqrt(3)"), and text/chemistry names ("3-methyl pentane").
 */
export function normalizeSetValue(value: string): string {
  const cleaned = value
    .trim()
    .replace(/[{}()[\]°]/g, '')
    .replace(/−/g, '-')
    .replace(/×/g, '*')
    .replace(/phi/gi, '∅')
    .replace(/π/g, 'pi')
    .replace(/√/g, 'sqrt')
    .replace(/±/g, '+-')
    .replace(/θ/g, 'theta');
  if (!cleaned) return '';
  if (cleaned === '∅' || cleaned.toLowerCase() === 'empty' || cleaned.toLowerCase() === 'null') {
    return '∅';
  }
  // If it looks like a single expression or multi-word phrase/name (not a comma-separated list of short items), keep word order
  if (!cleaned.includes(',')) {
    const words = cleaned.split(/\s+/).filter(Boolean);
    const allPureNumbers = words.every((t) => /^-?\d+(\.\d+)?$/.test(t));
    if (!allPureNumbers) {
      return cleaned.replace(/\s+/g, '').toLowerCase();
    }
  } else {
    const commaParts = cleaned
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);
    const looksLikePhraseWithComma = commaParts.some((p) => p.includes(' ') && /[a-z]/i.test(p));
    if (looksLikePhraseWithComma) {
      return commaParts.map((p) => p.replace(/\s+/g, '').toLowerCase()).join(',');
    }
  }
  const tokens = cleaned
    .split(/[,\s]+/)
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  const unique = Array.from(new Set(tokens));
  const allNumeric = unique.every((t) => /^-?\d+(\.\d+)?$/.test(t));
  unique.sort((a, b) => (allNumeric ? Number(a) - Number(b) : a.localeCompare(b)));
  return unique.join(',');
}

export function parseSubAnswersMap(selected: string | undefined): Record<number, string> {
  if (!selected) return {};
  try {
    const parsed = JSON.parse(selected);
    if (parsed && typeof parsed === 'object') {
      return parsed as Record<number, string>;
    }
    return {};
  } catch {
    return {};
  }
}

export function hasAnySubAnswer(selected: string | undefined): boolean {
  const map = parseSubAnswersMap(selected);
  return Object.values(map).some((v) => typeof v === 'string' && v.trim().length > 0);
}

export function evaluateSubjectiveSubParts(
  q: PracticeQuestion,
  selected: string | undefined
): { results: boolean[]; allCorrect: boolean; anyAnswered: boolean } {
  if (!q.subAnswers || q.subAnswers.length === 0) {
    return { results: [], allCorrect: false, anyAnswered: false };
  }
  const map = parseSubAnswersMap(selected);
  let anyAnswered = false;
  const results = q.subAnswers.map((sub, idx) => {
    const userVal = (map[idx] || '').trim();
    if (userVal) anyAnswered = true;
    if (!userVal) return false;
    return normalizeSetValue(userVal) === normalizeSetValue(sub.value);
  });
  return {
    results,
    allCorrect: results.length > 0 && results.every(Boolean),
    anyAnswered,
  };
}

export function isQuestionAnswered(
  q: PracticeQuestion,
  entry: SheetQuestionProgress | undefined
): boolean {
  if (!entry?.selected) return false;
  if (q.kind === 'SUBJECTIVE' && q.subAnswers?.length) {
    return hasAnySubAnswer(entry.selected);
  }
  return entry.selected.trim().length > 0;
}

export function isQuestionGradable(q: PracticeQuestion): boolean {
  if (q.kind !== 'SUBJECTIVE') return true;
  return Boolean(q.subAnswers && q.subAnswers.length > 0);
}

export function evaluateQuestionResponse(
  q: PracticeQuestion,
  selected: string | undefined
): boolean | undefined {
  if (q.kind === 'SUBJECTIVE') {
    if (!q.subAnswers?.length) return undefined;
    const { allCorrect } = evaluateSubjectiveSubParts(q, selected);
    return allCorrect;
  }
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
      elapsedSeconds: Number.isFinite(existing.elapsedSeconds)
        ? Math.max(0, Math.floor(existing.elapsedSeconds))
        : 0,
      submitted: Boolean(existing.submitted),
      submittedAt: existing.submittedAt,
    };
  }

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
    const isGraded = isQuestionGradable(q);
    if (isGraded) gradedTotal += 1;

    const entry = session.answers[q.num];
    const hasAnswer = isQuestionAnswered(q, entry);
    if (hasAnswer) attempted += 1;

    if (session.submitted && isGraded && hasAnswer) {
      const ok =
        entry?.correct !== undefined
          ? entry.correct
          : evaluateQuestionResponse(q, entry?.selected);
      if (ok) correct += 1;
      else wrong += 1;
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
