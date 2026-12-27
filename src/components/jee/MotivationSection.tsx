import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  Heart,
  Quote,
  RefreshCw,
  Sparkles,
} from 'lucide-react';

type QuoteCategory = 'ALL' | 'HINGLISH' | 'DISCIPLINE' | 'FOCUS' | 'SAVED';

interface MotivationQuote {
  id: string;
  text: string;
  author: string;
  category: Exclude<QuoteCategory, 'ALL' | 'SAVED'>;
}

const QUOTES: MotivationQuote[] = [
  {
    id: 'q1',
    text: 'Sapne woh nahi jo sote waqt aate hain, sapne woh hain jo sone nahi dete.',
    author: 'Dr. A.P.J. Abdul Kalam',
    category: 'HINGLISH',
  },
  {
    id: 'q2',
    text: 'Roz ka 1% improvement saal bhar mein tumhe unstoppable bana deta hai.',
    author: 'Daily JEE Rule',
    category: 'HINGLISH',
  },
  {
    id: 'q3',
    text: 'Bheed se alag dikhna hai toh tab bhi padho jab baaki sab scroll kar rahe hon.',
    author: 'Exam Mindset',
    category: 'HINGLISH',
  },
  {
    id: 'q4',
    text: 'Backlog dekhkar daro mat — aaj ka 1 lecture aur 1 DPP usko half karne ka pehla kadam hai.',
    author: 'Rehan Study Point',
    category: 'HINGLISH',
  },
  {
    id: 'q5',
    text: 'Arise, awake, and stop not until the goal is reached.',
    author: 'Swami Vivekananda',
    category: 'DISCIPLINE',
  },
  {
    id: 'q6',
    text: 'Success is the sum of small efforts, repeated day in and day out.',
    author: 'Robert Collier',
    category: 'DISCIPLINE',
  },
  {
    id: 'q7',
    text: 'Motivation gets you started; discipline keeps you finishing every DPP.',
    author: 'Study Habit',
    category: 'DISCIPLINE',
  },
  {
    id: 'q8',
    text: 'The pain of discipline weighs ounces, while the pain of regret weighs tons.',
    author: 'Jim Rohn',
    category: 'DISCIPLINE',
  },
  {
    id: 'q9',
    text: 'Starve your distractions and feed your focus — one chapter at a time.',
    author: 'Deep Work',
    category: 'FOCUS',
  },
  {
    id: 'q10',
    text: 'It is not the strongest question that breaks you, it is losing consistency before exam day.',
    author: 'JEE Prep Wisdom',
    category: 'FOCUS',
  },
  {
    id: 'q11',
    text: 'Ek ghante ka bina phone wala focus teen ghante ke half-focus se behtar hai.',
    author: 'Focus Rule',
    category: 'HINGLISH',
  },
  {
    id: 'q12',
    text: 'You do not have to be extreme, just consistent. Show up even on low-energy days.',
    author: 'Consistency Principle',
    category: 'FOCUS',
  },
  {
    id: 'q13',
    text: 'Mehnat itni khamoshi se karo ki tumhari rank shor macha de.',
    author: 'Classic Prep Mantra',
    category: 'HINGLISH',
  },
  {
    id: 'q14',
    text: 'Mistakes in practice tests are free teachers. Log them, fix them, never fear them.',
    author: 'Growth Mindset',
    category: 'FOCUS',
  },
  {
    id: 'q15',
    text: 'Don’t watch the clock; do what it does. Keep going.',
    author: 'Sam Levenson',
    category: 'DISCIPLINE',
  },
  {
    id: 'q16',
    text: 'Har tough concept pehle impossible lagta hai, jab tak tum 10 questions khud solve na kar lo.',
    author: 'Problem Solver',
    category: 'HINGLISH',
  },
];

const SAVED_KEY = 'ss_saved_quotes_v1';
const WHY_KEY = 'ss_motivation_why_v1';

