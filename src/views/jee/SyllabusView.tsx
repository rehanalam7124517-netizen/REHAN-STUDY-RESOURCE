import React, { useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Check,
  CheckCircle2,
  Circle,
  Clock,
  ListChecks,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageBanner } from '../../components/jee/PageBanner';
import { ProSelect } from '../../components/jee/ProSelect';
import {
  SYLLABUS_CHAPTERS,
  SYLLABUS_SUBJECT_META,
  type SyllabusPriority,
  type SyllabusSubject,
} from '../../data/syllabusData';
import { addDays, getTodayStr } from '../../data/jeeDefaults';
import { addRevisionTask, updateUserSettings } from '../../services/jeeStore';
import type { SyllabusChapterStatus } from '../../types/jee';

const STATUS_META: Record<
  SyllabusChapterStatus,
  { label: string; color: string; bg: string }
> = {
  NOT_STARTED: { label: 'Todo', color: '#64748B', bg: 'rgba(100,116,139,0.12)' },
  IN_PROGRESS: { label: 'Studying', color: '#D97706', bg: 'rgba(217,119,6,0.14)' },
  COMPLETED: { label: 'Done', color: '#2563EB', bg: 'rgba(37,99,235,0.14)' },
  REVISED: { label: 'Revised', color: '#059669', bg: 'rgba(5,150,105,0.15)' },
};

const PRIORITY_COLORS: Record<SyllabusPriority, string> = {
  HIGH: '#E11D48',
  MEDIUM: '#D97706',
  LOW: '#64748B',
};

const SUBJECT_ORDER: SyllabusSubject[] = ['PHYSICS', 'CHEMISTRY', 'MATHS', 'BIOLOGY'];

