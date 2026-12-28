import React, { useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  AlertCircle,
  CheckCircle2,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AiStudyHelperModal } from '../../components/jee/AiStudyHelperModal';
import { PageBanner } from '../../components/jee/PageBanner';
import { ProSelect } from '../../components/jee/ProSelect';
import { getTodayStr } from '../../data/jeeDefaults';
import { FORMULA_SUBJECT_META, type FormulaSubject } from '../../data/jeeFormulas';
import { addMistakeLog, deleteMistakeLog, updateMistakeLog } from '../../services/jeeStore';
import type { MistakeEntryType, MistakeLog } from '../../types/jee';

export type MistakeType = MistakeEntryType;

const ERROR_META: Record<MistakeType, { label: string; color: string; bg: string }> = {
  SILLY: { label: 'Silly Error', color: '#D97706', bg: 'var(--hue-amber-bg)' },
  CONCEPT: { label: 'Concept Gap', color: '#E11D48', bg: 'var(--hue-rose-bg)' },
  FORMULA: { label: 'Formula Forgot', color: '#7C3AED', bg: 'var(--hue-violet-bg)' },
  TIME: { label: 'Time Pressure', color: '#0284C7', bg: 'var(--hue-blue-bg)' },
};

export const MistakeLogView: React.FC = () => {
  const { snapshot, toast } = useApp();
  const entries: MistakeLog[] = snapshot.mistakeLogs;
  const [subject, setSubject] = useState<FormulaSubject>('PHYSICS');
  const [errorType, setErrorType] = useState<MistakeType>('CONCEPT');
  const [topic, setTopic] = useState('');
  const [whatWentWrong, setWhatWentWrong] = useState('');
  const [fixNote, setFixNote] = useState('');

  const [filterSub, setFilterSub] = useState<'ALL' | FormulaSubject>('ALL');
  const [filterErr, setFilterErr] = useState<'ALL' | MistakeType>('ALL');
  const [filterState, setFilterState] = useState<'ALL' | 'OPEN' | 'FIXED'>('ALL');
  const [search, setSearch] = useState('');
  const [aiMistake, setAiMistake] = useState<MistakeLog | null>(null);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() || !whatWentWrong.trim()) {
      toast('Enter topic and what went wrong.', 'error');
      return;
    }
    await addMistakeLog({
      date: getTodayStr(),
      subject,
      errorType,
      topic: topic.trim(),
      whatWentWrong: whatWentWrong.trim(),
      fixNote: fixNote.trim(),
    });
    setTopic('');
    setWhatWentWrong('');
    setFixNote('');
    toast('Mistake saved to your account!', 'success');
  };

  const toggleResolved = async (entry: MistakeLog) => {
    const becameFixed = !entry.resolved;
    await updateMistakeLog({ ...entry, resolved: becameFixed });
    if (becameFixed) {
      try {
        void confetti({
          particleCount: 45,
          spread: 60,
          origin: { y: 0.7 },
          colors: ['#059669', '#0D9488', '#F59E0B', '#2563EB'],
        });
      } catch {
        // ignore
      }
      toast('Mistake fixed! Never repeat it in exam.', 'success');
    }
  };

  const removeEntry = async (id: string) => {
    await deleteMistakeLog(id);
    toast('Entry removed.', 'info');
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((m) => {
      if (filterSub !== 'ALL' && m.subject !== filterSub) return false;
      if (filterErr !== 'ALL' && m.errorType !== filterErr) return false;
      if (filterState === 'OPEN' && m.resolved) return false;
      if (filterState === 'FIXED' && !m.resolved) return false;
      if (q && !`${m.topic} ${m.whatWentWrong} ${m.fixNote}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [entries, filterSub, filterErr, filterState, search]);

  const openCount = entries.filter((m) => !m.resolved).length;
  const fixedCount = entries.filter((m) => m.resolved).length;

  return (
    <div className="space-y-4">
      <PageBanner
        tone="rose"
        icon={AlertCircle}
        title="Mistake Log"
        subtitle="Track every DPP & test error by type so you never lose the same marks twice."
        statValue={String(openCount)}
        statLabel="Open"
        secondaryStatValue={String(fixedCount)}
        secondaryStatLabel="Fixed"
      />

      {/* Quick Add Mistake Form */}
      <form onSubmit={handleAdd} className="ss-card p-3.5 sm:p-4 space-y-2.5">
        <div className="font-display text-[14px] font-bold">Log a New Mistake</div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 w-full">
          <ProSelect
            value={subject}
            onChange={(v) => setSubject(v as FormulaSubject)}
            ariaLabel="Subject"
            options={[
              { value: 'PHYSICS', label: 'Physics', color: '#2563EB' },
              { value: 'CHEMISTRY', label: 'Chemistry', color: '#0D9488' },
              { value: 'MATHS', label: 'Maths', color: '#7C3AED' },
            ]}
          />
          <ProSelect
            value={errorType}
            onChange={(v) => setErrorType(v as MistakeType)}
            ariaLabel="Error type"
            options={[
              { value: 'SILLY', label: 'Silly Error', color: '#D97706' },
              { value: 'CONCEPT', label: 'Concept Gap', color: '#E11D48' },
              { value: 'FORMULA', label: 'Formula Forgot', color: '#7C3AED' },
              { value: 'TIME', label: 'Time Pressure', color: '#0284C7' },
            ]}
          />
          <input
            type="text"
            placeholder="Chapter / Topic..."
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="ss-input px-3 h-9 text-[12px] col-span-2 w-full"
          />
        </div>
        <input
          type="text"
          placeholder="What went wrong? (e.g. Missed negative sign in mirror formula)"
          value={whatWentWrong}
          onChange={(e) => setWhatWentWrong(e.target.value)}
          className="ss-input px-3 h-9 text-[12px] w-full"
        />
        <div className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Correct rule / shortcut to remember..."
            value={fixNote}
            onChange={(e) => setFixNote(e.target.value)}
            className="ss-input px-3 h-9 text-[12px] flex-1 min-w-0"
          />
          <button
            type="submit"
            className="ss-btn-primary h-9 px-3.5 text-[12px] inline-flex items-center gap-1 shrink-0"
          >
            <Plus size={14} /> Log
          </button>
        </div>
      </form>

      {/* Filters */}
      <div className="ss-card p-3 space-y-2">
        <div className="relative w-full">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search logged mistakes..."
            className="ss-input pl-9 pr-3.5 h-9 text-[12.5px] w-full"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 w-full">
          <ProSelect
            value={filterSub}
            onChange={(v) => setFilterSub(v as 'ALL' | FormulaSubject)}
            ariaLabel="Filter subject"
            size="sm"
            options={[
              { value: 'ALL', label: 'All Subjects' },
              { value: 'PHYSICS', label: 'Physics', color: '#2563EB' },
              { value: 'CHEMISTRY', label: 'Chemistry', color: '#0D9488' },
              { value: 'MATHS', label: 'Maths', color: '#7C3AED' },
            ]}
          />
          <ProSelect
            value={filterErr}
            onChange={(v) => setFilterErr(v as 'ALL' | MistakeType)}
            ariaLabel="Filter error type"
            size="sm"
            options={[
              { value: 'ALL', label: 'All Types' },
              { value: 'SILLY', label: 'Silly Error', color: '#D97706' },
              { value: 'CONCEPT', label: 'Concept Gap', color: '#E11D48' },
              { value: 'FORMULA', label: 'Formula Forgot', color: '#7C3AED' },
              { value: 'TIME', label: 'Time Pressure', color: '#0284C7' },
            ]}
          />
          <ProSelect
            value={filterState}
            onChange={(v) => setFilterState(v as 'ALL' | 'OPEN' | 'FIXED')}
            ariaLabel="Filter status"
            size="sm"
            options={[
              { value: 'ALL', label: 'All Status' },
              { value: 'OPEN', label: 'Open', color: '#E11D48' },
              { value: 'FIXED', label: 'Fixed', color: '#059669' },
            ]}
          />
        </div>
      </div>

      {/* Mistake List */}
      {filtered.length === 0 ? (
        <div className="ss-card p-10 text-center space-y-2">
          <svg viewBox="0 0 120 74" className="w-24 h-16 mx-auto opacity-90" aria-hidden="true">
            <ellipse cx="60" cy="39" rx="44" ry="26" fill="rgba(225,29,72,0.12)" />
            <circle cx="60" cy="39" r="20" fill="none" stroke="#E11D48" strokeWidth="2.2" strokeDasharray="4 4" />
            <path d="M51 39l6 6 12-13" fill="none" stroke="#059669" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M92 18l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#F59E0B" />
          </svg>
          <p className="font-display text-sm font-semibold">No mistakes logged here</p>
          <p className="text-xs text-[var(--text-muted)]">
            Record silly errors, forgotten formulas, or concept gaps after every DPP or test.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((m) => {
            const sub = FORMULA_SUBJECT_META[m.subject];
            const err = ERROR_META[m.errorType];
            return (
              <div
                key={m.id}
                className={`ss-card p-3.5 space-y-2 transition-all ${m.resolved ? 'opacity-75 ring-1 ring-emerald-500/35' : ''}`}
                style={{
                  background: `linear-gradient(150deg, color-mix(in srgb, ${err.color} 7%, var(--surface-card)) 0%, var(--surface-card) 75%)`,
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap text-[9.5px] font-bold uppercase tracking-wider">
                      <span style={{ color: sub.color }}>{sub.short}</span>
                      <span className="text-[var(--text-muted)]">·</span>
                      <span style={{ color: err.color }}>{err.label}</span>
                      <span className="text-[var(--text-muted)]">·</span>
                      <span className="text-[var(--text-muted)] font-math">{m.date}</span>
                    </div>
                    <h4 className={`font-display text-[14px] font-bold ${m.resolved ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'}`}>
                      {m.topic}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => void removeEntry(m.id)}
                    className="ss-icon-btn w-7 h-7 flex items-center justify-center hover:text-[var(--tone-danger)] shrink-0"
                    aria-label="Delete mistake"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
                <p className="text-[12px] text-[var(--text-secondary)] leading-relaxed">
                  {m.whatWentWrong}
                </p>
                {m.fixNote && (
                  <div className="rounded-xl px-2.5 py-1.5 bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
                    Fix: {m.fixNote}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAiMistake(m)}
                    className="h-8 rounded-xl text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 bg-violet-500/10 hover:bg-violet-500/18 text-violet-700 dark:text-violet-300 transition-all active:scale-[0.99]"
                  >
                    <Sparkles size={12.5} /> Explain with AI
                  </button>
                  <button
                    type="button"
                    onClick={() => void toggleResolved(m)}
                    className={`h-8 rounded-xl text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 transition-all active:scale-[0.99] ${
                      m.resolved
                        ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-[var(--surface-subtle)] hover:bg-emerald-500/15 text-[var(--text-primary)] hover:text-emerald-700 dark:hover:text-emerald-300'
                    }`}
                  >
                    <CheckCircle2 size={13} />
                    {m.resolved ? 'Fixed' : 'Mark Fixed'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {aiMistake && (
        <AiStudyHelperModal
          title={aiMistake.topic}
          request={{
            mode: 'mistake',
            subject: FORMULA_SUBJECT_META[aiMistake.subject].label,
            topic: aiMistake.topic,
            errorType: ERROR_META[aiMistake.errorType].label,
            content: aiMistake.whatWentWrong,
            correctAnswer: aiMistake.fixNote || undefined,
          }}
          saveButtonLabel="Apply as Fix Note"
          onSaveFixNote={async (text) => {
            await updateMistakeLog({ ...aiMistake, fixNote: text });
            toast('AI takeaway saved as fix note!', 'success');
          }}
          onClose={() => setAiMistake(null)}
        />
      )}
    </div>
  );
};