function readSavedQuotes(): string[] {
  try {
    const raw = window.localStorage.getItem(SAVED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function readPersonalWhy(): string {
  try {
    return window.localStorage.getItem(WHY_KEY) || '';
  } catch {
    return '';
  }
}

const CATEGORIES: { id: QuoteCategory; label: string }[] = [
  { id: 'ALL', label: 'All' },
  { id: 'HINGLISH', label: 'Hinglish' },
  { id: 'DISCIPLINE', label: 'Discipline' },
  { id: 'FOCUS', label: 'Focus' },
  { id: 'SAVED', label: 'Saved' },
];

interface MotivationSectionProps {
  currentStreak: number;
  qualifiedToday: boolean;
  toast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const MotivationSection: React.FC<MotivationSectionProps> = ({
  currentStreak,
  qualifiedToday,
  toast,
}) => {
  const [category, setCategory] = useState<QuoteCategory>('ALL');
  const [savedIds, setSavedIds] = useState<string[]>(readSavedQuotes);
  const [quoteIdx, setQuoteIdx] = useState(() => new Date().getDate() % QUOTES.length);
  const [copied, setCopied] = useState(false);

  const [personalWhy, setPersonalWhy] = useState<string>(readPersonalWhy);
  const [editingWhy, setEditingWhy] = useState(false);
  const [draftWhy, setDraftWhy] = useState(personalWhy);

  const pool = useMemo(() => {
    if (category === 'SAVED') return QUOTES.filter((q) => savedIds.includes(q.id));
    if (category === 'ALL') return QUOTES;
    return QUOTES.filter((q) => q.category === category);
  }, [category, savedIds]);

  const activeQuote = pool.length > 0 ? pool[quoteIdx % pool.length] : null;
  const isSaved = activeQuote ? savedIds.includes(activeQuote.id) : false;

  const pepTalk = qualifiedToday
    ? 'Aaj ka target done! Ab bas calm hokar revision ya rest karo.'
    : currentStreak >= 7
      ? `${currentStreak} days strong! Yeh streak mat tootne dena — ek step aur.`
      : currentStreak >= 1
        ? `Great momentum (${currentStreak}d)! Bas aaj ka 1 goal hit karo.`
        : 'Aaj Day 1 ban sakta hai — sirf 1 lecture ya DPP complete karo!';

  const handleNext = () => {
    if (pool.length <= 1) return;
    setQuoteIdx((prev) => {
      const next = (prev + 1) % pool.length;
      return next;
    });
  };

  const toggleSave = () => {
    if (!activeQuote) return;
    const next = isSaved
      ? savedIds.filter((id) => id !== activeQuote.id)
      : [...savedIds, activeQuote.id];
    setSavedIds(next);
    try {
      window.localStorage.setItem(SAVED_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    toast(isSaved ? 'Removed from saved quotes.' : 'Quote saved to favorites!', 'info');
  };

  const handleCopy = async () => {
    if (!activeQuote) return;
    try {
      await navigator.clipboard.writeText(`"${activeQuote.text}" — ${activeQuote.author}`);
      setCopied(true);
      toast('Quote copied!', 'success');
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      toast('Could not copy quote.', 'error');
    }
  };

  const saveWhy = () => {
    const cleaned = draftWhy.trim().slice(0, 120);
    setPersonalWhy(cleaned);
    setEditingWhy(false);
    try {
      window.localStorage.setItem(WHY_KEY, cleaned);
    } catch {
      // ignore storage errors
    }
    toast(cleaned ? 'Your goal note saved!' : 'Goal note cleared.', 'success');
  };

  return (
    <div className="relative z-10 overflow-hidden rounded-2xl border border-indigo-400/25 dark:border-indigo-400/20 bg-gradient-to-br from-[#1E3A8A]/95 via-[#312E81]/95 to-[#4C1D95]/95 text-white p-4 sm:p-5 space-y-3.5 shadow-md">
      {/* Subtle geometric accent rings */}
      <svg
        aria-hidden="true"
        viewBox="0 0 260 120"
        className="pointer-events-none select-none absolute -right-6 -bottom-4 w-56 h-28 opacity-[0.16]"
      >
        <circle cx="200" cy="70" r="54" fill="none" stroke="white" strokeWidth="1.2" strokeDasharray="5 6" />
        <circle cx="200" cy="70" r="32" fill="none" stroke="#FDE68A" strokeWidth="1.1" />
        <path fill="#FDE68A" d="M126 24l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
        <path fill="#99F6E4" d="M74 88l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z" />
      </svg>

      {/* Luminous top hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#38BDF8] via-[#FDE68A] to-[#F472B6]"
      />

      {/* Header + Streak-aware pep talk */}
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-white/16 border border-white/25 flex items-center justify-center shrink-0">
            <Sparkles size={17} className="text-[#FDE68A]" />
          </div>
          <div className="min-w-0">
            <h4 className="font-display text-[15px] font-bold leading-tight text-white">
              Daily Motivation
            </h4>
            <p className="text-[11px] text-white/82 leading-snug truncate">
              {pepTalk}
            </p>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar shrink-0">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setCategory(c.id);
                setQuoteIdx(0);
              }}
              className={`h-7 px-2.5 rounded-full text-[10.5px] font-semibold whitespace-nowrap transition-colors ${
                category === c.id
                  ? 'bg-white text-[#1E3A8A] shadow-sm'
                  : 'bg-white/12 text-white/85 hover:bg-white/22'
              }`}
            >
              {c.label}
              {c.id === 'SAVED' && savedIds.length > 0 ? ` (${savedIds.length})` : ''}
            </button>
          ))}
        </div>
      </div>

      {/* Quote Showcase */}
      <div className="relative z-10 rounded-xl bg-white/10 border border-white/15 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {activeQuote ? (
          <>
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-start gap-2">
                <Quote size={16} className="text-[#FDE68A] shrink-0 mt-0.5 rotate-180" />
                <p className="font-display text-[14.5px] sm:text-[16px] font-semibold leading-snug text-white">
                  {activeQuote.text}
                </p>
              </div>
              <div className="pl-6 text-[11px] font-medium text-white/75 flex items-center gap-2">
                <span>— {activeQuote.author}</span>
                <span aria-hidden="true">·</span>
                <span className="capitalize">{activeQuote.category.toLowerCase()}</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
              <button
                type="button"
                onClick={toggleSave}
                aria-label={isSaved ? 'Remove favorite quote' : 'Save quote'}
                className={`w-8 h-8 rounded-full border flex items-center justify-center transition-colors active:scale-90 ${
                  isSaved
                    ? 'bg-rose-500/90 border-rose-300/60 text-white'
                    : 'bg-white/12 border-white/20 text-white/85 hover:bg-white/22'
                }`}
              >
                <Heart size={14} className={isSaved ? 'fill-current' : ''} />
              </button>
              <button
                type="button"
                onClick={() => void handleCopy()}
                aria-label="Copy quote"
                className="w-8 h-8 rounded-full bg-white/12 hover:bg-white/22 border border-white/20 text-white/85 flex items-center justify-center transition-colors active:scale-90"
              >
                {copied ? <Check size={14} className="text-[#5EEAD4]" /> : <Copy size={14} />}
              </button>
              <button
                type="button"
                onClick={handleNext}
                disabled={pool.length <= 1}
                aria-label="Next quote"
                className="h-8 px-3 rounded-full bg-white text-[#1E3A8A] hover:bg-[#FDE68A] text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors active:scale-95 disabled:opacity-50"
              >
                <RefreshCw size={12.5} />
                Next
              </button>
            </div>
          </>
        ) : (
          <div className="w-full py-2 text-center text-xs text-white/80">
            No saved quotes yet — tap the heart button on any quote to save it here!
          </div>
        )}
      </div>

      {/* Personal "My Why" Dream Goal Line */}
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-0.5 text-xs">
        {editingWhy ? (
          <div className="flex items-center gap-2 w-full">
            <input
              type="text"
              value={draftWhy}
              onChange={(e) => setDraftWhy(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') saveWhy();
                if (e.key === 'Escape') setEditingWhy(false);
              }}
              placeholder="Write your target (e.g. IIT Bombay CSE — Roz 1% better!)"
              maxLength={120}
              className="flex-1 min-w-0 h-8 px-3 rounded-full bg-white/16 border border-white/30 text-white placeholder:text-white/55 text-xs focus:outline-none focus:ring-2 focus:ring-[#FDE68A]"
            />
            <button
              type="button"
              onClick={saveWhy}
              className="h-8 px-3.5 rounded-full bg-[#FDE68A] text-[#1E293B] text-[11px] font-bold whitespace-nowrap shrink-0"
            >
              Save
            </button>
          </div>
        ) : (
          <>
            <div className="min-w-0 text-white/85 truncate">
              <span className="font-semibold text-[#FDE68A]">My Why:</span>{' '}
              {personalWhy || 'Set your dream college or daily reminder to stay focused.'}
            </div>
            <button
              type="button"
              onClick={() => {
                setDraftWhy(personalWhy);
                setEditingWhy(true);
              }}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-white/90 hover:text-[#FDE68A] transition-colors shrink-0 whitespace-nowrap self-start sm:self-center"
            >
              <Edit3 size={12} /> {personalWhy ? 'Edit Goal' : 'Write Goal'}
            </button>
          </>
        )}
      </div>
    </div>
  );
};