export const SyllabusView: React.FC = () => {
  const { snapshot, toast } = useApp();
  const statusMap = useMemo<Record<string, SyllabusChapterStatus>>(
    () => snapshot.userSettings?.syllabusStatusMap || {},
    [snapshot.userSettings?.syllabusStatusMap]
  );

  const [subjectTab, setSubjectTab] = useState<'ALL' | SyllabusSubject>('PHYSICS');
  const [branchFilter, setBranchFilter] = useState<string>('ALL');
  const [classFilter, setClassFilter] = useState<'ALL' | '11' | '12'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | SyllabusChapterStatus>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<'ALL' | SyllabusPriority>('ALL');
  const [search, setSearch] = useState('');

  const handleSubjectChange = (next: 'ALL' | SyllabusSubject) => {
    setSubjectTab(next);
    setBranchFilter('ALL');
  };

  const setChapterStatus = (chapterId: string, next: SyllabusChapterStatus, title: string, subject: SyllabusSubject) => {
    const prev = statusMap[chapterId] || 'NOT_STARTED';
    if (prev === next) return;

    const updated: Record<string, SyllabusChapterStatus> = { ...statusMap };
    if (next === 'NOT_STARTED') {
      delete updated[chapterId];
    } else {
      updated[chapterId] = next;
    }

    void updateUserSettings({ syllabusStatusMap: updated });

    if (next === 'COMPLETED' || next === 'REVISED') {
      const subChapters = SYLLABUS_CHAPTERS.filter((c) => c.subject === subject);
      const subDone = subChapters.filter((c) => {
        const s = updated[c.id] || 'NOT_STARTED';
        return s === 'COMPLETED' || s === 'REVISED';
      }).length;

      // Auto-schedule Day +1 spaced revision when first marked Done
      let scheduledRevision = false;
      if (next === 'COMPLETED' && prev !== 'COMPLETED' && prev !== 'REVISED') {
        const alreadyQueued = snapshot.revisionTasks.some(
          (r) => !r.completed && r.title.trim().toLowerCase() === title.trim().toLowerCase()
        );
        if (!alreadyQueued) {
          const subjectObj = snapshot.subjects.find((s) => {
            const name = s.name.toLowerCase();
            if (subject === 'PHYSICS') return name.includes('phys') && !name.includes('chem');
            if (subject === 'CHEMISTRY') return name.includes('chem');
            if (subject === 'MATHS') return name.includes('math');
            return name.includes('bio');
          });
          const chMeta = SYLLABUS_CHAPTERS.find((c) => c.id === chapterId);
          void addRevisionTask({
            subjectId: subjectObj?.id || snapshot.subjects[0]?.id || 'sub_physics',
            title,
            dueDate: addDays(getTodayStr(), 1),
            priority: chMeta?.priority === 'HIGH' ? 'HIGH' : chMeta?.priority === 'LOW' ? 'LOW' : 'MEDIUM',
          });
          scheduledRevision = true;
        }
      }

      if (subDone === subChapters.length) {
        try {
          void confetti({
            particleCount: 80,
            spread: 75,
            origin: { y: 0.65 },
            colors: ['#059669', '#0D9488', '#2563EB', '#7C3AED', '#F59E0B'],
          });
        } catch {
          // ignore
        }
        toast(`${SYLLABUS_SUBJECT_META[subject].label} syllabus 100% complete!`, 'success');
      } else if (next === 'REVISED') {
        try {
          void confetti({
            particleCount: 30,
            spread: 50,
            origin: { y: 0.72 },
            colors: ['#059669', '#0D9488', '#F59E0B'],
          });
        } catch {
          // ignore
        }
        toast(`${title} marked Revised.`, 'success');
      } else if (scheduledRevision) {
        toast(`${title} marked Done — revision auto-scheduled for tomorrow!`, 'success');
      }
    }
  };

  const subjectStats = useMemo(() => {
    return SUBJECT_ORDER.map((sub) => {
      const list = SYLLABUS_CHAPTERS.filter((c) => c.subject === sub);
      let completed = 0;
      let revised = 0;
      let inProgress = 0;
      let doneHours = 0;
      let totalHours = 0;
      for (const ch of list) {
        totalHours += ch.estimatedHours;
        const st = statusMap[ch.id] || 'NOT_STARTED';
        if (st === 'COMPLETED') {
          completed += 1;
          doneHours += ch.estimatedHours;
        } else if (st === 'REVISED') {
          revised += 1;
          doneHours += ch.estimatedHours;
        } else if (st === 'IN_PROGRESS') {
          inProgress += 1;
          doneHours += ch.estimatedHours * 0.4;
        }
      }
      const finished = completed + revised;
      const pct = list.length > 0 ? Math.round((finished / list.length) * 100) : 0;
      return {
        subject: sub,
        meta: SYLLABUS_SUBJECT_META[sub],
        total: list.length,
        finished,
        completed,
        revised,
        inProgress,
        pct,
        doneHours: Math.round(doneHours),
        totalHours,
      };
    });
  }, [statusMap]);

  const overall = useMemo(() => {
    const total = SYLLABUS_CHAPTERS.length;
    const finished = subjectStats.reduce((sum, s) => sum + s.finished, 0);
    const revised = subjectStats.reduce((sum, s) => sum + s.revised, 0);
    return {
      total,
      finished,
      revised,
      pct: total > 0 ? Math.round((finished / total) * 100) : 0,
    };
  }, [subjectStats]);

  const availableBranches = useMemo(() => {
    const pool =
      subjectTab === 'ALL'
        ? SYLLABUS_CHAPTERS
        : SYLLABUS_CHAPTERS.filter((c) => c.subject === subjectTab);
    return Array.from(new Set(pool.map((c) => c.branch)));
  }, [subjectTab]);

  const filteredChapters = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SYLLABUS_CHAPTERS.filter((ch) => {
      const st = statusMap[ch.id] || 'NOT_STARTED';
      if (subjectTab !== 'ALL' && ch.subject !== subjectTab) return false;
      if (branchFilter !== 'ALL' && ch.branch !== branchFilter) return false;
      if (classFilter !== 'ALL' && ch.classLevel !== classFilter) return false;
      if (statusFilter !== 'ALL' && st !== statusFilter) return false;
      if (priorityFilter !== 'ALL' && ch.priority !== priorityFilter) return false;
      if (q && !`${ch.title} ${ch.branch} ${ch.subject}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [statusMap, subjectTab, branchFilter, classFilter, statusFilter, priorityFilter, search]);

  // Group chapters by branch for clean scanning
  const grouped = useMemo(() => {
    const map = new Map<string, typeof filteredChapters>();
    for (const ch of filteredChapters) {
      const key = subjectTab === 'ALL' ? `${SYLLABUS_SUBJECT_META[ch.subject].label} · ${ch.branch}` : ch.branch;
      const list = map.get(key) || [];
      list.push(ch);
      map.set(key, list);
    }
    return Array.from(map.entries());
  }, [filteredChapters, subjectTab]);

  const hasActiveFilters =
    branchFilter !== 'ALL' ||
    classFilter !== 'ALL' ||
    statusFilter !== 'ALL' ||
    priorityFilter !== 'ALL' ||
    search.trim().length > 0;

  return (
    <div className="space-y-4">
      <PageBanner
        tone="teal"
        icon={ListChecks}
        title="Syllabus Progress Checklist"
        subtitle="Track chapter-wise completion across Physics, Chemistry, Mathematics, and Biology."
        statValue={`${overall.pct}%`}
        statLabel={`${overall.finished}/${overall.total} chapters`}
        secondaryStatValue={`${overall.revised}`}
        secondaryStatLabel="Revised"
      />

      {/* 4 Subject Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        {subjectStats.map((s) => {
          const active = subjectTab === s.subject;
          return (
            <button
              key={s.subject}
              type="button"
              onClick={() => handleSubjectChange(active ? 'ALL' : s.subject)}
              className={`ss-card ss-card-interactive p-3.5 text-left space-y-2.5 transition-all ${
                active ? 'ring-2' : ''
              }`}
              style={{
                background: `linear-gradient(150deg, ${s.meta.bg} 0%, var(--surface-card) 82%)`,
                borderColor: active
                  ? s.meta.color
                  : `color-mix(in srgb, ${s.meta.color} 22%, transparent)`,
                ['--tw-ring-color' as string]: s.meta.color,
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div
                    className="text-[10px] font-bold uppercase tracking-wider"
                    style={{ color: s.meta.color }}
                  >
                    {s.meta.short}
                  </div>
                  <div className="font-display text-[15px] font-bold text-[var(--text-primary)] truncate leading-tight">
                    {s.meta.label}
                  </div>
                </div>
                <span
                  className="font-display text-[17px] font-bold tabular-nums leading-none shrink-0"
                  style={{ color: s.meta.color }}
                >
                  {s.pct}%
                </span>
              </div>

              <div className="h-1.5 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${s.pct > 0 ? Math.max(4, s.pct) : 0}%`,
                    backgroundColor: s.meta.color,
                  }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] tabular-nums text-[var(--text-muted)]">
                <span>
                  {s.finished}/{s.total} done
                </span>
                <span>{s.revised} rev</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Filters Toolbar */}
      <div className="ss-card p-3 sm:p-4 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search chapter (e.g. Electrostatics, GOC, Genetics, Calculus)..."
              className="ss-input pl-9 pr-3 h-9 text-[12.5px] w-full"
            />
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setBranchFilter('ALL');
                setClassFilter('ALL');
                setStatusFilter('ALL');
                setPriorityFilter('ALL');
                setSearch('');
              }}
              className="ss-btn-secondary h-9 px-3 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <RotateCcw size={12.5} /> Clear
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <ProSelect
            value={branchFilter}
            onChange={setBranchFilter}
            ariaLabel="Filter branch"
            options={[
              { value: 'ALL', label: 'All Units' },
              ...availableBranches.map((b) => ({ value: b, label: b })),
            ]}
          />
          <ProSelect
            value={classFilter}
            onChange={(v) => setClassFilter(v as 'ALL' | '11' | '12')}
            ariaLabel="Filter class"
            options={[
              { value: 'ALL', label: 'All Classes' },
              { value: '11', label: 'Class 11th' },
              { value: '12', label: 'Class 12th' },
            ]}
          />
          <ProSelect
            value={statusFilter}
            onChange={(v) => setStatusFilter(v as 'ALL' | SyllabusChapterStatus)}
            ariaLabel="Filter completion status"
            options={[
              { value: 'ALL', label: 'All Status' },
              { value: 'NOT_STARTED', label: 'Todo', color: '#64748B' },
              { value: 'IN_PROGRESS', label: 'Studying', color: '#D97706' },
              { value: 'COMPLETED', label: 'Done', color: '#2563EB' },
              { value: 'REVISED', label: 'Revised', color: '#059669' },
            ]}
          />
          <ProSelect
            value={priorityFilter}
            onChange={(v) => setPriorityFilter(v as 'ALL' | SyllabusPriority)}
            ariaLabel="Filter priority"
            options={[
              { value: 'ALL', label: 'All Priority' },
              { value: 'HIGH', label: 'High Priority', color: '#E11D48' },
              { value: 'MEDIUM', label: 'Medium', color: '#D97706' },
              { value: 'LOW', label: 'Low', color: '#64748B' },
            ]}
          />
        </div>
      </div>

      {/* Grouped Chapter Checklist */}
      {grouped.length === 0 ? (
        <div className="ss-card p-10 text-center space-y-2">
          <Sparkles size={20} className="mx-auto text-[var(--text-muted)]" />
          <p className="text-sm font-semibold text-[var(--text-primary)]">No matching chapters</p>
          <p className="text-xs text-[var(--text-muted)]">
            Try clearing your filters or switching to another subject card above.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {grouped.map(([groupLabel, chapters]) => {
            const doneCount = chapters.filter((c) => {
              const s = statusMap[c.id] || 'NOT_STARTED';
              return s === 'COMPLETED' || s === 'REVISED';
            }).length;
            const groupPct = Math.round((doneCount / Math.max(1, chapters.length)) * 100);
            const subColor = SYLLABUS_SUBJECT_META[chapters[0].subject].color;

            return (
              <section key={groupLabel} className="ss-card overflow-hidden">
                <div className="px-4 py-3 bg-[var(--surface-subtle)]/70 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: subColor }}
                    />
                    <h3 className="font-display text-[14px] font-bold text-[var(--text-primary)] truncate">
                      {groupLabel}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2.5 text-[11px] tabular-nums shrink-0">
                    <span className="font-semibold text-[var(--text-secondary)]">
                      {doneCount}/{chapters.length} done
                    </span>
                    <div className="w-16 h-1.5 rounded-full bg-[var(--surface-card)] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${groupPct}%`, backgroundColor: subColor }}
                      />
                    </div>
                  </div>
                </div>

                <div className="divide-y divide-[var(--border-hairline)]">
                  {chapters.map((ch) => {
                    const st = statusMap[ch.id] || 'NOT_STARTED';
                    const isDone = st === 'COMPLETED' || st === 'REVISED';

                    return (
                      <div
                        key={ch.id}
                        className="px-3.5 sm:px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-[var(--surface-subtle)]/40 transition-colors"
                      >
                        <div className="flex items-start sm:items-center gap-3 min-w-0">
                          <button
                            type="button"
                            onClick={() =>
                              setChapterStatus(
                                ch.id,
                                isDone ? 'NOT_STARTED' : 'COMPLETED',
                                ch.title,
                                ch.subject
                              )
                            }
                            aria-label={`Toggle ${ch.title} completion`}
                            className={`mt-0.5 sm:mt-0 w-5.5 h-5.5 rounded-md border flex items-center justify-center shrink-0 transition active:scale-95 ${
                              st === 'REVISED'
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : st === 'COMPLETED'
                                  ? 'bg-blue-600 border-blue-600 text-white'
                                  : st === 'IN_PROGRESS'
                                    ? 'bg-amber-500/15 border-amber-500 text-amber-600'
                                    : 'border-[var(--border-hairline)] bg-[var(--surface-card)] text-transparent hover:border-[var(--accent-primary)]'
                            }`}
                          >
                            {isDone ? (
                              <Check size={13} strokeWidth={3} />
                            ) : st === 'IN_PROGRESS' ? (
                              <Circle size={8} fill="currentColor" />
                            ) : null}
                          </button>

                          <div className="min-w-0">
                            <div
                              className={`text-[13px] font-semibold leading-snug ${
                                isDone
                                  ? 'text-[var(--text-secondary)]'
                                  : 'text-[var(--text-primary)]'
                              }`}
                            >
                              {ch.title}
                            </div>
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[var(--text-muted)] mt-0.5 tabular-nums">
                              <span>Class {ch.classLevel}th</span>
                              <span aria-hidden="true">·</span>
                              <span
                                className="font-semibold"
                                style={{ color: PRIORITY_COLORS[ch.priority] }}
                              >
                                {ch.priority === 'HIGH'
                                  ? 'High Priority'
                                  : ch.priority === 'MEDIUM'
                                    ? 'Medium'
                                    : 'Low'}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1">
                                <Clock size={10.5} /> ~{ch.estimatedHours}h
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-4 gap-1 sm:w-[272px] shrink-0 pl-8 sm:pl-0">
                          {(['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'REVISED'] as SyllabusChapterStatus[]).map(
                            (opt) => {
                              const active = st === opt;
                              const oMeta = STATUS_META[opt];
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() => setChapterStatus(ch.id, opt, ch.title, ch.subject)}
                                  className={`h-7 px-1.5 rounded-lg text-[10.5px] font-semibold transition active:scale-95 whitespace-nowrap ${
                                    active
                                      ? 'text-white shadow-xs'
                                      : 'bg-[var(--surface-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                                  }`}
                                  style={active ? { backgroundColor: oMeta.color } : undefined}
                                >
                                  {oMeta.label}
                                </button>
                              );
                            }
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <div className="flex items-center justify-center gap-1.5 text-[11px] text-[var(--text-muted)] pt-1">
        <CheckCircle2 size={12} className="text-emerald-600 dark:text-emerald-400" />
        <span>Changes sync automatically to your account when signed in.</span>
      </div>
    </div>
  );
};
