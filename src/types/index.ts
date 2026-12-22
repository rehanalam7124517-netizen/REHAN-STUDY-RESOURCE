export type StudentId = 'rehan' | 'rabsana';

export interface StudentProfile {
  id: StudentId;
  name: string;
  exam: string;
  dailyTarget: number;
  subjects: string[];
  createdAt: string;
}

export interface TaskBlock {
  subject: string;
  chapter: string;
  hours: number;
  isCompleted: boolean;
  notes: string;
}

export interface DailyProgress {
  date: string; // YYYY-MM-DD
  totalHours: number;
  completed: boolean;
  blocks: {
    mainStudy: TaskBlock;
    revision: TaskBlock;
    questions: TaskBlock;
  };
  updatedAt: string;
}

export type PlanStatus = 'NOT STARTED' | 'IN PROGRESS' | 'COMPLETED';

export interface PlanDay {
  day: number; // 1 to 30
  subject: string;
  chapter: string;
  targetHours: number;
  revisionTarget: number;
  questionTarget: number;
  status: PlanStatus;
  completionPercent: number;
  hoursLogged: number;
  questionsSolved: number;
  notes?: string;
}

export type NoteType = 'NORMAL' | 'IMPORTANT' | 'FORMULA' | 'MISTAKE' | 'REVISION';

export interface NoteItem {
  id: string;
  title: string;
  subject: string;
  chapter: string;
  noteType: NoteType;
  content: string;
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export type BacklogPriority = 'HIGH' | 'MEDIUM' | 'LOW';

export interface BacklogItem {
  id: string;
  subject: string;
  chapter: string;
  totalLectureHours: number;
  completedHours: number;
  remainingHours: number;
  priority: BacklogPriority;
  isCompleted: boolean;
  createdAt: string;
}

export type TimerBlockType = 'MAIN STUDY' | 'REVISION' | 'QUESTIONS';

export interface StudySession {
  id: string;
  durationMinutes: number;
  subject: string;
  chapter: string;
  blockType: TimerBlockType;
  completedAt: string;
}

export interface QuestionLog {
  id: string;
  subject: string;
  chapter: string;
  attempted: number;
  correct: number;
  wrong: number;
  skipped: number;
  accuracy: number;
  date: string;
  createdAt: string;
}

export interface StudentStats {
  todayHours: number;
  weekHours: number;
  monthHours: number;
  totalHours: number;
  currentStreak: number;
  longestStreak: number;
  completedDays: number;
  missedDays: number;
  chaptersDone: number;
  questionsSolved: number;
}
