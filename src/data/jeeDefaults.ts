import type { Chapter, Lecture, PracticeSet, Subject, UserSettings } from '../types/jee';

export function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

export function getTodayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export function isSunday(dateStr: string): boolean {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).getDay() === 0;
}

export function formatShortDate(dateStr: string): string {
  if (!dateStr) return '—';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    weekday: 'short',
  }).format(new Date(y, m - 1, d));
}

export function formatSeconds(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds || 0));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function extractYouTubeVideoId(url: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/|youtube\.com\/live\/)([a-zA-Z0-9_-]{11})/,
    /^([a-zA-Z0-9_-]{11})$/,
  ];
  for (const p of patterns) {
    const match = trimmed.match(p);
    if (match && match[1]) return match[1];
  }
  return null;
}

export function buildDefaultSubjects(ownerId: string): Subject[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'sub_physics',
      ownerId,
      name: 'Physics',
      shortName: 'PHY',
      color: '#3B82F6',
      order: 1,
      courseName: 'JEE 2028 Core',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sub_physical_chem',
      ownerId,
      name: 'Physical Chemistry',
      shortName: 'PC',
      color: '#06B6D4',
      order: 2,
      courseName: 'JEE 2028 Core',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sub_organic_chem',
      ownerId,
      name: 'Organic Chemistry',
      shortName: 'OC',
      color: '#10B981',
      order: 3,
      courseName: 'JEE 2028 Core',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sub_inorganic_chem',
      ownerId,
      name: 'Inorganic Chemistry',
      shortName: 'IOC',
      color: '#F59E0B',
      order: 4,
      courseName: 'JEE 2028 Core',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sub_maths',
      ownerId,
      name: 'Mathematics',
      shortName: 'MATH',
      color: '#8B5CF6',
      order: 5,
      courseName: 'JEE 2028 Core',
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function buildDefaultSettings(ownerId: string, theme: 'dark' | 'light' = 'light'): UserSettings {
  const now = new Date().toISOString();
  return {
    id: 'default',
    ownerId,
    targetExamYear: 2028,
    dailyStudyTargetHours: 8,
    initialBacklogLectures: 24,
    initialBacklogPracticeSets: 24,
    defaultPlaybackSpeed: 1,
    theme,
    notificationsEnabled: false,
    sundayReminderEnabled: true,
    lastMode: 'NORMAL',
    backlogZeroHistory: [],
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Explicitly user-triggered initializer to create a configurable initial backlog queue
 * (default: 24 pending lectures + 24 linked practice sets across the 5 JEE subjects).
 * Never invoked automatically to avoid fake data.
 */
export function buildInitialBacklogBundle(
  ownerId: string,
  subjects: Subject[],
  lectureCount: number,
  practiceCount: number,
  startDate: string = getTodayStr()
): { chapters: Chapter[]; lectures: Lecture[]; practiceSets: PracticeSet[] } {
  const now = new Date().toISOString();
  const chapters: Chapter[] = [];
  const lectures: Lecture[] = [];
  const practiceSets: PracticeSet[] = [];

  const templateChapters: Record<string, string[]> = {
    sub_physics: ['Basic Maths & Vectors', 'Units & Dimensions', 'Kinematics'],
    sub_physical_chem: ['Mole Concept', 'Atomic Structure'],
    sub_organic_chem: ['IUPAC Nomenclature', 'General Organic Chemistry'],
    sub_inorganic_chem: ['Periodic Classification', 'Chemical Bonding'],
    sub_maths: ['Basic Mathematics', 'Sets & Relations', 'Quadratic Equations'],
  };

  const chapterMap: Record<string, Chapter[]> = {};
  for (const sub of subjects) {
    const names = templateChapters[sub.id] || [`${sub.name} Foundation`];
    chapterMap[sub.id] = names.map((title, idx) => {
      const ch: Chapter = {
        id: `ch_${sub.id}_${idx + 1}`,
        ownerId,
        subjectId: sub.id,
        title,
        order: idx + 1,
        status: 'NOT_STARTED',
        createdAt: now,
        updatedAt: now,
      };
      chapters.push(ch);
      return ch;
    });
  }

  const perSubCount: Record<string, number> = {};
  const maxItems = Math.max(lectureCount, practiceCount);

  for (let i = 0; i < maxItems; i++) {
    const sub = subjects[i % subjects.length];
    const subChapters = chapterMap[sub.id];
    const idxInSub = (perSubCount[sub.id] || 0) + 1;
    perSubCount[sub.id] = idxInSub;
    const ch = subChapters[(idxInSub - 1) % subChapters.length];
    const schedDate = addDays(startDate, Math.floor(i / subjects.length));
    const lecId = i < lectureCount ? `lec_init_${sub.shortName.toLowerCase()}_${idxInSub}` : undefined;
    const psId = i < practiceCount ? `ps_init_${sub.shortName.toLowerCase()}_${idxInSub}` : undefined;

    if (lecId) {
      lectures.push({
        id: lecId,
        ownerId,
        subjectId: sub.id,
        chapterId: ch.id,
        lectureNumber: idxInSub,
        title: `${ch.title} — Lecture ${idxInSub}`,
        youtubeUrl: '',
        scheduledDate: schedDate,
        originalScheduledDate: schedDate,
        durationMinutes: 90,
        status: 'PENDING',
        lastWatchedSeconds: 0,
        playbackSpeed: 1,
        queueOrder: idxInSub,
        isLivePriority: false,
        practiceSetId: psId,
        notes: 'Add your YouTube lecture link to start watching and resuming.',
        createdAt: now,
        updatedAt: now,
      });
    }

    if (psId) {
      practiceSets.push({
        id: psId,
        ownerId,
        subjectId: sub.id,
        chapterId: ch.id,
        lectureId: lecId,
        title: `${ch.title} — Practice Set ${idxInSub}`,
        pdfUrl: '',
        totalQuestions: 25,
        completedQuestions: 0,
        lastOpenedPage: 1,
        status: 'PENDING',
        dueDate: schedDate,
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  return { chapters, lectures, practiceSets };
}
