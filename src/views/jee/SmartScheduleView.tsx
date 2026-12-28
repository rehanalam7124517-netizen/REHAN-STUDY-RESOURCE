import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  CalendarPlus,
  History,
  Play,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AiDailyPlanCard } from '../../components/jee/AiDailyPlanCard';
import { PageBanner } from '../../components/jee/PageBanner';
import { ProSelect } from '../../components/jee/ProSelect';
import { formatShortDate, getTodayStr, isSunday } from '../../data/jeeDefaults';
import {
  addSundayRecoveryBatch,
  applySundayShiftForSubject,
  createChapter,
  rescheduleLectureDate,
  type SundayBatchItem,
} from '../../services/jeeStore';
import { sortLectureQueue } from '../../services/backlogEngine';

export const SmartScheduleView: React.FC = () => {
  const { snapshot, subjectMetrics, openLecturePlayer, toast } = useApp();
  const [selectedSubject, setSelectedSubject] = useState<string>(snapshot.subjects[0]?.id || 'sub_physics');
  const [tab, setTab] = useState<'queues' | 'aiplan' | 'sunday' | 'history'>('queues');

  const [releaseDate, setReleaseDate] = useState(() => {
    const d = new Date();
    const daysUntilSunday = (7 - d.getDay()) % 7;
    d.setDate(d.getDate() + daysUntilSunday);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  const [releaseTitle, setReleaseTitle] = useState('Sunday Lecture Release');
  const [draftItems, setDraftItems] = useState<
    (SundayBatchItem & { customChapter?: string })[]
  >([
    {
      subjectId: snapshot.subjects[0]?.id || 'sub_physics',
      chapterId: '',
      title: '',
      youtubeUrl: '',
      durationMinutes: 90,
      includePracticeSet: true,
      practicePdfUrl: '',
      totalQuestions: 25,
      customChapter: '',
    },
  ]);
  const [submitting, setSubmitting] = useState(false);

  const activeSubjectId = snapshot.subjects.some((s) => s.id === selectedSubject)
    ? selectedSubject
    : snapshot.subjects[0]?.id || 'sub_physics';

  const subjectLectures = useMemo(
    () => sortLectureQueue(snapshot.lectures.filter((l) => l.subjectId === activeSubjectId)),
    [snapshot.lectures, activeSubjectId]
  );

  const activeMetric = subjectMetrics.find((m) => m.subject.id === activeSubjectId);

  const handleReschedule = async (lectureId: string, newDate: string) => {
    if (!newDate) return;
    await rescheduleLectureDate(lectureId, newDate, 'Manual schedule adjustment');
    toast('Schedule updated without resetting progress.', 'success');
  };

  const handleShiftSubject = async () => {
    const count = await applySundayShiftForSubject(activeSubjectId, getTodayStr(), 1);
    if (count > 0) {
      toast(`Shifted ${count} pending lecture(s) in this subject by +1 day.`, 'success');
    } else {
      toast('No upcoming pending lectures to shift in this subject.', 'info');
    }
  };

  const handleAddDraftRow = () => {
    setDraftItems((prev) => [
      ...prev,
      {
        subjectId: snapshot.subjects[0]?.id || 'sub_physics',
        chapterId: '',
        title: '',
        youtubeUrl: '',
        durationMinutes: 90,
        includePracticeSet: true,
        practicePdfUrl: '',
        totalQuestions: 25,
        customChapter: '',
      },
    ]);
  };

  const handleSubmitSundayBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    const valid = draftItems.filter((i) => i.title.trim().length > 0);
    if (valid.length === 0) {
      toast('Add at least one lecture title.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const prepared: SundayBatchItem[] = [];
      for (const row of valid) {
        let chId = row.chapterId;
        if (!chId && row.customChapter?.trim()) {
          const ch = await createChapter(row.subjectId, row.customChapter.trim());
          chId = ch.id;
        }
        if (!chId) {
          const existing = snapshot.chapters.find((c) => c.subjectId === row.subjectId);
          if (existing) {
            chId = existing.id;
          } else {
            const ch = await createChapter(row.subjectId, 'General Chapter');
            chId = ch.id;
          }
        }
        prepared.push({
          subjectId: row.subjectId,
          chapterId: chId,
          title: row.title,
          youtubeUrl: row.youtubeUrl,
          durationMinutes: row.durationMinutes,
          includePracticeSet: row.includePracticeSet,
          practicePdfUrl: row.practicePdfUrl,
          totalQuestions: row.totalQuestions,
        });
      }

      const res = await addSundayRecoveryBatch(releaseDate, releaseTitle, prepared);
      if (res.skippedDuplicates.length > 0) {
        toast(
          `Added ${res.addedCount} lecture(s). Skipped ${res.skippedDuplicates.length} duplicate(s).`,
          'info'
        );
      } else {
        toast(`Added ${res.addedCount} lecture(s) via Smart Backlog Engine.`, 'success');
      }
      setDraftItems([
        {
          subjectId: snapshot.subjects[0]?.id || 'sub_physics',
          chapterId: '',
          title: '',
          youtubeUrl: '',
          durationMinutes: 90,
          includePracticeSet: true,
          practicePdfUrl: '',
          totalQuestions: 25,
          customChapter: '',
        },
      ]);
      setTab('queues');
    } finally {
      setSubmitting(false);
    }
  };

  const clearSubjects = subjectMetrics.filter((m) => m.isClear).length;
  const pendingTotal = subjectMetrics.reduce((s, m) => s + m.pendingLectures, 0);

  return (
    <div className="space-y-5">
      <PageBanner
        tone="teal"
        icon={CalendarClock}
        title="Smart Schedule"
        subtitle="Manage subject queues, shift pending classes cleanly, and log Sunday releases."
        statValue={`${clearSubjects}/${subjectMetrics.length}`}
        statLabel="Subjects clear"
        secondaryStatValue={String(pendingTotal)}
        secondaryStatLabel="Queued"
      />
      {/* Segmented Control (All 4 tabs in one clean single line) */}
      <div className="ss-segment grid grid-cols-4 gap-1 w-full">
        {[
          { id: 'queues', label: 'Queues', short: 'Queues', icon: CalendarClock },
          { id: 'aiplan', label: 'AI Plan', short: 'AI Plan', icon: Sparkles },
          { id: 'sunday', label: 'Sunday Batch', short: 'Sunday', icon: CalendarPlus },
          { id: 'history', label: 'History', short: 'History', icon: History },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`ss-segment-btn w-full h-9.5 sm:h-10 px-1 sm:px-2 text-[10.5px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1 sm:gap-1.5 whitespace-nowrap min-w-0 ${
                active ? 'ss-segment-btn-active' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon size={13} className="shrink-0" />
              <span className="sm:hidden truncate">{item.short}</span>
              <span className="hidden sm:inline truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {tab === 'aiplan' && <AiDailyPlanCard />}

      {tab === 'queues' && (
        <div className="space-y-4">
          {/* Subject selector */}
          <div className="w-full flex flex-wrap sm:flex-nowrap items-center gap-2">
            <ProSelect
              value={activeSubjectId}
              onChange={setSelectedSubject}
              ariaLabel="Select subject queue"
              size="md"
              className="w-full sm:w-72"
              options={subjectMetrics.map((m) => ({
                value: m.subject.id,
                label: m.subject.name,
                color: m.subject.color,
                badge: m.pendingLectures,
              }))}
            />
            <div className="hidden lg:flex items-center gap-1.5 flex-1 min-w-0 overflow-x-auto">
            {subjectMetrics.map((m) => {
              const active = activeSubjectId === m.subject.id;
              return (
                <button
                  key={m.subject.id}
                  type="button"
                  onClick={() => setSelectedSubject(m.subject.id)}
                  className={`w-full px-2.5 h-10 rounded-full text-xs sm:text-[13px] font-semibold border transition-all inline-flex items-center justify-center gap-1.5 whitespace-nowrap min-w-0 ${
                    active
                      ? 'text-white border-transparent shadow-md'
                      : 'bg-[var(--surface-card)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                  }`}
                  style={active ? { backgroundColor: m.subject.color } : undefined}
                >
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${active ? 'bg-white' : ''}`}
                    style={!active ? { backgroundColor: m.subject.color } : undefined}
                  />
                  <span className="truncate">{m.subject.name === 'Mathematics' ? 'Maths' : m.subject.name}</span>
                  <span className={`tabular-nums shrink-0 ${active ? 'text-white/90' : 'text-[var(--text-muted)]'}`}>
                    {m.pendingLectures}
                  </span>
                </button>
              );
            })}
            </div>
          </div>

          {activeMetric && (
            <div
              className="ss-card relative overflow-hidden p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4"
              style={{
                background: `linear-gradient(145deg, color-mix(in srgb, ${activeMetric.subject.color} 12%, var(--surface-card)) 0%, var(--surface-card) 75%)`,
                borderColor: `color-mix(in srgb, ${activeMetric.subject.color} 26%, transparent)`,
              }}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px]"
                style={{
                  background: `linear-gradient(90deg, ${activeMetric.subject.color}, color-mix(in srgb, ${activeMetric.subject.color} 40%, #0D9488), transparent)`,
                }}
              />
              <svg
                aria-hidden="true"
                viewBox="0 0 140 90"
                className="pointer-events-none select-none absolute right-2 top-0 h-full w-auto opacity-[0.18]"
              >
                <circle cx="102" cy="45" r="34" fill="none" stroke={activeMetric.subject.color} strokeWidth="1.4" strokeDasharray="4 4" className="ss-spin-slow" />
                <ellipse cx="102" cy="45" rx="46" ry="14" fill="none" stroke={activeMetric.subject.color} strokeWidth="1.2" transform="rotate(-18 102 45)" />
                <circle cx="132" cy="24" r="3" fill={activeMetric.subject.color} className="ss-twinkle" />
                <path d="M62 18l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z" fill={activeMetric.subject.color} className="ss-spark-drift" />
              </svg>
              <div className="relative z-10 space-y-1">
                <div className="flex items-center flex-wrap gap-2">
                  <h3 className="font-display text-base font-semibold">
                    {activeMetric.subject.name} Queue
                  </h3>
                  <span
                    className={`text-xs font-semibold ${
                      activeMetric.pendingLectures === 0
                        ? 'text-[var(--tone-success)]'
                        : 'text-[var(--tone-warning)]'
                    }`}
                  >
                    · {activeMetric.pendingLectures === 0
                      ? 'Live priority ready'
                      : `${activeMetric.pendingLectures} pending`}
                  </span>
                </div>
                <p className="text-[13px] text-[var(--text-muted)]">
                  {activeMetric.pendingLectures === 0
                    ? 'No pending lectures — the next lecture added is marked Live Priority.'
                    : 'New lectures strictly append to the end of this queue without interrupting older backlog.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleShiftSubject()}
                className="relative z-10 ss-btn-secondary w-full sm:w-auto px-4 h-10 sm:h-9 text-xs"
              >
                Shift Pending +1 Day
              </button>
            </div>
          )}

          <div className="ss-group relative">
            <div
              data-ss-ribbon="true"
              aria-hidden="true"
              className="pointer-events-none h-[2.5px] w-full bg-gradient-to-r from-[#0D9488] via-[#2563EB] to-[#7C3AED] opacity-75"
            />
            {subjectLectures.length === 0 ? (
              <div className="relative overflow-hidden p-10 text-center space-y-2.5">
                <svg viewBox="0 0 120 76" className="mx-auto w-26 h-16 opacity-90" aria-hidden="true">
                  <circle cx="60" cy="38" r="28" fill="var(--hue-teal-bg)" />
                  <ellipse cx="60" cy="38" rx="44" ry="14" fill="none" stroke="#0D9488" strokeWidth="1.2" strokeDasharray="4 4" transform="rotate(-12 60 38)" className="ss-spin-slow" />
                  <rect x="42" y="21" width="36" height="34" rx="7" fill="#0D9488" />
                  <rect x="42" y="21" width="36" height="10" rx="5" fill="#0F766E" />
                  <circle cx="51" cy="26" r="1.8" fill="white" />
                  <circle cx="69" cy="26" r="1.8" fill="white" />
                  <path d="M53 41l4.5 4.5 9.5-9.5" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  <path fill="#F59E0B" className="ss-twinkle" d="M98 14l2 4.5 4.5 2-4.5 2-2 4.5-2-4.5-4.5-2 4.5-2z" />
                  <circle cx="22" cy="52" r="2.8" fill="#2563EB" className="ss-spark-drift" />
                </svg>
                <p className="font-display text-[14.5px] font-bold text-[var(--text-primary)]">
                  Queue is crystal clear
                </p>
                <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
                  No lectures in this subject queue yet. Add lectures from Lectures or Sunday Batch.
                </p>
              </div>
            ) : (
              subjectLectures.map((lec) => {
                const ch = snapshot.chapters.find((c) => c.id === lec.chapterId);
                const moved = lec.scheduledDate !== lec.originalScheduledDate;
                return (
                  <div
                    key={lec.id}
                    className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[var(--surface-subtle)]/50 transition-colors"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="text-[14.5px] font-semibold truncate text-[var(--text-primary)]">
                        {lec.title}
                      </div>
                      <div className="flex items-center gap-2 flex-wrap text-xs text-[var(--text-muted)] tabular-nums">
                        <span>Queue #{lec.queueOrder}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            lec.status === 'COMPLETED'
                              ? 'text-[var(--tone-success)] font-medium'
                              : lec.status === 'IN_PROGRESS'
                                ? 'text-[var(--accent-text)] font-medium'
                                : ''
                          }
                        >
                          {lec.status.replace('_', ' ')}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{ch?.title || 'Chapter'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{lec.durationMinutes} min</span>
                        {lec.isLivePriority && lec.status !== 'COMPLETED' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[var(--tone-danger)]">Live priority</span>
                          </>
                        )}
                        {isSunday(lec.scheduledDate) && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[var(--accent-text)] font-medium">Sunday</span>
                          </>
                        )}
                        {moved && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[var(--tone-warning)]">
                              Orig {formatShortDate(lec.originalScheduledDate)}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
                      <input
                        type="date"
                        value={lec.scheduledDate}
                        onChange={(e) => void handleReschedule(lec.id, e.target.value)}
                        aria-label="Reschedule date"
                        className="ss-input px-3 h-10 sm:h-9 text-xs flex-1 sm:flex-none"
                      />
                      <button
                        type="button"
                        onClick={() => openLecturePlayer(lec.id)}
                        className="ss-btn-primary flex-1 sm:flex-none px-4 h-10 sm:h-9 text-xs inline-flex items-center justify-center gap-1.5"
                      >
                        <Play size={13} /> Watch
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {tab === 'sunday' && (
        <div className="space-y-5">
          <form onSubmit={(e) => void handleSubmitSundayBatch(e)} className="ss-card relative overflow-visible p-5 sm:p-6 space-y-5">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[3px] rounded-t-[inherit] bg-gradient-to-r from-[#0D9488] via-[#2563EB] to-[#7C3AED]"
            />
            <div className="space-y-1">
              <h3 className="font-display text-lg font-semibold">Smart Sunday Recovery</h3>
              <p className="text-[13px] text-[var(--text-muted)]">
                Batch-add newly released lectures and practice sets. Duplicate YouTube IDs or titles are skipped automatically.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Release Date
                </label>
                <input
                  type="date"
                  value={releaseDate}
                  onChange={(e) => setReleaseDate(e.target.value)}
                  className="ss-input px-3.5 h-10 text-sm w-full"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Release Title
                </label>
                <input
                  type="text"
                  value={releaseTitle}
                  onChange={(e) => setReleaseTitle(e.target.value)}
                  className="ss-input px-3.5 h-10 text-sm w-full"
                />
              </div>
            </div>

            <div className="divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-hairline)]">
              {draftItems.map((row, idx) => {
                const chapters = snapshot.chapters.filter((c) => c.subjectId === row.subjectId);
                return (
                  <div key={idx} className="py-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[var(--text-secondary)]">
                        Lecture {idx + 1}
                      </span>
                      {draftItems.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setDraftItems((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="ss-icon-btn w-7 h-7 flex items-center justify-center hover:text-[var(--tone-danger)]"
                          aria-label="Remove row"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <ProSelect
                        value={row.subjectId}
                        onChange={(val) =>
                          setDraftItems((prev) =>
                            prev.map((it, i) =>
                              i === idx ? { ...it, subjectId: val, chapterId: '' } : it
                            )
                          )
                        }
                        ariaLabel="Subject"
                        options={snapshot.subjects.map((s) => ({
                          value: s.id,
                          label: s.name,
                          color: s.color,
                        }))}
                      />

                      <ProSelect
                        value={row.chapterId}
                        onChange={(val) =>
                          setDraftItems((prev) =>
                            prev.map((it, i) =>
                              i === idx ? { ...it, chapterId: val } : it
                            )
                          )
                        }
                        ariaLabel="Chapter"
                        options={[
                          { value: '', label: 'New / Default Chapter' },
                          ...chapters.map((c) => ({
                            value: c.id,
                            label: c.title,
                          })),
                        ]}
                      />

                      <input
                        type="text"
                        placeholder="Or type new chapter"
                        value={row.customChapter || ''}
                        onChange={(e) =>
                          setDraftItems((prev) =>
                            prev.map((it, i) =>
                              i === idx ? { ...it, customChapter: e.target.value } : it
                            )
                          )
                        }
                        className="ss-input px-3 h-9 text-xs"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        placeholder="Lecture title *"
                        value={row.title}
                        onChange={(e) =>
                          setDraftItems((prev) =>
                            prev.map((it, i) => (i === idx ? { ...it, title: e.target.value } : it))
                          )
                        }
                        className="ss-input px-3 h-9 text-xs"
                      />
                      <input
                        type="url"
                        placeholder="YouTube URL (optional)"
                        value={row.youtubeUrl}
                        onChange={(e) =>
                          setDraftItems((prev) =>
                            prev.map((it, i) =>
                              i === idx ? { ...it, youtubeUrl: e.target.value } : it
                            )
                          )
                        }
                        className="ss-input px-3 h-9 text-xs"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs">
                      <label className="inline-flex items-center gap-2 text-[var(--text-secondary)]">
                        <input
                          type="checkbox"
                          checked={row.includePracticeSet}
                          onChange={(e) =>
                            setDraftItems((prev) =>
                              prev.map((it, i) =>
                                i === idx ? { ...it, includePracticeSet: e.target.checked } : it
                              )
                            )
                          }
                          className="accent-[var(--accent-primary)]"
                        />
                        Create linked Practice Set
                      </label>
                      <div className="inline-flex items-center gap-2">
                        <input
                          type="number"
                          min={15}
                          max={360}
                          value={row.durationMinutes}
                          onChange={(e) =>
                            setDraftItems((prev) =>
                              prev.map((it, i) =>
                                i === idx ? { ...it, durationMinutes: Number(e.target.value) } : it
                              )
                            )
                          }
                          className="ss-input px-2.5 h-8 text-xs w-20 tabular-nums"
                          aria-label="Duration minutes"
                        />
                        <span className="text-[var(--text-muted)]">min</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2 w-full">
              <button
                type="button"
                onClick={handleAddDraftRow}
                className="ss-btn-secondary w-full px-3 h-9 text-[12px] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Plus size={14} className="shrink-0" /> <span className="truncate">Add Row</span>
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="ss-btn-primary w-full px-3 h-9 text-[12px] inline-flex items-center justify-center whitespace-nowrap"
              >
                <span className="truncate">{submitting ? 'Adding...' : 'Submit Release'}</span>
              </button>
            </div>
          </form>

          {/* Release History */}
          <div className="ss-card p-5 space-y-3">
            <h3 className="font-display text-[15px] font-semibold">Release History</h3>
            {snapshot.sundayReleases.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-4">
                No Sunday releases logged yet.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border-hairline)]">
                {snapshot.sundayReleases.map((rel) => (
                  <div
                    key={rel.id}
                    className="py-3 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="text-[13px] font-semibold">{rel.title}</div>
                      <div className="text-xs text-[var(--text-muted)]">
                        {formatShortDate(rel.releaseDate)}
                      </div>
                    </div>
                    <div className="text-xs font-semibold tabular-nums text-[var(--accent-text)]">
                      +{rel.lectureIds.length} lec · +{rel.practiceSetIds.length} DPP
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'history' && (
        <div className="ss-card relative overflow-hidden p-5 space-y-4 w-full">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#4F46E5] via-[#0D9488] to-[#2563EB]"
          />
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-[15px] font-semibold">Schedule &amp; Mode History</h3>
            <span className="text-xs font-semibold tabular-nums text-[var(--text-muted)]">
              {snapshot.scheduleHistory.length} events
            </span>
          </div>
          {snapshot.scheduleHistory.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <svg viewBox="0 0 110 68" className="mx-auto w-24 h-14 opacity-85" aria-hidden="true">
                <circle cx="55" cy="34" r="24" fill="var(--hue-blue-bg)" />
                <circle cx="55" cy="34" r="16" fill="none" stroke="#4F46E5" strokeWidth="2" strokeDasharray="3 3" className="ss-spin-slow" />
                <path d="M55 25v10l6.5 4" fill="none" stroke="#2563EB" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                <path fill="#F59E0B" className="ss-twinkle" d="M90 14l1.8 4 4 1.8-4 1.8-1.8 4-1.8-4-4-1.8 4-1.8z" />
              </svg>
              <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
                Schedule adjustments, queue insertions, Sunday shifts, and Backlog Zero transitions appear here automatically.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-hairline)] w-full">
              {snapshot.scheduleHistory.map((h) => (
                <div
                  key={h.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 w-full"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold bg-[var(--accent-soft)] text-[var(--accent-text)]">
                      {h.eventType.replace(/_/g, ' ')}
                    </span>
                    <p className="text-[13px] text-[var(--text-primary)] leading-relaxed break-words">
                      {h.summary}
                    </p>
                  </div>
                  <span className="text-xs text-[var(--text-muted)] shrink-0 tabular-nums">
                    {new Date(h.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                    })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
