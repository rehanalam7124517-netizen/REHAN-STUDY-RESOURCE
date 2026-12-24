import type { FormulaSubject } from './jeeFormulas';

export interface FoundationBridgeItem {
  id: string;
  subject: FormulaSubject;
  class10Topic: string;
  usedIn: string; // e.g., "11th Kinematics · 12th Optics · JEE Main/Adv"
  coreRule: string;
  keyExpr: string;
  tip: string;
  importance: 'CRITICAL' | 'HIGH' | 'ESSENTIAL';
}

export const FOUNDATION_BRIDGE: FoundationBridgeItem[] = [
  // PHYSICS (Class 9/10 → 11/12/JEE)
  {
    id: 'f_phy_1',
    subject: 'PHYSICS',
    class10Topic: 'Light: Reflection & Spherical Mirrors',
    usedIn: '12th Ray Optics · JEE Main & Adv',
    coreRule: 'New Cartesian sign convention + magnification rule',
    keyExpr: '1/v + 1/u = 1/f  |  m = −v/u = hᵢ/hₒ',
    tip: 'Always take incident light direction as +ve; concave mirror f < 0, convex f > 0.',
    importance: 'CRITICAL',
  },
  {
    id: 'f_phy_2',
    subject: 'PHYSICS',
    class10Topic: 'Refraction, Lenses & Snell’s Law',
    usedIn: '12th Ray & Wave Optics · Prism · TIR',
    coreRule: 'Refractive index, power of lens & apparent depth',
    keyExpr: 'n₁sinθ₁ = n₂sinθ₂  |  1/v − 1/u = 1/f  |  P = 1/f(m)',
    tip: 'Denser → Rarer bends away from normal (foundation of Total Internal Reflection).',
    importance: 'CRITICAL',
  },
  {
    id: 'f_phy_3',
    subject: 'PHYSICS',
    class10Topic: 'Electricity: Ohm’s Law & Resistors',
    usedIn: '12th Current Electricity · Circuits · Capacitance',
    coreRule: 'Series/parallel reduction & resistivity scaling',
    keyExpr: 'V = IR  |  R = ρL/A  |  Rₛ = ΣRᵢ  |  1/Rₚ = Σ(1/Rᵢ)',
    tip: 'Stretching a wire to nL multiplies resistance by n² (since volume stays constant).',
    importance: 'CRITICAL',
  },
  {
    id: 'f_phy_4',
    subject: 'PHYSICS',
    class10Topic: 'Heating Effect & Electrical Power',
    usedIn: '12th Current Electricity · AC Circuits',
    coreRule: 'Joule heating, bulb ratings & max power checks',
    keyExpr: 'H = I²Rt  |  P = VI = I²R = V²/R',
    tip: 'For parallel bulbs use V²/R (high watt glows brighter); series use I²R (low watt brighter).',
    importance: 'HIGH',
  },
  {
    id: 'f_phy_5',
    subject: 'PHYSICS',
    class10Topic: 'Magnetic Effects of Current',
    usedIn: '12th Moving Charges · Magnetism · EMI',
    coreRule: 'Right-hand thumb rule, solenoid & Fleming left-hand rule',
    keyExpr: 'B(solenoid) ∝ nI  |  Force ⊥ v and B',
    tip: 'Fleming Left = Motor (force on wire); Fleming Right = Generator (induced current).',
    importance: 'HIGH',
  },
  {
    id: 'f_phy_6',
    subject: 'PHYSICS',
    class10Topic: 'Motion, Force & Work-Energy (9th Base)',
    usedIn: '11th Mechanics · Rotational · Gravitation',
    coreRule: 'Equations of motion, momentum conservation & KE/PE',
    keyExpr: 'v=u+at  |  F=ma  |  p=mv  |  K=½mv²  |  U=mgh',
    tip: 'Every single Class 11 Mechanics chapter builds directly on these 5 equations.',
    importance: 'CRITICAL',
  },
  {
    id: 'f_phy_7',
    subject: 'PHYSICS',
    class10Topic: 'Human Eye Defects & Dispersion',
    usedIn: '12th Optical Instruments · Wave Optics',
    coreRule: 'Myopia uses concave lens; hypermetropia uses convex lens',
    keyExpr: 'P(D) = 1/f(m)  |  VIBGYOR: λᵣ > λᵥ, μᵥ > μᵣ',
    tip: 'Violet bends the most and has smallest critical angle in prism dispersion.',
    importance: 'ESSENTIAL',
  },

  // CHEMISTRY (Class 10 → 11/12/JEE)
  {
    id: 'f_chem_1',
    subject: 'CHEMISTRY',
    class10Topic: 'Balancing Chemical Equations & Types',
    usedIn: '11th Mole Concept · Redox · Stoichiometry',
    coreRule: 'Law of conservation of mass & stoichiometric ratios',
    keyExpr: 'moles = w/M = V(STP)/22.4 L = N/Nₐ',
    tip: 'Master balancing by oxidation number & ion-electron method right after 10th.',
    importance: 'CRITICAL',
  },
  {
    id: 'f_chem_2',
    subject: 'CHEMISTRY',
    class10Topic: 'Acids, Bases, Salts & pH Scale',
    usedIn: '11th Ionic Equilibrium · 12th Titration',
    coreRule: 'Neutralization, strong/weak dissociation & pH scale 0–14',
    keyExpr: 'pH = −log₁₀[H⁺]  |  Acid + Base → Salt + H₂O',
    tip: 'Each 1-unit drop in pH means [H⁺] jumps by 10× (logarithmic scale!).',
    importance: 'CRITICAL',
  },
  {
    id: 'f_chem_3',
    subject: 'CHEMISTRY',
    class10Topic: 'Metals, Non-Metals & Reactivity Series',
    usedIn: '12th Electrochemistry · Metallurgy · Redox',
    coreRule: 'K > Na > Ca > Mg > Al > Zn > Fe > Pb > H > Cu > Ag > Au',
    keyExpr: 'More reactive displaces less reactive from salt sol.',
    tip: 'Memorizing this exact order makes 12th E° reduction potential questions effortless.',
    importance: 'CRITICAL',
  },
  {
    id: 'f_chem_4',
    subject: 'CHEMISTRY',
    class10Topic: 'Carbon & Compounds: Homologous & IUPAC',
    usedIn: '11th GOC · Hydrocarbons · 12th Organic',
    coreRule: 'Catenation, tetravalency, alkane/alkene/alkyne & functional groups',
    keyExpr: 'CₙH₂ₙ₊₂ (alkane) | CₙH₂ₙ (alkene) | CₙH₂ₙ₋₂ (alkyne)',
    tip: 'Alcohol(−OH), Aldehyde(−CHO), Ketone(−CO−), Acid(−COOH) are the backbone of Organic.',
    importance: 'CRITICAL',
  },
  {
    id: 'f_chem_5',
    subject: 'CHEMISTRY',
    class10Topic: 'Periodic Classification & Trends',
    usedIn: '11th Periodicity · Bonding · 12th d/f-Block',
    coreRule: 'Left → Right: size↓, IE↑, EN↑ | Top → Bottom: size↑, IE↓',
    keyExpr: 'Zₑff ↑ across period  |  Metallic character ↓',
    tip: 'Watch anomalies: B < Be, O < N (half-filled/fully-filled stability in Class 11).',
    importance: 'HIGH',
  },
  {
    id: 'f_chem_6',
    subject: 'CHEMISTRY',
    class10Topic: 'Ionic vs Covalent Bonding & Dot Structures',
    usedIn: '11th Chemical Bonding · VSEPR · Hybridisation',
    coreRule: 'Electron transfer forms ionic lattice; sharing forms covalent bond',
    keyExpr: 'Octet rule → Expanded octet (SF₆, PCl₅)',
    tip: 'Lewis dot structures from 10th lead straight into formal charge & VSEPR shapes.',
    importance: 'HIGH',
  },

  // MATHEMATICS (Class 10 → 11/12/JEE)
  {
    id: 'f_math_1',
    subject: 'MATHS',
    class10Topic: 'Trigonometric Ratios & Identities',
    usedIn: '11th Trig · 12th Calculus · Physics Vectors',
    coreRule: 'Pythagorean identities, exact angles & complementary rules',
    keyExpr: 'sin²θ+cos²θ=1 | 1+tan²θ=sec²θ | 1+cot²θ=cosec²θ',
    tip: 'You need sin 37° ≈ 3/5 and cos 37° ≈ 4/5 daily in JEE Physics mechanics!',
    importance: 'CRITICAL',
  },
  {
    id: 'f_math_2',
    subject: 'MATHS',
    class10Topic: 'Polynomials & Quadratic Equations',
    usedIn: '11th Quadratics · Calculus · Physics Time Eq.',
    coreRule: 'Quadratic formula, discriminant D & sum/product of roots',
    keyExpr: 'x = [−b±√(b²−4ac)]/2a | α+β = −b/a | αβ = c/a',
    tip: 'D > 0 real distinct, D = 0 equal roots, D < 0 complex conjugates (Class 11).',
    importance: 'CRITICAL',
  },
  {
    id: 'f_math_3',
    subject: 'MATHS',
    class10Topic: 'Arithmetic Progressions (AP)',
    usedIn: '11th Sequence & Series · JEE Main',
    coreRule: 'nth term, sum formula & middle-term selection trick',
    keyExpr: 'aₙ = a+(n−1)d  |  Sₙ = n/2[2a+(n−1)d] = n(a+l)/2',
    tip: 'Pick 3 terms in AP as (a−d, a, a+d) to cancel d instantly in equations.',
    importance: 'HIGH',
  },
  {
    id: 'f_math_4',
    subject: 'MATHS',
    class10Topic: 'Coordinate Geometry (Distance & Section)',
    usedIn: '11th Straight Lines · Conics · 12th 3D',
    coreRule: 'Distance, internal/external section & triangle area',
    keyExpr: 'd = √[(x₂−x₁)²+(y₂−y₁)²] | P = (mx₂+nx₁)/(m+n)',
    tip: 'Centroid G = ((x₁+x₂+x₃)/3, (y₁+y₂+y₃)/3) appears constantly in JEE.',
    importance: 'CRITICAL',
  },
  {
    id: 'f_math_5',
    subject: 'MATHS',
    class10Topic: 'Similar Triangles & Pythagoras Theorem',
    usedIn: '11th Vectors · 12th Optics & Geometry',
    coreRule: 'AA/SAS similarity ratios & area proportionality',
    keyExpr: 'Area(Δ₁)/Area(Δ₂) = (side₁/side₂)²',
    tip: 'Used constantly in ray-diagram derivations & shadow/incline geometry proofs.',
    importance: 'HIGH',
  },
  {
    id: 'f_math_6',
    subject: 'MATHS',
    class10Topic: 'Circles: Tangents & Chord Properties',
    usedIn: '11th Circles · Conic Sections · JEE Adv',
    coreRule: 'Tangent ⊥ radius at contact; equal tangents from external pt',
    keyExpr: 'PA = PB  |  ∠OPT = 90°  |  Area = πr²',
    tip: 'Perpendicular from center always bisects the chord — vital in locus problems.',
    importance: 'HIGH',
  },
  {
    id: 'f_math_7',
    subject: 'MATHS',
    class10Topic: 'Linear Equations & Pair Consistency',
    usedIn: '11th Straight Lines · 12th Matrices & Det.',
    coreRule: 'Unique, infinite & no-solution condition ratios',
    keyExpr: 'a₁/a₂ ≠ b₁/b₂ (unique) | a₁/a₂=b₁/b₂≠c₁/c₂ (none)',
    tip: 'In Class 12 this upgrades directly to Cramer’s Rule (D, Dₓ, Dᵧ, Dᶻ).',
    importance: 'ESSENTIAL',
  },
  {
    id: 'f_math_8',
    subject: 'MATHS',
    class10Topic: 'Surface Area, Volume & Exponents',
    usedIn: '11th Mensuration/AOD · Physics Flux/Density',
    coreRule: 'Sphere, cone, cylinder formulas for rate-of-change (AOD)',
    keyExpr: 'Vₛₚₕ = ⁴⁄₃πr³ | Vᶜᵒⁿᵉ = ⅓πr²h | Aₛₚₕ = 4πr²',
    tip: 'Class 12 AOD maxima-minima questions almost always start from these formulas.',
    importance: 'HIGH',
  },
  {
    id: 'f_math_9',
    subject: 'MATHS',
    class10Topic: 'Statistics & Basic Probability',
    usedIn: '11th Stats · 12th Bayes & Random Variables',
    coreRule: 'Mean, median, mode empirical relation & favorable/total',
    keyExpr: '3·Median = Mode + 2·Mean  |  P(E)+P(E′)=1',
    tip: 'Remember JEE Main asks 1 guaranteed easy question from Statistics every shift!',
    importance: 'ESSENTIAL',
  },
];

