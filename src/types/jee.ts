export type PrepMode = 'BACKLOG' | 'NORMAL';

export type NavSection =
  | 'dashboard'
  | 'ai_tutor'
  | 'schedule'
  | 'lectures'
  | 'practice'
  | 'pdfs'
  | 'foundation'
  | 'formulas'
  | 'reference'
  | 'weightage'
  | 'syllabus'
  | 'mistakes'
  | 'notes'
  | 'bookmarks'
  | 'revision'
  | 'analytics'
  | 'settings';

export type LectureStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
export type PracticeStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
export type ChapterStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED';

export type PdfCategory =
  | 'PHYSICS_MODULES'
  | 'CHEMISTRY_MODULES'
  | 'MATHS_MODULES'
  | 'DPP'
  | 'NOTES'
  | 'PYQ'
  | 'MOCK_TESTS'
  | 'OTHER';

export const VISIBLE_PDF_CATEGORIES: PdfCategory[] = ['DPP', 'NOTES', 'PYQ', 'OTHER'];

export const PDF_CATEGORY_LABELS: Record<PdfCategory, string> = {
  PHYSICS_MODULES: 'Physics Modules',
  CHEMISTRY_MODULES: 'Chemistry Modules',
  MATHS_MODULES: 'Maths Modules',
  DPP: 'DPP',
  NOTES: 'Notes',
  PYQ: 'PYQ',
  MOCK_TESTS: 'Mock Tests',
  OTHER: 'Other Documents',
};

export type JeeNoteType = 'NORMAL' | 'IMPORTANT' | 'FORMULA' | 'MISTAKE' | 'REVISION';
export type PriorityLevel = 'HIGH' | 'MEDIUM' | 'LOW';
export type StudySessionType = 'LECTURE' | 'PRACTICE' | 'REVISION' | 'MOCK_TEST' | 'SELF_STUDY';
export type ScheduleEventType =
  | 'MANUAL_RESCHEDULE'
  | 'SUNDAY_SHIFT'
  | 'BACKLOG_QUEUE_APPEND'
  | 'LIVE_PRIORITY_SET'
  | 'BACKLOG_ZERO_ACHIEVED'
  | 'MODE_SWITCH';

export interface BaseEntity {
  id: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}

export interface JeeUser extends BaseEntity {
  uid: string;
  displayName: string;
  email?: string;
  photoURL?: string;
  targetExamYear: number;
  examName?: string;
}

export interface Subject extends BaseEntity {
  name: string;
  shortName: string;
  color: string;
  order: number;
  courseName?: string;
}

export interface Chapter extends BaseEntity {
  subjectId: string;
  title: string;
  order: number;
  status: ChapterStatus;
}

export interface Lecture extends BaseEntity {
  subjectId: string;
  chapterId: string;
  lectureNumber: number;
  title: string;
  youtubeUrl: string;
  scheduledDate: string; // YYYY-MM-DD
  originalScheduledDate: string; // Immutable original date
  actualStudyDate?: string; // YYYY-MM-DD when completed/studied
  durationMinutes: number;
  status: LectureStatus;
  lastWatchedSeconds: number;
  playbackSpeed: number;
  queueOrder: number;
  isLivePriority: boolean;
  practiceSetId?: string;
  sundayReleaseId?: string;
  notes?: string;
  videoSourceType?: 'YOUTUBE' | 'DIRECT_URL' | 'LOCAL_VIDEO';
  videoFileName?: string;
  videoSizeBytes?: number;
}

export interface PracticeSet extends BaseEntity {
  subjectId: string;
  chapterId: string;
  lectureId?: string;
  title: string;
  pdfId?: string;
  pdfUrl?: string;
  totalQuestions: number;
  completedQuestions: number;
  lastOpenedPage: number;
  status: PracticeStatus;
  dueDate?: string;
  completedAt?: string;
}

export interface PdfDocument extends BaseEntity {
  title: string;
  category: PdfCategory;
  subjectId?: string;
  chapterId?: string;
  lectureId?: string;
  sourceType: 'URL' | 'STORAGE' | 'LOCAL_IDB';
  url?: string;
  storagePath?: string;
  fileName?: string;
  fileSizeBytes?: number;
  lastReadPage: number;
  totalPages: number;
  isBookmarked: boolean;
  lastOpenedAt?: string;
}

export interface Bookmark extends BaseEntity {
  targetType: 'LECTURE' | 'PDF';
  targetId: string;
  subjectId?: string;
  title: string;
  notes?: string;
  timestampSeconds?: number;
  pageNumber?: number;
}

export interface JeeNote extends BaseEntity {
  title: string;
  subjectId: string;
  chapterId?: string;
  lectureId?: string;
  noteType: JeeNoteType;
  content: string;
  isPinned: boolean;
  markedForRevision: boolean;
}

export interface DailyTask extends BaseEntity {
  date: string; // YYYY-MM-DD
  title: string;
  subjectId?: string;
  linkedType: 'LECTURE' | 'PRACTICE' | 'REVISION' | 'CUSTOM';
  linkedId?: string;
  targetMinutes: number;
  completed: boolean;
}

export interface StudySession extends BaseEntity {
  date: string; // YYYY-MM-DD
  subjectId?: string;
  chapterId?: string;
  lectureId?: string;
  durationMinutes: number;
  sessionType: StudySessionType;
  startedAt?: string; // ISO timestamp or HH:mm local start time
  startHour?: number; // 0-23 local start hour for peak productivity windows
  notes?: string;
}

