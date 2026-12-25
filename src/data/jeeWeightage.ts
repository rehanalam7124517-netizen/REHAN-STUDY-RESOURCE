import type { FormulaSubject } from './jeeFormulas';

export type WeightageTier = 'S' | 'A' | 'B';

export interface ChapterWeightageItem {
  id: string;
  subject: FormulaSubject;
  classLevel: '11' | '12';
  chapter: string;
  weightPct: number; // Approx JEE Main+Adv weightage %
  avgQuestions: string; // e.g., "2–3 Qs"
  tier: WeightageTier;
  tip: string;
}

export const JEE_CHAPTER_WEIGHTAGE: ChapterWeightageItem[] = [
  // PHYSICS — S & A & B Tier
  { id: 'wp_1', subject: 'PHYSICS', classLevel: '12', chapter: 'Modern Physics & Atoms/Nuclei', weightPct: 12, avgQuestions: '3–4 Qs', tier: 'S', tip: 'Highest ROI chapter — easy formula-direct marks!' },
  { id: 'wp_2', subject: 'PHYSICS', classLevel: '12', chapter: 'Electrostatics & Capacitance', weightPct: 9, avgQuestions: '2–3 Qs', tier: 'S', tip: 'Focus on Gauss Law, dipole & RC transients.' },
  { id: 'wp_3', subject: 'PHYSICS', classLevel: '12', chapter: 'Current Electricity', weightPct: 8, avgQuestions: '2–3 Qs', tier: 'S', tip: 'Kirchhoff, symmetry circuits & meter bridge.' },
  { id: 'wp_4', subject: 'PHYSICS', classLevel: '12', chapter: 'Ray & Wave Optics', weightPct: 9, avgQuestions: '2–3 Qs', tier: 'S', tip: 'Lens combination, prism TIR & YDSE shift.' },
  { id: 'wp_5', subject: 'PHYSICS', classLevel: '11', chapter: 'Rotational Motion', weightPct: 7, avgQuestions: '2 Qs', tier: 'A', tip: 'MOI, angular momentum conservation & rolling.' },
  { id: 'wp_6', subject: 'PHYSICS', classLevel: '11', chapter: 'Thermodynamics & KTG', weightPct: 7, avgQuestions: '2 Qs', tier: 'A', tip: 'PV graphs, adiabatic/polytropic & RMS speed.' },
  { id: 'wp_7', subject: 'PHYSICS', classLevel: '12', chapter: 'Magnetism, EMI & AC', weightPct: 9, avgQuestions: '2–3 Qs', tier: 'S', tip: 'LCR resonance, motional EMF & Biot-Savart.' },
  { id: 'wp_8', subject: 'PHYSICS', classLevel: '11', chapter: 'Kinematics, NLM & WPE', weightPct: 8, avgQuestions: '2–3 Qs', tier: 'A', tip: 'Foundation for entire Physics — master FBD & energy.' },
  { id: 'wp_9', subject: 'PHYSICS', classLevel: '11', chapter: 'SHM & Waves / Sound', weightPct: 6, avgQuestions: '1–2 Qs', tier: 'A', tip: 'Organ pipes, beats & Doppler effect.' },
  { id: 'wp_10', subject: 'PHYSICS', classLevel: '11', chapter: 'Gravitation & Fluids', weightPct: 6, avgQuestions: '1–2 Qs', tier: 'B', tip: 'Kepler, Bernoulli, Stokes & capillary rise.' },
  { id: 'wp_11', subject: 'PHYSICS', classLevel: '12', chapter: 'Semiconductors & Logic Gates', weightPct: 4, avgQuestions: '1–2 Qs', tier: 'B', tip: 'Guaranteed easy scoring question in JEE Main.' },
  { id: 'wp_12', subject: 'PHYSICS', classLevel: '11', chapter: 'COM, Collisions & Errors', weightPct: 5, avgQuestions: '1–2 Qs', tier: 'B', tip: 'Vernier/screw gauge + elastic collision shortcuts.' },

  // CHEMISTRY — S & A & B Tier
  { id: 'wc_1', subject: 'CHEMISTRY', classLevel: '12', chapter: 'Coordination Compounds', weightPct: 9, avgQuestions: '2–3 Qs', tier: 'S', tip: 'CFT, magnetic moment, isomerism & spectrochemical.' },
  { id: 'wc_2', subject: 'CHEMISTRY', classLevel: '11', chapter: 'Chemical Bonding & MOT', weightPct: 9, avgQuestions: '2–3 Qs', tier: 'S', tip: 'VSEPR shape, bond order, dipole & H-bonding.' },
  { id: 'wc_3', subject: 'CHEMISTRY', classLevel: '11', chapter: 'GOC & Isomerism', weightPct: 10, avgQuestions: '2–3 Qs', tier: 'S', tip: 'Backbone of all Organic — acidity, basicity & aromaticity.' },
  { id: 'wc_4', subject: 'CHEMISTRY', classLevel: '12', chapter: 'Aldehydes, Ketones & Acids', weightPct: 8, avgQuestions: '2 Qs', tier: 'S', tip: 'Aldol, Cannizzaro, Tollens & iodoform tests.' },
  { id: 'wc_5', subject: 'CHEMISTRY', classLevel: '12', chapter: 'Electrochemistry', weightPct: 7, avgQuestions: '2 Qs', tier: 'A', tip: 'Nernst equation, Kohlrausch & Faraday electrolysis.' },
  { id: 'wc_6', subject: 'CHEMISTRY', classLevel: '12', chapter: 'Chemical Kinetics', weightPct: 6, avgQuestions: '1–2 Qs', tier: 'A', tip: '1st order half-life & Arrhenius slope problems.' },
  { id: 'wc_7', subject: 'CHEMISTRY', classLevel: '11', chapter: 'Thermodynamics & Equilibrium', weightPct: 9, avgQuestions: '2–3 Qs', tier: 'S', tip: 'ΔG, Kp/Kc, buffer pH & Ksp numericals.' },
  { id: 'wc_8', subject: 'CHEMISTRY', classLevel: '12', chapter: 'Solutions & d/f-Block', weightPct: 7, avgQuestions: '2 Qs', tier: 'A', tip: 'Colligative props (van’t Hoff i) & KMnO₄/K₂Cr₂O₇.' },
  { id: 'wc_9', subject: 'CHEMISTRY', classLevel: '11', chapter: 'Atomic Structure & Mole', weightPct: 7, avgQuestions: '2 Qs', tier: 'A', tip: 'Quantum numbers, Bohr energy & redox titration.' },
  { id: 'wc_10', subject: 'CHEMISTRY', classLevel: '12', chapter: 'Amines, Haloalkanes & Biomol.', weightPct: 8, avgQuestions: '2 Qs', tier: 'A', tip: 'SN1/SN2, diazonium salts & NCERT biomolecules.' },
  { id: 'wc_11', subject: 'CHEMISTRY', classLevel: '11', chapter: 'Hydrocarbons & Periodicity', weightPct: 6, avgQuestions: '1–2 Qs', tier: 'B', tip: 'Ozonolysis, Markovnikov & anomalous IE trends.' },

  // MATHEMATICS — S & A & B Tier
  { id: 'wm_1', subject: 'MATHS', classLevel: '12', chapter: 'Vectors & 3D Geometry', weightPct: 12, avgQuestions: '3–4 Qs', tier: 'S', tip: 'Shortest distance, lines, planes & triple products!' },
  { id: 'wm_2', subject: 'MATHS', classLevel: '12', chapter: 'Matrices & Determinants', weightPct: 9, avgQuestions: '2–3 Qs', tier: 'S', tip: 'Adjoint identities, Cramer rule & system solutions.' },
  { id: 'wm_3', subject: 'MATHS', classLevel: '12', chapter: 'Definite Integration & Area', weightPct: 9, avgQuestions: '2–3 Qs', tier: 'S', tip: 'King/Queen rule, Leibniz & area between curves.' },
  { id: 'wm_4', subject: 'MATHS', classLevel: '12', chapter: 'Differential Equations', weightPct: 6, avgQuestions: '1–2 Qs', tier: 'A', tip: 'Linear IF method & exact differential tricks.' },
  { id: 'wm_5', subject: 'MATHS', classLevel: '11', chapter: 'Sequence & Series', weightPct: 7, avgQuestions: '2 Qs', tier: 'A', tip: 'AP/GP, telescoping sums & AM–GM inequality.' },
  { id: 'wm_6', subject: 'MATHS', classLevel: '11', chapter: 'Binomial Theorem & P&C', weightPct: 8, avgQuestions: '2 Qs', tier: 'A', tip: 'Remainder problems, coeff sums & derangement.' },
  { id: 'wm_7', subject: 'MATHS', classLevel: '11', chapter: 'Conic Sections & Circles', weightPct: 10, avgQuestions: '2–3 Qs', tier: 'S', tip: 'Parametric tangents, focal chords & director circle.' },
  { id: 'wm_8', subject: 'MATHS', classLevel: '12', chapter: 'Limits, Continuity & AOD', weightPct: 10, avgQuestions: '2–3 Qs', tier: 'S', tip: '1^∞ form, Taylor series & maxima/minima.' },
  { id: 'wm_9', subject: 'MATHS', classLevel: '12', chapter: 'Probability & Statistics', weightPct: 7, avgQuestions: '2 Qs', tier: 'A', tip: 'Bayes theorem, variance & guaranteed Stats Q.' },
  { id: 'wm_10', subject: 'MATHS', classLevel: '11', chapter: 'Complex Numbers & Quadratics', weightPct: 7, avgQuestions: '1–2 Qs', tier: 'A', tip: 'Rotation geometry, ω identities & location of roots.' },
  { id: 'wm_11', subject: 'MATHS', classLevel: '11', chapter: 'Straight Lines & Trig', weightPct: 5, avgQuestions: '1–2 Qs', tier: 'B', tip: 'Image/foot of perp & trig equation solutions.' },
];
