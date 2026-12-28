export type SyllabusSubject = 'PHYSICS' | 'CHEMISTRY' | 'MATHS' | 'BIOLOGY';
export type SyllabusPriority = 'HIGH' | 'MEDIUM' | 'LOW';

export interface SyllabusChapter {
  id: string;
  subject: SyllabusSubject;
  branch: string;
  classLevel: '11' | '12';
  title: string;
  priority: SyllabusPriority;
  estimatedHours: number;
}

export const SYLLABUS_SUBJECT_META: Record<
  SyllabusSubject,
  { label: string; short: string; color: string; bg: string; subtitle: string }
> = {
  PHYSICS: {
    label: 'Physics',
    short: 'PHY',
    color: '#2563EB',
    bg: 'var(--hue-blue-bg)',
    subtitle: 'Mechanics, Thermo, Electrodynamics & Modern',
  },
  CHEMISTRY: {
    label: 'Chemistry',
    short: 'CHEM',
    color: '#0D9488',
    bg: 'var(--hue-teal-bg)',
    subtitle: 'Physical, Inorganic & Organic Chemistry',
  },
  MATHS: {
    label: 'Mathematics',
    short: 'MATH',
    color: '#7C3AED',
    bg: 'var(--hue-violet-bg)',
    subtitle: 'Algebra, Coordinate, Calculus & Vectors',
  },
  BIOLOGY: {
    label: 'Biology',
    short: 'BIO',
    color: '#059669',
    bg: 'rgba(5, 150, 105, 0.12)',
    subtitle: 'Botany & Zoology NCERT Core Chapters',
  },
};

