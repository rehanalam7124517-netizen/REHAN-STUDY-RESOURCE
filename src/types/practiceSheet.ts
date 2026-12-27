export type PracticeSheetSubject =
  | 'MATHEMATICS'
  | 'PHYSICS'
  | 'PHYSICAL_CHEMISTRY'
  | 'INORGANIC_CHEMISTRY'
  | 'ORGANIC_CHEMISTRY';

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

export type SheetFigureVariant =
  | 'NUMBER_LINE_Q72'
  | 'PARABOLA_P'
  | 'PARABOLA_Q'
  | 'PARABOLA_R'
  | 'PARABOLA_S'
  | 'ABS_V_SHIFT_UP'
  | 'ABS_V_ORIGIN'
  | 'ABS_V_SHIFT_DOWN'
  | 'ABS_V_SHIFT_LEFT'
  | 'PARAB_Y_UP1'
  | 'PARAB_Y_ORIGIN'
  | 'PARAB_Y_RIGHT1'
  | 'PARAB_Y_LEFT1'
  | 'VEC_ANGLE_60_AB'
  | 'VEC_PENTAGON_5F'
  | 'VEC_ANGLE_60_10_6'
  | 'VEC_ANGLE_60_EQ'
  | 'VEC_TRIANGLE_ABC'
  | 'VEC_COMP_THETA'
  | 'VEC_MIRROR_REFLECT'
  | 'VEC_TORQUE_OP'
  | 'GRAPH_FLAT'
  | 'GRAPH_DECAY_CURVE'
  | 'GRAPH_INCREASE_LINE'
  | 'GRAPH_DECREASE_LINE'
  | 'CHEM_ANTIVIRAL_P'
  // Chemical Bonding diagrams
  | 'CB_ZERO_OVERLAP_A'
  | 'CB_ZERO_OVERLAP_B'
  | 'CB_ZERO_OVERLAP_C'
  | 'CB_LEWIS_CO2_A'
  | 'CB_LEWIS_CO2_B'
  | 'CB_LEWIS_CO2_C'
  | 'CB_OVERLAP_SIGMA_PI'
  // IUPAC skeletal diagrams
  | 'IUPAC_MORPHOLINE_Q2'
  | 'IUPAC_PYRENE_Q6'
  | 'IUPAC_OXADIAZINE_Q9'
  | 'IUPAC_CYCLOHEXANEDIONE_Q22'
  | 'IUPAC_BENZYL_ESTER_Q24'
  // Work Power & Energy diagrams
  | 'WPE_SPRING_HANG'
  | 'WPE_BLOCK_WEDGE'
  | 'WPE_VERT_CIRCLE_PROJ'
  | 'WPE_CHAIN_TABLE'
  | 'WPE_SPRING_PEDESTAL'
  | 'WPE_TWO_DISCS_SPRING'
  | 'WPE_PULL_THETA'
  | 'WPE_INCLINE_SPRING_PULLEY'
  | 'WPE_PENDULUM_THETA'
  | 'WPE_MAN_INCLINE'
  | 'WPE_UX_GRAPH'
  | 'WPE_FX_A'
  | 'WPE_FX_B'
  | 'WPE_FX_C'
  | 'WPE_FX_D'
  | 'WPE_WV_A'
  | 'WPE_WV_B'
  | 'WPE_WV_C'
  | 'WPE_WV_D'
  | 'WPE_VERT_TUBE'
  | 'WPE_INCLINE_PULL_P'
  | 'WPE_HEMISPHERE'
  | 'WPE_TWO_STRING_PEND'
  | 'WPE_PULLEY_2_1'
  | 'WPE_PIPE_CIRCLE'
  | 'WPE_ROD_CASES'
  | 'WPE_SWING_4M'
  | 'WPE_CART_SPRING'
  | 'WPE_LOOP_TRACK'
  | 'WPE_ACC_WEDGE'
  | 'WPE_AX_UX_GRAPHS'
  | 'WPE_INCLINE_PEND'
  | 'WPE_TWO_HORIZ_SPRINGS'
  | 'WPE_VERT_PEND_SLACK'
  | 'WPE_CURVED_ROAD'
  | 'WPE_POWER_X_GRAPH';

export interface PracticeSheetTable {
  headers: [string, string] | [string, string, string];
  rows: { left: string; right: string; third?: string; rightFigure?: SheetFigureVariant }[];
}

export interface PracticeSheetOption {
  id: 'a' | 'b' | 'c' | 'd';
  text: string;
  diagram?: VennVariant;
  figure?: SheetFigureVariant;
}

export interface PracticeQuestion {
  num: number;
  /** Optional compact badge label (e.g. "28i") when a sheet has numbered sub-questions */
  displayNum?: string;
  section: string;
  kind: 'MCQ' | 'MULTI' | 'NUMERICAL' | 'SUBJECTIVE';
  stem: string;
  passage?: string;
  diagram?: VennVariant;
  figure?: SheetFigureVariant;
  table?: PracticeSheetTable;
  options?: PracticeSheetOption[];
  /** Single correct option ('a'..'d'), comma-separated multi ('a,b,c,d'), numeric string, or 'PROVED' / 'See sub-parts' */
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
