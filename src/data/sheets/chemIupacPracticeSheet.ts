import type { BuiltinPracticeSheet } from '../../types/practiceSheet';
import { CHEM_IUPAC_SHEET } from './chemIupacSheet';

/**
 * Second IUPAC Nomenclature sheet (8-page self-practice worksheet with figures,
 * matching the unsolved IUPAC PDF uploaded alongside the solved answer-key version).
 */
export const CHEM_IUPAC_WORKSHEET: BuiltinPracticeSheet = {
  id: 'chem_iupac_sheet_2',
  subject: 'ORGANIC_CHEMISTRY',
  subjectLabel: 'Organic Chemistry',
  subjectColor: '#DB2777',
  chapter: 'IUPAC (Worksheet)',
  title: 'IUPAC Nomenclature — Practice Worksheet',
  subtitle: '32 unsolved practice questions with skeletal diagrams for pure self-testing before checking the key sheet',
  questions: CHEM_IUPAC_SHEET.questions.map((q) => {
    const figure =
      q.num === 2
        ? 'IUPAC_MORPHOLINE_Q2'
        : q.num === 6
          ? 'IUPAC_PYRENE_Q6'
          : q.num === 9
            ? 'IUPAC_OXADIAZINE_Q9'
            : q.num === 22
              ? 'IUPAC_CYCLOHEXANEDIONE_Q22'
              : q.num === 24
                ? 'IUPAC_BENZYL_ESTER_Q24'
                : q.figure;
    return {
      ...q,
      figure,
      solution: 'Worksheet version — solve independently, then cross-check your answers in the IUPAC (With Answer Key) sheet.',
    };
  }),
};