export const SYLLABUS_CHAPTERS: SyllabusChapter[] = [
  // PHYSICS — Class 11
  { id: 'syl_p01', subject: 'PHYSICS', branch: 'Mechanics', classLevel: '11', title: 'Units, Dimensions & Errors', priority: 'MEDIUM', estimatedHours: 6 },
  { id: 'syl_p02', subject: 'PHYSICS', branch: 'Mechanics', classLevel: '11', title: 'Basic Math & Vectors', priority: 'HIGH', estimatedHours: 8 },
  { id: 'syl_p03', subject: 'PHYSICS', branch: 'Mechanics', classLevel: '11', title: 'Kinematics (1D & 2D Projectile)', priority: 'HIGH', estimatedHours: 14 },
  { id: 'syl_p04', subject: 'PHYSICS', branch: 'Mechanics', classLevel: '11', title: 'Laws of Motion & Friction', priority: 'HIGH', estimatedHours: 14 },
  { id: 'syl_p05', subject: 'PHYSICS', branch: 'Mechanics', classLevel: '11', title: 'Work, Energy & Power', priority: 'HIGH', estimatedHours: 10 },
  { id: 'syl_p06', subject: 'PHYSICS', branch: 'Mechanics', classLevel: '11', title: 'Centre of Mass & Collisions', priority: 'MEDIUM', estimatedHours: 10 },
  { id: 'syl_p07', subject: 'PHYSICS', branch: 'Mechanics', classLevel: '11', title: 'Rotational Motion', priority: 'HIGH', estimatedHours: 18 },
  { id: 'syl_p08', subject: 'PHYSICS', branch: 'Mechanics', classLevel: '11', title: 'Gravitation', priority: 'MEDIUM', estimatedHours: 8 },
  { id: 'syl_p09', subject: 'PHYSICS', branch: 'Properties', classLevel: '11', title: 'Mechanical Properties of Solids & Fluids', priority: 'MEDIUM', estimatedHours: 12 },
  { id: 'syl_p10', subject: 'PHYSICS', branch: 'Thermo', classLevel: '11', title: 'Thermal Properties & KTG', priority: 'HIGH', estimatedHours: 10 },
  { id: 'syl_p11', subject: 'PHYSICS', branch: 'Thermo', classLevel: '11', title: 'Thermodynamics', priority: 'HIGH', estimatedHours: 12 },
  { id: 'syl_p12', subject: 'PHYSICS', branch: 'Waves', classLevel: '11', title: 'Oscillations (SHM) & Mechanical Waves', priority: 'HIGH', estimatedHours: 14 },

  // PHYSICS — Class 12
  { id: 'syl_p13', subject: 'PHYSICS', branch: 'Electrodynamics', classLevel: '12', title: 'Electrostatics & Capacitance', priority: 'HIGH', estimatedHours: 18 },
  { id: 'syl_p14', subject: 'PHYSICS', branch: 'Electrodynamics', classLevel: '12', title: 'Current Electricity', priority: 'HIGH', estimatedHours: 14 },
  { id: 'syl_p15', subject: 'PHYSICS', branch: 'Electrodynamics', classLevel: '12', title: 'Moving Charges & Magnetism', priority: 'HIGH', estimatedHours: 14 },
  { id: 'syl_p16', subject: 'PHYSICS', branch: 'Electrodynamics', classLevel: '12', title: 'EMI & Alternating Current', priority: 'HIGH', estimatedHours: 14 },
  { id: 'syl_p17', subject: 'PHYSICS', branch: 'Optics', classLevel: '12', title: 'Ray Optics & Optical Instruments', priority: 'HIGH', estimatedHours: 14 },
  { id: 'syl_p18', subject: 'PHYSICS', branch: 'Optics', classLevel: '12', title: 'Wave Optics & EM Waves', priority: 'MEDIUM', estimatedHours: 10 },
  { id: 'syl_p19', subject: 'PHYSICS', branch: 'Modern', classLevel: '12', title: 'Dual Nature, Atoms & Nuclei', priority: 'HIGH', estimatedHours: 12 },
  { id: 'syl_p20', subject: 'PHYSICS', branch: 'Modern', classLevel: '12', title: 'Semiconductors & Logic Gates', priority: 'MEDIUM', estimatedHours: 8 },

  // CHEMISTRY — Physical
  { id: 'syl_c01', subject: 'CHEMISTRY', branch: 'Physical', classLevel: '11', title: 'Some Basic Concepts (Mole Concept)', priority: 'HIGH', estimatedHours: 12 },
  { id: 'syl_c02', subject: 'CHEMISTRY', branch: 'Physical', classLevel: '11', title: 'Atomic Structure', priority: 'HIGH', estimatedHours: 12 },
  { id: 'syl_c03', subject: 'CHEMISTRY', branch: 'Physical', classLevel: '11', title: 'Chemical Thermodynamics', priority: 'HIGH', estimatedHours: 14 },
  { id: 'syl_c04', subject: 'CHEMISTRY', branch: 'Physical', classLevel: '11', title: 'Chemical & Ionic Equilibrium', priority: 'HIGH', estimatedHours: 16 },
  { id: 'syl_c05', subject: 'CHEMISTRY', branch: 'Physical', classLevel: '11', title: 'Redox Reactions', priority: 'MEDIUM', estimatedHours: 6 },
  { id: 'syl_c06', subject: 'CHEMISTRY', branch: 'Physical', classLevel: '12', title: 'Solutions & Colligative Properties', priority: 'HIGH', estimatedHours: 10 },
  { id: 'syl_c07', subject: 'CHEMISTRY', branch: 'Physical', classLevel: '12', title: 'Electrochemistry', priority: 'HIGH', estimatedHours: 14 },
  { id: 'syl_c08', subject: 'CHEMISTRY', branch: 'Physical', classLevel: '12', title: 'Chemical Kinetics', priority: 'HIGH', estimatedHours: 10 },

  // CHEMISTRY — Inorganic
  { id: 'syl_c09', subject: 'CHEMISTRY', branch: 'Inorganic', classLevel: '11', title: 'Classification & Periodicity', priority: 'MEDIUM', estimatedHours: 8 },
  { id: 'syl_c10', subject: 'CHEMISTRY', branch: 'Inorganic', classLevel: '11', title: 'Chemical Bonding & MOT', priority: 'HIGH', estimatedHours: 16 },
  { id: 'syl_c11', subject: 'CHEMISTRY', branch: 'Inorganic', classLevel: '12', title: 'p-Block Elements (Trends & Properties)', priority: 'MEDIUM', estimatedHours: 12 },
  { id: 'syl_c12', subject: 'CHEMISTRY', branch: 'Inorganic', classLevel: '12', title: 'd & f-Block Elements', priority: 'HIGH', estimatedHours: 10 },
  { id: 'syl_c13', subject: 'CHEMISTRY', branch: 'Inorganic', classLevel: '12', title: 'Coordination Compounds', priority: 'HIGH', estimatedHours: 14 },

  // CHEMISTRY — Organic
  { id: 'syl_c14', subject: 'CHEMISTRY', branch: 'Organic', classLevel: '11', title: 'IUPAC Nomenclature', priority: 'HIGH', estimatedHours: 8 },
  { id: 'syl_c15', subject: 'CHEMISTRY', branch: 'Organic', classLevel: '11', title: 'Isomerism & Stereochemistry', priority: 'HIGH', estimatedHours: 14 },
  { id: 'syl_c16', subject: 'CHEMISTRY', branch: 'Organic', classLevel: '11', title: 'General Organic Chemistry (GOC)', priority: 'HIGH', estimatedHours: 16 },
  { id: 'syl_c17', subject: 'CHEMISTRY', branch: 'Organic', classLevel: '11', title: 'Hydrocarbons', priority: 'HIGH', estimatedHours: 12 },
  { id: 'syl_c18', subject: 'CHEMISTRY', branch: 'Organic', classLevel: '12', title: 'Haloalkanes & Haloarenes', priority: 'HIGH', estimatedHours: 10 },
  { id: 'syl_c19', subject: 'CHEMISTRY', branch: 'Organic', classLevel: '12', title: 'Alcohols, Phenols & Ethers', priority: 'HIGH', estimatedHours: 12 },
  { id: 'syl_c20', subject: 'CHEMISTRY', branch: 'Organic', classLevel: '12', title: 'Aldehydes, Ketones & Carboxylic Acids', priority: 'HIGH', estimatedHours: 16 },
  { id: 'syl_c21', subject: 'CHEMISTRY', branch: 'Organic', classLevel: '12', title: 'Amines & Diazonium Salts', priority: 'MEDIUM', estimatedHours: 8 },
  { id: 'syl_c22', subject: 'CHEMISTRY', branch: 'Organic', classLevel: '12', title: 'Biomolecules & Practical Organic', priority: 'MEDIUM', estimatedHours: 8 },

  // MATHEMATICS — Class 11
  { id: 'syl_m01', subject: 'MATHS', branch: 'Algebra', classLevel: '11', title: 'Sets, Relations & Functions', priority: 'HIGH', estimatedHours: 12 },
  { id: 'syl_m02', subject: 'MATHS', branch: 'Trigonometry', classLevel: '11', title: 'Trigonometric Ratios & Equations', priority: 'MEDIUM', estimatedHours: 10 },
  { id: 'syl_m03', subject: 'MATHS', branch: 'Algebra', classLevel: '11', title: 'Quadratic Equations', priority: 'HIGH', estimatedHours: 10 },
  { id: 'syl_m04', subject: 'MATHS', branch: 'Algebra', classLevel: '11', title: 'Complex Numbers', priority: 'HIGH', estimatedHours: 12 },
  { id: 'syl_m05', subject: 'MATHS', branch: 'Algebra', classLevel: '11', title: 'Permutations & Combinations', priority: 'HIGH', estimatedHours: 12 },
  { id: 'syl_m06', subject: 'MATHS', branch: 'Algebra', classLevel: '11', title: 'Binomial Theorem', priority: 'HIGH', estimatedHours: 10 },
  { id: 'syl_m07', subject: 'MATHS', branch: 'Algebra', classLevel: '11', title: 'Sequence & Series', priority: 'HIGH', estimatedHours: 10 },
  { id: 'syl_m08', subject: 'MATHS', branch: 'Coordinate', classLevel: '11', title: 'Straight Lines', priority: 'MEDIUM', estimatedHours: 10 },
  { id: 'syl_m09', subject: 'MATHS', branch: 'Coordinate', classLevel: '11', title: 'Circles & Conic Sections', priority: 'HIGH', estimatedHours: 18 },

  // MATHEMATICS — Class 12
  { id: 'syl_m10', subject: 'MATHS', branch: 'Algebra', classLevel: '12', title: 'Matrices & Determinants', priority: 'HIGH', estimatedHours: 12 },
  { id: 'syl_m11', subject: 'MATHS', branch: 'Trigonometry', classLevel: '12', title: 'Inverse Trigonometric Functions', priority: 'MEDIUM', estimatedHours: 8 },
  { id: 'syl_m12', subject: 'MATHS', branch: 'Calculus', classLevel: '12', title: 'Limits, Continuity & Differentiability', priority: 'HIGH', estimatedHours: 16 },
  { id: 'syl_m13', subject: 'MATHS', branch: 'Calculus', classLevel: '12', title: 'Application of Derivatives (AOD)', priority: 'HIGH', estimatedHours: 14 },
  { id: 'syl_m14', subject: 'MATHS', branch: 'Calculus', classLevel: '12', title: 'Indefinite Integration', priority: 'MEDIUM', estimatedHours: 12 },
  { id: 'syl_m15', subject: 'MATHS', branch: 'Calculus', classLevel: '12', title: 'Definite Integration & Area Under Curve', priority: 'HIGH', estimatedHours: 16 },
  { id: 'syl_m16', subject: 'MATHS', branch: 'Calculus', classLevel: '12', title: 'Differential Equations', priority: 'HIGH', estimatedHours: 10 },
  { id: 'syl_m17', subject: 'MATHS', branch: 'Vectors', classLevel: '12', title: 'Vectors & 3D Geometry', priority: 'HIGH', estimatedHours: 16 },
  { id: 'syl_m18', subject: 'MATHS', branch: 'Stats', classLevel: '12', title: 'Probability & Statistics', priority: 'HIGH', estimatedHours: 12 },

  // BIOLOGY — Botany (Class 11 & 12)
  { id: 'syl_b01', subject: 'BIOLOGY', branch: 'Botany', classLevel: '11', title: 'The Living World & Biological Classification', priority: 'HIGH', estimatedHours: 8 },
  { id: 'syl_b02', subject: 'BIOLOGY', branch: 'Botany', classLevel: '11', title: 'Plant Kingdom', priority: 'HIGH', estimatedHours: 8 },
  { id: 'syl_b03', subject: 'BIOLOGY', branch: 'Botany', classLevel: '11', title: 'Morphology & Anatomy of Flowering Plants', priority: 'HIGH', estimatedHours: 12 },
  { id: 'syl_b04', subject: 'BIOLOGY', branch: 'Botany', classLevel: '11', title: 'Cell: Unit of Life & Cell Cycle', priority: 'HIGH', estimatedHours: 10 },
  { id: 'syl_b05', subject: 'BIOLOGY', branch: 'Botany', classLevel: '11', title: 'Photosynthesis in Higher Plants', priority: 'HIGH', estimatedHours: 10 },
  { id: 'syl_b06', subject: 'BIOLOGY', branch: 'Botany', classLevel: '11', title: 'Respiration & Plant Growth Regulators', priority: 'MEDIUM', estimatedHours: 10 },
  { id: 'syl_b07', subject: 'BIOLOGY', branch: 'Botany', classLevel: '12', title: 'Sexual Reproduction in Flowering Plants', priority: 'HIGH', estimatedHours: 10 },
  { id: 'syl_b08', subject: 'BIOLOGY', branch: 'Botany', classLevel: '12', title: 'Principles of Inheritance & Variation', priority: 'HIGH', estimatedHours: 14 },
  { id: 'syl_b09', subject: 'BIOLOGY', branch: 'Botany', classLevel: '12', title: 'Molecular Basis of Inheritance', priority: 'HIGH', estimatedHours: 14 },
  { id: 'syl_b10', subject: 'BIOLOGY', branch: 'Botany', classLevel: '12', title: 'Microbes in Human Welfare', priority: 'LOW', estimatedHours: 5 },
  { id: 'syl_b11', subject: 'BIOLOGY', branch: 'Botany', classLevel: '12', title: 'Organisms, Ecosystem & Biodiversity', priority: 'HIGH', estimatedHours: 12 },

  // BIOLOGY — Zoology (Class 11 & 12)
  { id: 'syl_b12', subject: 'BIOLOGY', branch: 'Zoology', classLevel: '11', title: 'Animal Kingdom', priority: 'HIGH', estimatedHours: 10 },
  { id: 'syl_b13', subject: 'BIOLOGY', branch: 'Zoology', classLevel: '11', title: 'Structural Organisation in Animals', priority: 'MEDIUM', estimatedHours: 8 },
  { id: 'syl_b14', subject: 'BIOLOGY', branch: 'Zoology', classLevel: '11', title: 'Biomolecules', priority: 'HIGH', estimatedHours: 8 },
  { id: 'syl_b15', subject: 'BIOLOGY', branch: 'Zoology', classLevel: '11', title: 'Breathing & Body Fluids / Circulation', priority: 'HIGH', estimatedHours: 10 },
  { id: 'syl_b16', subject: 'BIOLOGY', branch: 'Zoology', classLevel: '11', title: 'Excretory Products & Locomotion', priority: 'MEDIUM', estimatedHours: 8 },
  { id: 'syl_b17', subject: 'BIOLOGY', branch: 'Zoology', classLevel: '11', title: 'Neural Control & Chemical Coordination', priority: 'HIGH', estimatedHours: 12 },
  { id: 'syl_b18', subject: 'BIOLOGY', branch: 'Zoology', classLevel: '12', title: 'Human Reproduction & Reproductive Health', priority: 'HIGH', estimatedHours: 12 },
  { id: 'syl_b19', subject: 'BIOLOGY', branch: 'Zoology', classLevel: '12', title: 'Evolution', priority: 'MEDIUM', estimatedHours: 7 },
  { id: 'syl_b20', subject: 'BIOLOGY', branch: 'Zoology', classLevel: '12', title: 'Human Health & Disease', priority: 'HIGH', estimatedHours: 10 },
  { id: 'syl_b21', subject: 'BIOLOGY', branch: 'Zoology', classLevel: '12', title: 'Biotechnology: Principles & Processes', priority: 'HIGH', estimatedHours: 10 },
  { id: 'syl_b22', subject: 'BIOLOGY', branch: 'Zoology', classLevel: '12', title: 'Biotechnology & Its Applications', priority: 'MEDIUM', estimatedHours: 6 },
];
