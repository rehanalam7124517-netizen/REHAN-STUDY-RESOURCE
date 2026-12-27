export type PracticeSheetSubject = 'MATHEMATICS' | 'PHYSICS' | 'CHEMISTRY';

export type VennVariant =
  | 'A_MINUS_B'
  | 'B_MINUS_A'
  | 'A_SYM_DIFF_B'
  | 'A_INTER_B'
  | 'A_FULL'
  | 'B_FULL'
  | 'COMP_INTER_2'
  | 'COMP_B_MINUS_A'
  | 'INTER_PLUS_OUTSIDE'
  | 'A_INTER_B_UNION_C';

export interface PracticeSheetOption {
  id: 'a' | 'b' | 'c' | 'd';
  text: string;
  diagram?: VennVariant;
}

export interface PracticeQuestion {
  num: number;
  section: string;
  kind: 'MCQ' | 'MULTI' | 'NUMERICAL' | 'SUBJECTIVE';
  stem: string;
  passage?: string;
  diagram?: VennVariant;
  options?: PracticeSheetOption[];
  /** Single correct option ('a'..'d'), comma-separated multi ('a,b,c,d'), or numeric string ('7', '170', '55') */
  answer: string;
  answerLabel: string;
  solution: string;
  subAnswers?: { label: string; value: string }[];
}

export interface BuiltinPracticeSheet {
  id: string;
  subject: PracticeSheetSubject;
  subjectLabel: string;
  subjectColor: string;
  chapter: string;
  title: string;
  subtitle: string;
  questions: PracticeQuestion[];
}