export const TRIG_VALUES_TABLE = [
  { fn: 'sin θ', a0: '0', a30: '1/2', a37: '3/5', a45: '1/√2', a53: '4/5', a60: '√3/2', a90: '1' },
  { fn: 'cos θ', a0: '1', a30: '√3/2', a37: '4/5', a45: '1/√2', a53: '3/5', a60: '1/2', a90: '0' },
  { fn: 'tan θ', a0: '0', a30: '1/√3', a37: '3/4', a45: '1', a53: '4/3', a60: '√3', a90: '∞' },
  { fn: 'cosec θ', a0: '∞', a30: '2', a37: '5/3', a45: '√2', a53: '5/4', a60: '2/√3', a90: '1' },
  { fn: 'sec θ', a0: '1', a30: '2/√3', a37: '5/4', a45: '√2', a53: '5/3', a60: '2', a90: '∞' },
  { fn: 'cot θ', a0: '∞', a30: '√3', a37: '4/3', a45: '1', a53: '3/4', a60: '1/√3', a90: '0' },
];

export interface PhysicalConstant {
  symbol: string;
  name: string;
  value: string;
  unit: string;
  shortcut?: string;
  category: 'PHY' | 'CHEM' | 'BOTH';
}

export const JEE_CONSTANTS: PhysicalConstant[] = [
  { symbol: 'c', name: 'Speed of Light (vacuum)', value: '3.0 × 10⁸', unit: 'm/s', shortcut: '2.998 × 10⁸', category: 'PHY' },
  { symbol: 'h', name: 'Planck’s Constant', value: '6.626 × 10⁻³⁴', unit: 'J·s', shortcut: 'hc ≈ 12400 eV·Å', category: 'BOTH' },
  { symbol: 'ħ', name: 'Reduced Planck Constant', value: '1.055 × 10⁻³⁴', unit: 'J·s', shortcut: 'h / (2π)', category: 'PHY' },
  { symbol: 'G', name: 'Gravitational Constant', value: '6.674 × 10⁻¹¹', unit: 'N·m²/kg²', shortcut: 'M⁻¹L³T⁻²', category: 'PHY' },
  { symbol: 'g', name: 'Earth Surface Gravity', value: '9.81', unit: 'm/s²', shortcut: 'π² ≈ 9.87 ≈ 10', category: 'PHY' },
  { symbol: 'e', name: 'Elementary Charge', value: '1.602 × 10⁻¹⁹', unit: 'C', shortcut: '1 eV = 1.6×10⁻¹⁹ J', category: 'BOTH' },
  { symbol: 'mₑ', name: 'Electron Mass', value: '9.11 × 10⁻³¹', unit: 'kg', shortcut: '0.511 MeV/c²', category: 'BOTH' },
  { symbol: 'mₚ', name: 'Proton Mass', value: '1.673 × 10⁻²⁷', unit: 'kg', shortcut: '≈ 1836 mₑ', category: 'BOTH' },
  { symbol: '1 u', name: 'Atomic Mass Unit (amu)', value: '1.66 × 10⁻²⁷', unit: 'kg', shortcut: '≈ 931.5 MeV/c²', category: 'BOTH' },
  { symbol: 'Nₐ', name: 'Avogadro’s Number', value: '6.022 × 10²³', unit: 'mol⁻¹', shortcut: 'kᴮ·Nₐ = R', category: 'CHEM' },
  { symbol: 'R', name: 'Universal Gas Constant', value: '8.314', unit: 'J/(mol·K)', shortcut: '0.0821 L·atm | 2 cal', category: 'BOTH' },
  { symbol: 'kᴮ', name: 'Boltzmann Constant', value: '1.38 × 10⁻²³', unit: 'J/K', shortcut: 'R / Nₐ', category: 'PHY' },
  { symbol: 'ε₀', name: 'Vacuum Permittivity', value: '8.854 × 10⁻¹²', unit: 'F/m', shortcut: '1/(4πε₀) = 9×10⁹', category: 'PHY' },
  { symbol: 'μ₀', name: 'Vacuum Permeability', value: '4π × 10⁻⁷', unit: 'T·m/A', shortcut: 'c = 1/√(μ₀ε₀)', category: 'PHY' },
  { symbol: 'F', name: 'Faraday Constant', value: '96485 ≈ 96500', unit: 'C/mol', shortcut: 'F = Nₐ · e', category: 'CHEM' },
  { symbol: 'σ', name: 'Stefan-Boltzmann Const.', value: '5.67 × 10⁻⁸', unit: 'W/(m²K⁴)', shortcut: 'P = eσAT⁴', category: 'PHY' },
  { symbol: 'b', name: 'Wien Displacement Const.', value: '2.898 × 10⁻³', unit: 'm·K', shortcut: 'λₘT = b', category: 'PHY' },
  { symbol: 'R∞', name: 'Rydberg Constant', value: '1.097 × 10⁷', unit: 'm⁻¹', shortcut: '1/R ≈ 912 Å', category: 'BOTH' },
  { symbol: 'a₀', name: 'Bohr Radius', value: '0.529', unit: 'Å', shortcut: '5.29 × 10⁻¹¹ m', category: 'BOTH' },
  { symbol: 'Kʷ', name: 'Ionic Product of Water', value: '1.0 × 10⁻¹⁴', unit: 'mol²/L²', shortcut: 'At 298 K (pKʷ=14)', category: 'CHEM' },
];

