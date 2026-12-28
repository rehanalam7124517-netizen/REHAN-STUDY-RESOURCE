import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Clock,
  Lightbulb,
  Loader2,
  Plus,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getTodayStr } from '../../data/jeeDefaults';
import { SYLLABUS_CHAPTERS } from '../../data/syllabusData';
import { addDailyTask } from '../../services/jeeStore';
import {
  requestAiDailyPlan,
  type AiDailyPlanResponse,
  type AiPlanBlock,
} from '../../services/aiStudyService';

const TYPE_STYLE: Record<AiPlanBlock['type'], { label: string; color: string; bg: string }> = {
  LECTURE: { label: 'Lecture', color: '#4F46E5', bg: 'var(--hue-violet-bg)' },
  PRACTICE: { label: 'Practice', color: '#7C3AED', bg: 'var(--hue-violet-bg)' },
  REVISION: { label: 'Revision', color: '#0D9488', bg: 'var(--hue-teal-bg)' },
  MISTAKE_FIX: { label: 'Mistake Fix', color: '#E11D48', bg: 'var(--hue-rose-bg)' },
  MOCK: { label: 'Mock Test', color: '#D97706', bg: 'var(--hue-amber-bg)' },
};

const PLAN_STORAGE_KEY = 'studysync_ai_daily_plan_v1';

interface CachedPlan {
  date: string;
  plan: AiDailyPlanResponse;
}