export interface DailyProgressRecord extends BaseEntity {
  date: string; // YYYY-MM-DD (also doc id)
  totalMinutes: number;
  targetMinutes: number;
  completedSessions: number;
  tasksCompleted: number;
  tasksTotal: number;
  lecturesCompleted: number;
  practiceSetsCompleted: number;
  focusConsistencyScore: number; // 0-100
  targetMet: boolean;
  subjectMinutes?: Record<string, number>;
}

export interface RevisionTask extends BaseEntity {
  subjectId: string;
  chapterId?: string;
  noteId?: string;
  title: string;
  dueDate: string; // YYYY-MM-DD
  priority: PriorityLevel;
  cycleCount: number;
  completed: boolean;
  completedAt?: string;
}

export interface SundayRelease extends BaseEntity {
  releaseDate: string; // YYYY-MM-DD
  title: string;
  lectureIds: string[];
  practiceSetIds: string[];
  notes?: string;
}

export interface ScheduleHistory extends BaseEntity {
  eventType: ScheduleEventType;
  subjectId?: string;
  lectureId?: string;
  previousDate?: string;
  newDate?: string;
  summary: string;
}

export interface BacklogZeroRecord {
  achievedAt: string;
  modeTransition: string;
}

export type ChapterHeatStatus = 'NOT_STARTED' | 'WEAK' | 'REVISING' | 'STRONG';
export type SyllabusChapterStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'REVISED';
export type MistakeEntryType = 'SILLY' | 'CONCEPT' | 'FORMULA' | 'TIME';

export interface MistakeLog extends BaseEntity {
  date: string; // YYYY-MM-DD
  subject: 'PHYSICS' | 'CHEMISTRY' | 'MATHS';
  errorType: MistakeEntryType;
  topic: string;
  whatWentWrong: string;
  fixNote?: string;
  resolved: boolean;
}

export interface PdfReaderPreferences {
  mode: 'scroll' | 'single';
  theme: 'normal' | 'sepia' | 'night';
  fitMode: 'width' | 'page';
}

export interface UserSettings extends BaseEntity {
  targetExamYear: number;
  dailyStudyTargetHours: number;
  initialBacklogLectures: number;
  initialBacklogPracticeSets: number;
  defaultPlaybackSpeed: number;
  theme: 'dark' | 'light';
  notificationsEnabled: boolean;
  sundayReminderEnabled: boolean;
  lastMode: PrepMode;
  backlogZeroHistory: BacklogZeroRecord[];
  // Account-synced study tools & progress
  savedFormulaIds?: string[];
  revisedFormulaIds?: string[];
  foundationMasteredIds?: string[];
  chapterHeatMap?: Record<string, ChapterHeatStatus>;
  syllabusStatusMap?: Record<string, SyllabusChapterStatus>;
  streakCheckins?: string[];
  celebratedMilestones?: number[];
  streakStartDate?: string; // YYYY-MM-DD floor for fresh streak reset
  dailyHabitsMap?: Record<string, Record<string, boolean>>;
  pdfPrefs?: PdfReaderPreferences;
}

export type CollectionName =
  | 'subjects'
  | 'chapters'
  | 'lectures'
  | 'practiceSets'
  | 'pdfs'
  | 'bookmarks'
  | 'notes'
  | 'dailyTasks'
  | 'dailyProgress'
  | 'studySessions'
  | 'revisionTasks'
  | 'sundayReleases'
  | 'scheduleHistory'
  | 'userSettings'
  | 'mistakeLogs';

export interface SyncQueueItem {
  key: string; // `${collection}::${docId}`
  collection: CollectionName | 'users';
  docId: string;
  op: 'set' | 'delete';
  data?: Record<string, unknown>;
  updatedAt: string;
  attempts: number;
}

export interface SyncState {
  status: 'synced' | 'syncing' | 'offline' | 'pending' | 'local-only' | 'error';
  pendingCount: number;
  lastSyncedAt: string | null;
  errorMessage: string | null;
}

export type SharedItemType = 'LECTURE' | 'NOTE' | 'PRACTICE' | 'PDF';

export interface SharedLibraryItem extends BaseEntity {
  authorName: string;
  itemType: SharedItemType;
  subjectId: string;
  chapterTitle?: string;
  title: string;
  content?: string;
  url?: string;
  videoSourceType?: 'YOUTUBE' | 'DIRECT_URL';
  noteType?: JeeNoteType;
  pdfCategory?: PdfCategory;
  durationMinutes?: number;
  totalQuestions?: number;
  isPublic: true;
}

export interface WorkspaceSnapshot {
  subjects: Subject[];
  chapters: Chapter[];
  lectures: Lecture[];
  practiceSets: PracticeSet[];
  pdfs: PdfDocument[];
  bookmarks: Bookmark[];
  notes: JeeNote[];
  dailyTasks: DailyTask[];
  dailyProgress: DailyProgressRecord[];
  studySessions: StudySession[];
  revisionTasks: RevisionTask[];
  sundayReleases: SundayRelease[];
  scheduleHistory: ScheduleHistory[];
  userSettings: UserSettings | null;
  mistakeLogs: MistakeLog[];
}