export interface DimensionRow {
  quantity: string;
  unit: string;
  dim: string;
  trick: string;
}

export const JEE_DIMENSIONS: DimensionRow[] = [
  { quantity: 'Force (F)', unit: 'N (kg·m/s²)', dim: '[M L T⁻²]', trick: 'ma' },
  { quantity: 'Work / Energy / Torque', unit: 'J (N·m)', dim: '[M L² T⁻²]', trick: 'F · d (same dim!)' },
  { quantity: 'Power (P)', unit: 'W (J/s)', dim: '[M L² T⁻³]', trick: 'E / t' },
  { quantity: 'Pressure / Stress / Y', unit: 'Pa (N/m²)', dim: '[M L⁻¹ T⁻²]', trick: 'F / A (same as energy density)' },
  { quantity: 'Angular Momentum (L) & h', unit: 'J·s', dim: '[M L² T⁻¹]', trick: 'Same as Planck constant h!' },
  { quantity: 'Surface Tension (T)', unit: 'N/m', dim: '[M T⁻²]', trick: 'Same as spring const k' },
  { quantity: 'Coeff. of Viscosity (η)', unit: 'Pa·s (Poise)', dim: '[M L⁻¹ T⁻¹]', trick: 'F / (6πrv)' },
  { quantity: 'Gravitational Constant (G)', unit: 'N·m²/kg²', dim: '[M⁻¹ L³ T⁻²]', trick: 'Fr² / m²' },
  { quantity: 'Thermal Conductivity (k)', unit: 'W/(m·K)', dim: '[M L T⁻³ K⁻¹]', trick: 'QL / (AtΔT)' },
  { quantity: 'Stefan Constant (σ)', unit: 'W/(m²·K⁴)', dim: '[M T⁻³ K⁻⁴]', trick: 'Intensity / T⁴' },
  { quantity: 'Electric Potential (V)', unit: 'V (J/C)', dim: '[M L² T⁻³ A⁻¹]', trick: 'W / q (q = AT)' },
  { quantity: 'Electric Field (E)', unit: 'N/C = V/m', dim: '[M L T⁻³ A⁻¹]', trick: 'F / q' },
  { quantity: 'Resistance (R)', unit: 'Ω (V/A)', dim: '[M L² T⁻³ A⁻²]', trick: 'V / I' },
  { quantity: 'Capacitance (C)', unit: 'F (C/V)', dim: '[M⁻¹ L⁻² T⁴ A²]', trick: 'q / V' },
  { quantity: 'Magnetic Field (B)', unit: 'T (N/A·m)', dim: '[M T⁻² A⁻¹]', trick: 'F / (qv)' },
  { quantity: 'Magnetic Flux (Φ)', unit: 'Wb (T·m²)', dim: '[M L² T⁻² A⁻¹]', trick: 'B · A' },
  { quantity: 'Inductance (L)', unit: 'H (Wb/A)', dim: '[M L² T⁻² A⁻²]', trick: 'Φ / I (L/R = T!)' },
  { quantity: 'Permittivity (ε₀)', unit: 'F/m', dim: '[M⁻¹ L⁻³ T⁴ A²]', trick: '1/(4π) q²/Fr²' },
];