function loadCachedPlan(today: string): AiDailyPlanResponse | null {
  try {
    const raw = localStorage.getItem(PLAN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedPlan;
    if (parsed.date === today && parsed.plan?.blocks?.length) {
      return parsed.plan;
    }
    return null;
  } catch {
    return null;
  }
}

export const AiDailyPlanCard: React.FC = () => {
  const { snapshot, toast } = useApp();
  const today = getTodayStr();

  const [targetHours, setTargetHours] = useState<number>(
    snapshot.userSettings?.dailyStudyTargetHours || 6
  );
  const [focusMood, setFocusMood] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<AiDailyPlanResponse | null>(() => loadCachedPlan(today));
  const [addedKeys, setAddedKeys] = useState<Record<number, boolean>>({});

  const contextStats = useMemo(() => {
    const pendingLectures = snapshot.lectures
      .filter((l) => l.status !== 'COMPLETED')
      .slice(0, 8)
      .map((l) => `${l.title} (${l.durationMinutes || 60} min exact full length)`);

    const dueRevisions = snapshot.revisionTasks
      .filter((r) => !r.completed && r.dueDate <= today)
      .slice(0, 8)
      .map((r) => r.title);

    const openMistakes = snapshot.mistakeLogs
      .filter((m) => !m.resolved)
      .slice(0, 6)
      .map((m) => `${m.subject}: ${m.topic}`);

    const statusMap = snapshot.userSettings?.syllabusStatusMap || {};
    const syllabusInProgress = SYLLABUS_CHAPTERS.filter(
      (ch) => statusMap[ch.id] === 'IN_PROGRESS'
    )
      .slice(0, 8)
      .map((ch) => `${ch.subject}: ${ch.title}`);

    // Compute peak hour bucket from real study sessions if available
    let peakWindow = '';
    const withHour = snapshot.studySessions.filter((s) => typeof s.startHour === 'number');
    if (withHour.length >= 3) {
      const buckets: Record<string, number> = {
        'Early Morning (5–9 AM)': 0,
        'Morning (9 AM–12 PM)': 0,
        'Afternoon (12–5 PM)': 0,
        'Evening (5–9 PM)': 0,
        'Night (9 PM–12 AM)': 0,
      };
      for (const s of withHour) {
        const h = s.startHour as number;
        if (h >= 5 && h < 9) buckets['Early Morning (5–9 AM)'] += s.durationMinutes;
        else if (h >= 9 && h < 12) buckets['Morning (9 AM–12 PM)'] += s.durationMinutes;
        else if (h >= 12 && h < 17) buckets['Afternoon (12–5 PM)'] += s.durationMinutes;
        else if (h >= 17 && h < 21) buckets['Evening (5–9 PM)'] += s.durationMinutes;
        else buckets['Night (9 PM–12 AM)'] += s.durationMinutes;
      }
      const best = Object.entries(buckets).sort((a, b) => b[1] - a[1])[0];
      if (best && best[1] > 0) peakWindow = best[0];
    }

    return {
      pendingLectures,
      dueRevisions,
      openMistakes,
      syllabusInProgress,
      peakWindow,
    };
  }, [snapshot, today]);

  const mapSubjectId = (label: string): string => {
    const low = label.toLowerCase();
    const match = snapshot.subjects.find(
      (s) =>
        s.name.toLowerCase().includes(low) ||
        low.includes(s.shortName.toLowerCase()) ||
        (low.includes('math') && s.name.toLowerCase().includes('math')) ||
        (low.includes('phys') && s.name.toLowerCase().includes('phys')) ||
        (low.includes('chem') && s.name.toLowerCase().includes('chem'))
    );
    return match?.id || snapshot.subjects[0]?.id || 'sub_physics';
  };

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    setAddedKeys({});
    try {
      const next = await requestAiDailyPlan({
        date: today,
        targetHours,
        examYear: snapshot.userSettings?.targetExamYear || 2028,
        subjects: snapshot.subjects.map((s) => s.name),
        pendingLectures: contextStats.pendingLectures,
        dueRevisions: contextStats.dueRevisions,
        openMistakes: contextStats.openMistakes,
        syllabusInProgress: contextStats.syllabusInProgress,
        peakWindow: contextStats.peakWindow || undefined,
        focusMood: focusMood.trim() || undefined,
      });
      setPlan(next);
      try {
        localStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify({ date: today, plan: next }));
      } catch {
        // ignore storage errors
      }
      toast('Daily AI study plan ready!', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not generate daily plan.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddBlock = async (block: AiPlanBlock, idx: number) => {
    await addDailyTask({
      date: today,
      title: block.title,
      subjectId: mapSubjectId(block.subject),
      linkedType: block.type === 'LECTURE' ? 'LECTURE' : block.type === 'PRACTICE' ? 'PRACTICE' : block.type === 'REVISION' ? 'REVISION' : 'CUSTOM',
      targetMinutes: block.durationMinutes,
      completed: false,
    });
    setAddedKeys((prev) => ({ ...prev, [idx]: true }));
    toast(`Added "${block.title}" to today's tasks.`, 'success');
  };

  const handleAddAll = async () => {
    if (!plan) return;
    let added = 0;
    for (let i = 0; i < plan.blocks.length; i++) {
      if (addedKeys[i]) continue;
      const b = plan.blocks[i];
      await addDailyTask({
        date: today,
        title: b.title,
        subjectId: mapSubjectId(b.subject),
        linkedType: b.type === 'LECTURE' ? 'LECTURE' : b.type === 'PRACTICE' ? 'PRACTICE' : b.type === 'REVISION' ? 'REVISION' : 'CUSTOM',
        targetMinutes: b.durationMinutes,
        completed: false,
      });
      setAddedKeys((prev) => ({ ...prev, [i]: true }));
      added += 1;
    }
    if (added > 0) {
      toast(`Added ${added} block${added === 1 ? '' : 's'} to today's Dashboard tasks!`, 'success');
    }
  };

  const totalPlanMins = plan
    ? plan.blocks.reduce((sum, b) => sum + b.durationMinutes, 0)
    : 0;

  return (
    <div className="space-y-4">
      <div
        className="ss-card relative overflow-hidden p-4 sm:p-5 space-y-4"
        style={{
          background:
            'linear-gradient(135deg, color-mix(in srgb, #7C3AED 9%, var(--surface-card)) 0%, color-mix(in srgb, #0D9488 7%, var(--surface-card)) 100%)',
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#4F46E5] via-[#7C3AED] to-[#0D9488]"
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <h3 className="font-display text-base font-bold text-[var(--text-primary)] inline-flex items-center gap-2">
              <Sparkles size={16} className="text-violet-600 dark:text-violet-400" />
              AI Daily Study Planner
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Follows your exact cycle for every lecture: <strong className="text-[var(--text-secondary)]">Full Lecture → Practice Sheet → Revision</strong> (no 1.5 splits). Grounded in {contextStats.pendingLectures.length} lectures, {contextStats.dueRevisions.length} due revisions &amp; {contextStats.openMistakes.length} open mistakes.
            </p>
          </div>
          {contextStats.peakWindow && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-500/12 text-amber-700 dark:text-amber-300 shrink-0 self-start sm:self-center">
              <Clock size={12} /> Peak: {contextStats.peakWindow}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr_auto] gap-2.5 items-end">
          <label className="space-y-1 text-xs font-medium text-[var(--text-secondary)]">
            <span>Target hours</span>
            <input
              type="number"
              min={1}
              max={16}
              value={targetHours}
              onChange={(e) => setTargetHours(Math.max(1, Math.min(16, Number(e.target.value) || 6)))}
              className="ss-input w-full h-9.5 px-3 text-sm tabular-nums"
            />
          </label>
          <label className="space-y-1 text-xs font-medium text-[var(--text-secondary)]">
            <span>Priority focus today (optional)</span>
            <input
              type="text"
              placeholder="e.g. Finish Rotational Motion DPP & revise Organic reactions"
              value={focusMood}
              onChange={(e) => setFocusMood(e.target.value)}
              className="ss-input w-full h-9.5 px-3 text-xs"
            />
          </label>
          <button
            type="button"
            disabled={loading}
            onClick={() => void handleGenerate()}
            className="ss-btn-primary h-9.5 px-4 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-60"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
            <span>{loading ? 'Planning...' : plan ? 'Regenerate Plan' : 'Generate Plan'}</span>
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 flex items-start gap-2 text-xs text-rose-700 dark:text-rose-300">
            <AlertTriangle size={15} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {plan && (
        <div className="ss-card p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="font-display text-[15px] font-bold text-[var(--text-primary)]">
                  Today&apos;s Suggested Schedule
                </h4>
                <span className="text-xs font-semibold tabular-nums text-[var(--accent-text)]">
                  {Math.floor(totalPlanMins / 60)}h {totalPlanMins % 60}m
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {plan.focusSummary}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleAddAll()}
              className="ss-btn-secondary h-8.5 px-3 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
            >
              <Plus size={13.5} /> Add All to Today
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {plan.blocks.map((block, idx) => {
              const tMeta = TYPE_STYLE[block.type] || TYPE_STYLE.REVISION;
              const isAdded = Boolean(addedKeys[idx]);
              return (
                <div
                  key={`${idx}-${block.title}`}
                  className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3.5 flex flex-col justify-between gap-2.5"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[10.5px] font-bold">
                      <span
                        className="px-2 py-0.5 rounded-full inline-flex items-center gap-1.5"
                        style={{ backgroundColor: tMeta.bg, color: tMeta.color }}
                      >
                        <span className="w-4 h-4 rounded-full bg-white/80 dark:bg-black/25 text-[10px] font-extrabold inline-flex items-center justify-center tabular-nums">
                          {idx + 1}
                        </span>
                        {tMeta.label} · {block.subject}
                      </span>
                      <span className="text-[var(--text-muted)] tabular-nums shrink-0">
                        {block.durationMinutes} min
                      </span>
                    </div>
                    <div className="text-[11px] font-medium text-[var(--text-muted)]">
                      {block.timeLabel}
                    </div>
                    <div className="font-display text-[13.5px] font-bold text-[var(--text-primary)] leading-snug">
                      {block.title}
                    </div>
                    <p className="text-[11.5px] text-[var(--text-secondary)] leading-relaxed">
                      {block.reason}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={isAdded}
                    onClick={() => void handleAddBlock(block, idx)}
                    className={`w-full h-8 rounded-lg text-[11.5px] font-semibold inline-flex items-center justify-center gap-1 transition ${
                      isAdded
                        ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 cursor-default'
                        : 'bg-[var(--surface-subtle)] hover:bg-[var(--accent-soft)] text-[var(--text-primary)] hover:text-[var(--accent-text)]'
                    }`}
                  >
                    {isAdded ? <Check size={12.5} /> : <Plus size={12.5} />}
                    {isAdded ? 'Added to Today' : 'Add to Today'}
                  </button>
                </div>
              );
            })}
          </div>

          {plan.priorityTip && (
            <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 px-3.5 py-2.5 flex items-start gap-2 text-xs text-[var(--text-primary)]">
              <Lightbulb size={14} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <span>{plan.priorityTip}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
