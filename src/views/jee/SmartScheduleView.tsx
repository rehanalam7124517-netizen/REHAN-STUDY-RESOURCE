import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  CalendarPlus,
  History,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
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
  const [tab, setTab] = useState<'queues' | 'sunday' | 'history'>('queues');

  // Sunday Recovery state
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

  const subjectLectures = useMemo(
    () => sortLectureQueue(snapshot.lectures.filter((l) => l.subjectId === selectedSubject)),
    [snapshot.lectures, selectedSubject]
  );

  const activeMetric = subjectMetrics.find((m) => m.subject.id === selectedSubject);

  const handleReschedule = async (lectureId: string, newDate: string) => {
    if (!newDate) return;
    await rescheduleLectureDate(lectureId, newDate, 'Manual schedule adjustment');
    toast('Schedule updated without resetting progress.', 'success');
  };

  const handleShiftSubject = async () => {
    const count = await applySundayShiftForSubject(selectedSubject, getTodayStr(), 1);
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

  return (
    <div className="space-y-5">
      {/* Section Tabs (Slim Circular-Pill Segmented Control) */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)]">
        {[
          { id: 'queues', label: 'Queues', icon: CalendarClock },
          { id: 'sunday', label: 'Sunday', icon: CalendarPlus },
          { id: 'history', label: 'History', icon: History },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`w-full h-8 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition ${
                active
                  ? 'bg-[var(--surface-card)] text-[#0071E3] dark:text-[#0A84FF] shadow-sm'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              <Icon size={13} /> <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {tab === 'queues' && (
        <div className="space-y-4">
          {/* Subject selector */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {subjectMetrics.map((m) => (
              <button
                key={m.subject.id}
                type="button"
                onClick={() => setSelectedSubject(m.subject.id)}
                className={`px-3.5 h-8 rounded-full text-xs font-semibold border transition inline-flex items-center gap-1.5 shrink-0 ${
                  selectedSubject === m.subject.id
                    ? 'bg-[var(--surface-card)] border-[#0071E3] text-[#0071E3] dark:text-[#0A84FF] shadow-sm'
                    : 'bg-[var(--surface-subtle)] border-[var(--border-hairline)] text-[var(--text-secondary)]'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: m.subject.color }}
                />
                {m.subject.name}
                <span className="tabular-nums opacity-75">({m.pendingLectures})</span>
              </button>
            ))}
          </div>

          {activeMetric && (
            <div className="ss-card p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-bold flex items-center gap-2">
                  <span>{activeMetric.subject.name} Queue</span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                      activeMetric.pendingLectures === 0
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : 'bg-amber-500/15 text-amber-500'
                    }`}
                  >
                    {activeMetric.pendingLectures === 0
                      ? 'LIVE-PRIORITY READY'
                      : `${activeMetric.pendingLectures} PENDING IN BACKLOG`}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  {activeMetric.pendingLectures === 0
                    ? 'No pending lectures — next added lecture is marked Live Priority. Sunday shifts this subject only.'
                    : 'New lectures strictly append to the end of this queue without interrupting older backlog.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleShiftSubject()}
                className="ss-btn-secondary px-3.5 h-9 text-xs"
              >
                Shift Pending +1 Day
              </button>
            </div>
          )}

          <div className="space-y-2.5">
            {subjectLectures.length === 0 ? (
              <div className="ss-card p-10 text-center text-sm text-[var(--text-muted)]">
                No lectures in this subject queue yet. Add lectures from Lectures or Smart Sunday Recovery.
              </div>
            ) : (
              subjectLectures.map((lec) => {
                const ch = snapshot.chapters.find((c) => c.id === lec.chapterId);
                const moved = lec.scheduledDate !== lec.originalScheduledDate;
                return (
                  <div
                    key={lec.id}
                    className="ss-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-bold tabular-nums text-[var(--text-muted)]">
                          Q#{lec.queueOrder}
                        </span>
                        {lec.isLivePriority && lec.status !== 'COMPLETED' && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-500">
                            LIVE PRIORITY
                          </span>
                        )}
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            lec.status === 'COMPLETED'
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : lec.status === 'IN_PROGRESS'
                                ? 'bg-blue-500/15 text-blue-500'
                                : 'bg-[var(--surface-subtle)] text-[var(--text-muted)]'
                          }`}
                        >
                          {lec.status}
                        </span>
                        {isSunday(lec.scheduledDate) && (
                          <span className="text-[10px] font-semibold text-indigo-400">Sunday</span>
                        )}
                        {moved && (
                          <span className="text-[10px] text-amber-500">
                            Orig: {formatShortDate(lec.originalScheduledDate)}
                          </span>
                        )}
                      </div>
                      <div className="text-sm font-semibold truncate">{lec.title}</div>
                      <div className="text-xs text-[var(--text-muted)]">
                        {ch?.title || 'Chapter'} · {lec.durationMinutes} min
                        {lec.actualStudyDate ? ` · Studied: ${formatShortDate(lec.actualStudyDate)}` : ''}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <input
                        type="date"
                        value={lec.scheduledDate}
                        onChange={(e) => void handleReschedule(lec.id, e.target.value)}
                        aria-label="Reschedule date"
                        className="ss-input px-2.5 h-9 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => openLecturePlayer(lec.id)}
                        className="ss-btn-primary px-3 h-9 text-xs inline-flex items-center gap-1"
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
          <form onSubmit={(e) => void handleSubmitSundayBatch(e)} className="ss-card p-5 space-y-4">
            <div>
              <h3 className="text-base font-bold">Smart Sunday Recovery</h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Batch-add newly released lectures & practice sets. Duplicate YouTube IDs or titles are automatically skipped, and each subject inserts into its own backlog or live-priority queue independently.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-[var(--text-muted)] mb-1">
                  Release Date
                </label>
                <input
                  type="date"
                  value={releaseDate}
                  onChange={(e) => setReleaseDate(e.target.value)}
                  className="ss-input px-3 h-10 text-sm w-full"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[var(--text-muted)] mb-1">
                  Release Title
                </label>
                <input
                  type="text"
                  value={releaseTitle}
                  onChange={(e) => setReleaseTitle(e.target.value)}
                  className="ss-input px-3 h-10 text-sm w-full"
                />
              </div>
            </div>

            <div className="space-y-3">
              {draftItems.map((row, idx) => {
                const chapters = snapshot.chapters.filter((c) => c.subjectId === row.subjectId);
                return (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[var(--text-muted)]">
                        Lecture #{idx + 1}
                      </span>
                      {draftItems.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setDraftItems((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-red-500 p-1 hover:bg-red-500/10 rounded-lg"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <select
                        value={row.subjectId}
                        onChange={(e) =>
                          setDraftItems((prev) =>
                            prev.map((it, i) =>
                              i === idx ? { ...it, subjectId: e.target.value, chapterId: '' } : it
                            )
                          )
                        }
                        className="ss-input px-3 h-9 text-xs"
                      >
                        {snapshot.subjects.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>

                      <select
                        value={row.chapterId}
                        onChange={(e) =>
                          setDraftItems((prev) =>
                            prev.map((it, i) =>
                              i === idx ? { ...it, chapterId: e.target.value } : it
                            )
                          )
                        }
                        className="ss-input px-3 h-9 text-xs"
                      >
                        <option value="">New / Default Chapter</option>
                        {chapters.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.title}
                          </option>
                        ))}
                      </select>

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

                    <div className="flex flex-wrap items-center gap-3 text-xs">
                      <label className="inline-flex items-center gap-1.5">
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
                        />
                        Create linked Practice Set
                      </label>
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
                        className="ss-input px-2.5 h-8 text-xs w-24 tabular-nums"
                        aria-label="Duration minutes"
                      />
                      <span className="text-[var(--text-muted)]">min</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2 w-full">
              <button
                type="button"
                onClick={handleAddDraftRow}
                className="ss-btn-secondary w-full px-4 h-9 text-xs inline-flex items-center justify-center gap-1.5"
              >
                <Plus size={14} /> Add Lecture
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="ss-btn-primary w-full px-4 h-9 text-xs inline-flex items-center justify-center"
              >
                {submitting ? 'Adding...' : 'Submit Release'}
              </button>
            </div>
          </form>

          {/* Release History */}
          <div className="ss-card p-5 space-y-3">
            <h3 className="text-sm font-bold">Sunday Release History</h3>
            {snapshot.sundayReleases.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-4">
                No Sunday releases logged yet.
              </p>
            ) : (
              <div className="space-y-2">
                {snapshot.sundayReleases.map((rel) => (
                  <div
                    key={rel.id}
                    className="p-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="text-xs font-bold">{rel.title}</div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        {formatShortDate(rel.releaseDate)}
                      </div>
                    </div>
                    <div className="text-xs font-semibold tabular-nums text-blue-500">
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
        <div className="ss-card p-5 space-y-3">
          <h3 className="text-sm font-bold">Schedule &amp; Mode History</h3>
          {snapshot.scheduleHistory.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-8 text-center">
              Schedule adjustments, queue insertions, Sunday shifts, and Backlog Zero transitions appear here automatically.
            </p>
          ) : (
            <div className="space-y-2 max-h-[540px] overflow-y-auto">
              {snapshot.scheduleHistory.map((h) => (
                <div
                  key={h.id}
                  className="p-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                >
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-500/12 text-blue-500 mr-2">
                      {h.eventType.replace(/_/g, ' ')}
                    </span>
                    <span className="text-xs text-[var(--text-primary)]">{h.summary}</span>
                  </div>
                  <span className="text-[11px] text-[var(--text-muted)] shrink-0 tabular-nums">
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