export interface PeriodicMiniElement {
  z: number;
  sym: string;
  name: string;
  mass: string;
  block: 's' | 'p' | 'd' | 'f';
  ox: string;
  config: string;
}

export const PERIODIC_ESSENTIALS: PeriodicMiniElement[] = [
  { z: 1, sym: 'H', name: 'Hydrogen', mass: '1.01', block: 's', ox: '−1, +1', config: '1s¹' },
  { z: 2, sym: 'He', name: 'Helium', mass: '4.00', block: 's', ox: '0', config: '1s²' },
  { z: 3, sym: 'Li', name: 'Lithium', mass: '6.94', block: 's', ox: '+1', config: '[He]2s¹' },
  { z: 4, sym: 'Be', name: 'Beryllium', mass: '9.01', block: 's', ox: '+2', config: '[He]2s²' },
  { z: 5, sym: 'B', name: 'Boron', mass: '10.8', block: 'p', ox: '+3', config: '2s²2p¹' },
  { z: 6, sym: 'C', name: 'Carbon', mass: '12.0', block: 'p', ox: '−4..+4', config: '2s²2p²' },
  { z: 7, sym: 'N', name: 'Nitrogen', mass: '14.0', block: 'p', ox: '−3..+5', config: '2s²2p³' },
  { z: 8, sym: 'O', name: 'Oxygen', mass: '16.0', block: 'p', ox: '−2, −1', config: '2s²2p⁴' },
  { z: 9, sym: 'F', name: 'Fluorine', mass: '19.0', block: 'p', ox: '−1 only', config: '2s²2p⁵' },
  { z: 10, sym: 'Ne', name: 'Neon', mass: '20.2', block: 'p', ox: '0', config: '2s²2p⁶' },
  { z: 11, sym: 'Na', name: 'Sodium', mass: '23.0', block: 's', ox: '+1', config: '[Ne]3s¹' },
  { z: 12, sym: 'Mg', name: 'Magnesium', mass: '24.3', block: 's', ox: '+2', config: '[Ne]3s²' },
  { z: 13, sym: 'Al', name: 'Aluminium', mass: '27.0', block: 'p', ox: '+3', config: '3s²3p¹' },
  { z: 14, sym: 'Si', name: 'Silicon', mass: '28.1', block: 'p', ox: '+4', config: '3s²3p²' },
  { z: 15, sym: 'P', name: 'Phosphorus', mass: '31.0', block: 'p', ox: '−3,+3,+5', config: '3s²3p³' },
  { z: 16, sym: 'S', name: 'Sulphur', mass: '32.1', block: 'p', ox: '−2,+4,+6', config: '3s²3p⁴' },
  { z: 17, sym: 'Cl', name: 'Chlorine', mass: '35.5', block: 'p', ox: '−1..+7', config: '3s²3p⁵' },
  { z: 18, sym: 'Ar', name: 'Argon', mass: '39.9', block: 'p', ox: '0', config: '3s²3p⁶' },
  { z: 19, sym: 'K', name: 'Potassium', mass: '39.1', block: 's', ox: '+1', config: '[Ar]4s¹' },
  { z: 20, sym: 'Ca', name: 'Calcium', mass: '40.1', block: 's', ox: '+2', config: '[Ar]4s²' },
  { z: 21, sym: 'Sc', name: 'Scandium', mass: '45.0', block: 'd', ox: '+3', config: '3d¹4s²' },
  { z: 22, sym: 'Ti', name: 'Titanium', mass: '47.9', block: 'd', ox: '+2,+3,+4', config: '3d²4s²' },
  { z: 23, sym: 'V', name: 'Vanadium', mass: '50.9', block: 'd', ox: '+2..+5', config: '3d³4s²' },
  { z: 24, sym: 'Cr', name: 'Chromium ★', mass: '52.0', block: 'd', ox: '+2,+3,+6', config: '3d⁵4s¹!' },
  { z: 25, sym: 'Mn', name: 'Manganese', mass: '54.9', block: 'd', ox: '+2..+7', config: '3d⁵4s²' },
  { z: 26, sym: 'Fe', name: 'Iron', mass: '55.8', block: 'd', ox: '+2, +3', config: '3d⁶4s²' },
  { z: 27, sym: 'Co', name: 'Cobalt', mass: '58.9', block: 'd', ox: '+2, +3', config: '3d⁷4s²' },
  { z: 28, sym: 'Ni', name: 'Nickel', mass: '58.7', block: 'd', ox: '+2', config: '3d⁸4s²' },
  { z: 29, sym: 'Cu', name: 'Copper ★', mass: '63.5', block: 'd', ox: '+1, +2', config: '3d¹⁰4s¹!' },
  { z: 30, sym: 'Zn', name: 'Zinc', mass: '65.4', block: 'd', ox: '+2', config: '3d¹⁰4s²' },
  { z: 35, sym: 'Br', name: 'Bromine', mass: '79.9', block: 'p', ox: '−1,+1..+5', config: '4s²4p⁵' },
  { z: 47, sym: 'Ag', name: 'Silver', mass: '107.9', block: 'd', ox: '+1', config: '4d¹⁰5s¹' },
  { z: 53, sym: 'I', name: 'Iodine', mass: '126.9', block: 'p', ox: '−1..+7', config: '5s²5p⁵' },
  { z: 56, sym: 'Ba', name: 'Barium', mass: '137.3', block: 's', ox: '+2', config: '[Xe]6s²' },
  { z: 79, sym: 'Au', name: 'Gold', mass: '197.0', block: 'd', ox: '+1, +3', config: '5d¹⁰6s¹' },
  { z: 80, sym: 'Hg', name: 'Mercury', mass: '200.6', block: 'd', ox: '+1, +2', config: '5d¹⁰6s²' },
  { z: 82, sym: 'Pb', name: 'Lead', mass: '207.2', block: 'p', ox: '+2, +4', config: '6s²6p²' },
  { z: 92, sym: 'U', name: 'Uranium', mass: '238.0', block: 'f', ox: '+3..+6', config: '5f³6d¹7s²' },
];

export const CHEM_CHEAT_PACKS = [
  {
    title: 'Spectrochemical Series (Ligand Strength)',
    tag: '12th Coordination',
    color: '#7C3AED',
    rule: 'I⁻ < Br⁻ < SCN⁻ < Cl⁻ < S²⁻ < F⁻ < OH⁻ < C₂O₄²⁻ < H₂O < NCS⁻ < EDTA⁴⁻ < NH₃ < en < NO₂⁻ < CN⁻ < CO',
    note: 'Weak field (high spin, small Δ₀) → Strong field (low spin, pairing energy overcome).',
  },
  {
    title: 'Electrochemical Series (E° Reduction)',
    tag: '10th + 12th Redox',
    color: '#059669',
    rule: 'Li (−3.05V) < K < Ca < Na < Mg < Al < Zn < Fe < Pb < H (0.00V) < Cu (+0.34V) < Ag (+0.80V) < Au (+1.50V) < F₂ (+2.87V)',
    note: 'Lower E° = Stronger reducing agent (loses e⁻ easily). F₂ is strongest oxidizing agent.',
  },
  {
    title: 'IUPAC Functional Group Priority',
    tag: '10th + 11th GOC',
    color: '#2563EB',
    rule: '−COOH > −SO₃H > −COOR > −COX > −CONH₂ > −CN > −CHO > −CO− > −OH > −SH > −NH₂ > C=C ≈ C≡C',
    note: 'Highest priority gets suffix; all lower groups are written as prefixes.',
  },
  {
    title: 'Key Organic Identification Tests',
    tag: '12th Organic · JEE',
    color: '#E11D48',
    rule: 'Tollens: Ag mirror (−CHO) · Fehling: Red ppt (aliphatic −CHO) · Iodoform: Yellow CHI₃ (CH₃CO− / CH₃CH(OH)−) · Lucas: Turbidity (3° instant > 2° > 1°) · Neutral FeCl₃: Violet (Phenol)',
    note: 'Benzaldehyde gives Tollens (+ve) but fails Fehling (−ve)!',
  },
  {
    title: 'Flame Test & Common Salt Colors',
    tag: '11th/12th Salt Analysis',
    color: '#D97706',
    rule: 'Li⁺ Crimson · Na⁺ Golden Yellow · K⁺ Lilac · Ca²⁺ Brick Red · Sr²⁺ Crimson Red · Ba²⁺ Apple Green · Cu²⁺ Bluish Green',
    note: 'CrO₄²⁻ yellow, Cr₂O₇²⁻ orange, MnO₄⁻ purple, Cu²⁺(aq) blue, Fe³⁺(aq) yellow-brown.',
  },
];
