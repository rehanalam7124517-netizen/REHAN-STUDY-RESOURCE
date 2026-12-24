export type FormulaSubject = 'PHYSICS' | 'CHEMISTRY' | 'MATHS';
export type FormulaClass = '10' | '11' | '12';
export type FormulaExam = 'MAIN' | 'ADVANCED';

export interface JeeFormula {
  id: string;
  subject: FormulaSubject;
  classLevel: FormulaClass;
  examLevel: FormulaExam;
  chapter: string;
  title: string;
  expr: string;
  note?: string;
  isHighYield?: boolean;
}

export const FORMULA_SUBJECT_META: Record<
  FormulaSubject,
  { label: string; short: string; color: string; bg: string }
> = {
  PHYSICS: {
    label: 'Physics',
    short: 'PHY',
    color: '#2563EB',
    bg: 'var(--hue-blue-bg)',
  },
  CHEMISTRY: {
    label: 'Chemistry',
    short: 'CHEM',
    color: '#059669',
    bg: 'var(--hue-teal-bg)',
  },
  MATHS: {
    label: 'Mathematics',
    short: 'MATH',
    color: '#7C3AED',
    bg: 'var(--hue-violet-bg)',
  },
};

export const JEE_FORMULAS: JeeFormula[] = [
  // =========================================================================
  // CLASS 10 BRIDGE ESSENTIALS (Used heavily in 11th, 12th & JEE)
  // =========================================================================
  { id: 'p10_1', subject: 'PHYSICS', classLevel: '10', examLevel: 'MAIN', chapter: 'Class 10 Bridge (Base for 11/12)', title: 'Ohm’s Law & Resistivity', expr: 'V = IR,  R = ρL/A', note: 'Wire stretched n× ⇒ R becomes n²R' },
  { id: 'p10_2', subject: 'PHYSICS', classLevel: '10', examLevel: 'MAIN', chapter: 'Class 10 Bridge (Base for 11/12)', title: 'Electrical Power & Heat', expr: 'P = VI = I²R = V²/R,  H = I²Rt', note: 'Used in 12th Current & AC' },
  { id: 'p10_3', subject: 'PHYSICS', classLevel: '10', examLevel: 'MAIN', chapter: 'Class 10 Bridge (Base for 11/12)', title: 'Mirror & Lens Power', expr: '1/v+1/u=1/f,  m=−v/u,  P=1/f(m)', note: 'Base for 12th Ray Optics' },
  { id: 'p10_4', subject: 'PHYSICS', classLevel: '10', examLevel: 'MAIN', chapter: 'Class 10 Bridge (Base for 11/12)', title: 'Snell’s Law (Refraction)', expr: 'n = sin i / sin r = c / v', note: 'Upgrades to n₁sinθ₁ = n₂sinθ₂' },
  { id: 'c10_1', subject: 'CHEMISTRY', classLevel: '10', examLevel: 'MAIN', chapter: 'Class 10 Bridge (Base for 11/12)', title: 'Hydrocarbon General Formulas', expr: 'Alkane: CₙH₂ₙ₊₂ | Alkene: CₙH₂ₙ | Alkyne: CₙH₂ₙ₋₂', note: 'Organic foundation for 11th GOC' },
  { id: 'c10_2', subject: 'CHEMISTRY', classLevel: '10', examLevel: 'MAIN', chapter: 'Class 10 Bridge (Base for 11/12)', title: 'pH & Neutralization Base', expr: 'pH = −log₁₀[H⁺]  (0–14 scale)', note: 'Neutral = 7 at 298 K' },
  { id: 'm10_1', subject: 'MATHS', classLevel: '10', examLevel: 'MAIN', chapter: 'Class 10 Bridge (Base for 11/12)', title: 'Arithmetic Progression (AP)', expr: 'aₙ = a+(n−1)d,  Sₙ = n/2[2a+(n−1)d]', note: 'Core of 11th Series & JEE Main' },
  { id: 'm10_2', subject: 'MATHS', classLevel: '10', examLevel: 'MAIN', chapter: 'Class 10 Bridge (Base for 11/12)', title: 'Distance & Section Formula', expr: 'd = √[(x₂−x₁)²+(y₂−y₁)²],  P=(mx₂+nx₁)/(m+n)', note: 'Base for 11th Conics & 12th 3D' },
  { id: 'm10_3', subject: 'MATHS', classLevel: '10', examLevel: 'MAIN', chapter: 'Class 10 Bridge (Base for 11/12)', title: 'Trig Fundamental Identities', expr: 'sin²θ+cos²θ=1,  1+tan²θ=sec²θ,  1+cot²θ=cosec²θ', note: 'Used daily across all 3 subjects' },
  { id: 'm10_4', subject: 'MATHS', classLevel: '10', examLevel: 'MAIN', chapter: 'Class 10 Bridge (Base for 11/12)', title: '3D Mensuration Base', expr: 'Vₛₚₕ=⁴⁄₃πr³,  Vᶜᵒⁿᵉ=⅓πr²h,  Vᶜʸˡ=πr²h', note: 'Essential for 12th AOD maxima/minima' },

  // =========================================================================
  // PHYSICS — CLASS 11
  // =========================================================================
  { id: 'p11_err1', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'Units, Errors & Vectors', title: 'Relative Error (Product/Quotient)', expr: 'ΔZ/Z = ΔA/A + ΔB/B', note: 'For Z = A·B or A/B' },
  { id: 'p11_err2', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'Units, Errors & Vectors', title: 'Error in Power', expr: 'ΔZ/Z = |n|(ΔA/A)', note: 'For Z = Aⁿ' },
  { id: 'p11_vec1', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'Units, Errors & Vectors', title: 'Resultant Vector Magnitude', expr: 'R = √(A² + B² + 2AB cosθ)', note: 'θ = angle between A and B' },
  { id: 'p11_vec2', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'Units, Errors & Vectors', title: 'Dot & Cross Product', expr: 'A·B = AB cosθ, |A×B| = AB sinθ', note: 'Work & Torque basics' },
  { id: 'p11_vec3', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'Units, Errors & Vectors', title: 'Vernier Calipers Least Count', expr: 'LC = 1 MSD − 1 VSD', note: 'Reading = MSR + VSR × LC' },

  { id: 'p11_kin1', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'Kinematics & Projectile', title: 'Equations of Motion', expr: 'v = u+at, s = ut+½at², v² = u²+2as', note: 'Constant acceleration only', isHighYield: true },
  { id: 'p11_kin2', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'Kinematics & Projectile', title: 'Distance in nth Second', expr: 'sₙ = u + ½a(2n − 1)', note: 'Constant acceleration' },
  { id: 'p11_kin3', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'Kinematics & Projectile', title: 'Projectile Time & Height', expr: 'T = 2u sinθ/g, H = u² sin²θ/2g', note: 'Ground-to-ground projection', isHighYield: true },
  { id: 'p11_kin4', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'Kinematics & Projectile', title: 'Projectile Range & Trajectory', expr: 'R = u² sin2θ/g, y = x tanθ − gx²/(2u²cos²θ)', note: 'Max range at θ = 45°' },
  { id: 'p11_kin5', subject: 'PHYSICS', classLevel: '11', examLevel: 'ADVANCED', chapter: 'Kinematics & Projectile', title: 'Radius of Curvature', expr: 'Rᶜ = v² / a⊥ = (1+(y′)²)³/² / |y″|', note: 'a⊥ is normal acceleration' },
  { id: 'p11_kin6', subject: 'PHYSICS', classLevel: '11', examLevel: 'ADVANCED', chapter: 'Kinematics & Projectile', title: 'Range on Inclined Plane', expr: 'R = 2u² sin(α−β) cosα / (g cos²β)', note: 'β = incline, α = launch angle' },

  { id: 'p11_nlm1', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'Laws of Motion & Friction', title: 'Newton’s Second Law', expr: 'Fₙₑₜ = dp/dt = ma', note: 'Valid in inertial frames', isHighYield: true },
  { id: 'p11_nlm2', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'Laws of Motion & Friction', title: 'Friction & Angle of Repose', expr: 'fₘₐₓ = μₛN, fₖ = μₖN, tanθ = μₛ', note: 'Static adjusts up to μₛN' },
  { id: 'p11_nlm3', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'Laws of Motion & Friction', title: 'Impulse-Momentum Theorem', expr: 'J = ∫F dt = Δp = pᶠ − pᵢ', note: 'Area under F–t graph' },
  { id: 'p11_nlm4', subject: 'PHYSICS', classLevel: '11', examLevel: 'ADVANCED', chapter: 'Laws of Motion & Friction', title: 'Variable Mass / Rocket Thrust', expr: 'Fₜₕᵣᵤₛₜ = vᵣₑₗ (dm/dt)', note: 'vᵣₑₗ relative to rocket' },
  { id: 'p11_nlm5', subject: 'PHYSICS', classLevel: '11', examLevel: 'ADVANCED', chapter: 'Laws of Motion & Friction', title: 'Banking of Road with Friction', expr: 'vₘₐₓ = √[Rg (tanθ+μ)/(1−μ tanθ)]', note: 'No-friction: v = √(Rg tanθ)' },

  { id: 'p11_wpe1', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'Work, Energy & Circular Motion', title: 'Work-Energy Theorem', expr: 'Wₙₑₜ = ΔK = ½mv² − ½mu²', note: 'Sum of all forces', isHighYield: true },
  { id: 'p11_wpe2', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'Work, Energy & Circular Motion', title: 'Spring Potential Energy', expr: 'U = ½kx², F = −kx', note: 'Hooke’s law' },
  { id: 'p11_wpe3', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'Work, Energy & Circular Motion', title: 'Conservative Force Relation', expr: 'Fₓ = −∂U/∂x, P = F·v', note: 'Equilibrium when dU/dx = 0' },
  { id: 'p11_wpe4', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'Work, Energy & Circular Motion', title: 'Centripetal Acceleration', expr: 'aᶜ = v²/r = ω²r, aₜ = αr', note: 'Total a = √(aᶜ² + aₜ²)' },
  { id: 'p11_wpe5', subject: 'PHYSICS', classLevel: '11', examLevel: 'ADVANCED', chapter: 'Work, Energy & Circular Motion', title: 'Vertical Circle (String)', expr: 'vₗₒ𝓌 = √(5gR), vₜₒₚ = √(gR)', note: 'Rod needs vₗₒ𝓌 = √(4gR)' },

  { id: 'p11_com1', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'Centre of Mass & Collisions', title: 'Centre of Mass Position', expr: 'rᶜₘ = Σmᵢrᵢ / Σmᵢ', note: 'Continuous: ∫r dm / M' },
  { id: 'p11_com2', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'Centre of Mass & Collisions', title: 'Coefficient of Restitution', expr: 'e = (v₂ − v₁) / (u₁ − u₂)', note: 'Elastic: e = 1, Inelastic: e = 0' },
  { id: 'p11_com3', subject: 'PHYSICS', classLevel: '11', examLevel: 'ADVANCED', chapter: 'Centre of Mass & Collisions', title: 'KE Loss in 1D Collision', expr: 'ΔK = ½ [m₁m₂/(m₁+m₂)] (u₁−u₂)² (1−e²)', note: 'Uses reduced mass μ' },
  { id: 'p11_com4', subject: 'PHYSICS', classLevel: '11', examLevel: 'ADVANCED', chapter: 'Centre of Mass & Collisions', title: 'COM of Standard Bodies', expr: 'Cone: h/4, Semicircle: 2R/π, Hemi-shell: R/2', note: 'Measured from base' },

  { id: 'p11_rot1', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'Rotational Motion', title: 'Torque & Angular Momentum', expr: 'τ = r × F = Iα, L = r × p = Iω', note: 'τₑₓₜ = dL/dt', isHighYield: true },
  { id: 'p11_rot2', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'Rotational Motion', title: 'Parallel & Perpendicular Axes', expr: 'I = Iᶜₘ + Md², Iᶻ = Iˣ + Iʸ', note: 'Perp axis: planar lamina only' },
  { id: 'p11_rot3', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'Rotational Motion', title: 'Pure Rolling Condition', expr: 'vᶜₘ = ωR, aᶜₘ = αR', note: 'Total K = ½mv²(1 + k²/R²)' },
  { id: 'p11_rot4', subject: 'PHYSICS', classLevel: '11', examLevel: 'ADVANCED', chapter: 'Rotational Motion', title: 'Acceleration on Incline (Rolling)', expr: 'a = g sinθ / (1 + I/MR²)', note: 'Sphere fastest, ring slowest' },
  { id: 'p11_rot5', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'Rotational Motion', title: 'Standard Moments of Inertia', expr: 'Ring: MR², Disc: ½MR², Sphere: ⅖MR², Shell: ⅔MR²', note: 'Rod(mid): ML²/12, (end): ML²/3' },

  { id: 'p11_grav1', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'Gravitation', title: 'Gravitational Force & Potential', expr: 'F = Gm₁m₂/r², V = −GM/r', note: 'g = GM/R² at surface' },
  { id: 'p11_grav2', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'Gravitation', title: 'Variation of g', expr: 'gₕ ≈ g(1−2h/R), gᵈ = g(1−d/R)', note: 'h ≪ R for height formula' },
  { id: 'p11_grav3', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'Gravitation', title: 'Orbital & Escape Velocity', expr: 'vₒ = √(GM/r), vₑ = √(2GM/R) = √2·vₒ', note: 'vₑ ≈ 11.2 km/s on Earth', isHighYield: true },
  { id: 'p11_grav4', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'Gravitation', title: 'Kepler’s Third Law', expr: 'T² = (4π²/GM) a³ ⇒ T² ∝ a³', note: 'a = semi-major axis' },
  { id: 'p11_grav5', subject: 'PHYSICS', classLevel: '11', examLevel: 'ADVANCED', chapter: 'Gravitation', title: 'Total Energy of Satellite', expr: 'E = −GMm/(2r) = −K = U/2', note: 'Binding energy = GMm/(2r)' },

  { id: 'p11_fl1', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'Solids & Fluid Mechanics', title: 'Young’s Modulus & Elastic Energy', expr: 'Y = (F/A)/(ΔL/L), u = ½·stress·strain', note: 'u = energy per unit volume' },
  { id: 'p11_fl2', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'Solids & Fluid Mechanics', title: 'Bernoulli’s Equation', expr: 'P + ½ρv² + ρgh = constant', note: 'Ideal, incompressible, steady' },
  { id: 'p11_fl3', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'Solids & Fluid Mechanics', title: 'Stokes’ Law & Terminal Velocity', expr: 'F = 6πηrv, vₜ = 2r²(ρ−σ)g / (9η)', note: 'Sphere falling in viscous fluid' },
  { id: 'p11_fl4', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'Solids & Fluid Mechanics', title: 'Excess Pressure & Capillary Rise', expr: 'ΔPᵈʳᵒᵖ = 2T/R, ΔPᵇᵘᵇ = 4T/R, h = 2Tcosθ/(ρgr)', note: 'Soap bubble has 2 surfaces' },
  { id: 'p11_fl5', subject: 'PHYSICS', classLevel: '11', examLevel: 'ADVANCED', chapter: 'Solids & Fluid Mechanics', title: 'Poiseuille’s Flow & Torricelli', expr: 'Q = πPr⁴/(8ηL), vₑ𝒻𝒻ₗᵤₓ = √(2gh)', note: 'Laminar pipe flow rate' },

  { id: 'p11_th1', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'Thermal, KTG & Thermodynamics', title: 'RMS, Average & Most Probable Speed', expr: 'vᵣₘₛ=√(3RT/M), vₐᵥ=√(8RT/πM), vₘₚ=√(2RT/M)', note: 'Ratio 1.73 : 1.60 : 1.41' },
  { id: 'p11_th2', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'Thermal, KTG & Thermodynamics', title: 'First Law & Mayer’s Relation', expr: 'Q = ΔU + W, Cₚ − Cᵥ = R, γ = 1 + 2/f', note: 'ΔU = nCᵥΔT always (ideal gas)' },
  { id: 'p11_th3', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'Thermal, KTG & Thermodynamics', title: 'Adiabatic & Isothermal Work', expr: 'Wᵢₛₒ = nRT ln(V₂/V₁), Wₐ𝒹 = (P₁V₁−P₂V₂)/(γ−1)', note: 'Adiabatic: PVᵞ = const' },
  { id: 'p11_th4', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'Thermal, KTG & Thermodynamics', title: 'Carnot Efficiency & Wien’s Law', expr: 'η = 1 − Tᶜ/Tₕ, λₘT = b', note: 'b ≈ 2.898 × 10⁻³ m·K' },
  { id: 'p11_th5', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'Thermal, KTG & Thermodynamics', title: 'Stefan-Boltzmann & Conduction', expr: 'P = eσAT⁴, dQ/dt = kAΔT / L', note: 'Thermal resistance R = L/(kA)' },
  { id: 'p11_th6', subject: 'PHYSICS', classLevel: '11', examLevel: 'ADVANCED', chapter: 'Thermal, KTG & Thermodynamics', title: 'Polytropic Process Molar Heat', expr: 'C = Cᵥ + R/(1 − x)', note: 'For PVˣ = constant' },

  { id: 'p11_shm1', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'SHM & Waves', title: 'SHM Velocity & Acceleration', expr: 'v = ω√(A²−x²), a = −ω²x', note: 'T = 2π√(m/k), 2π√(l/g)' },
  { id: 'p11_shm2', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'SHM & Waves', title: 'Physical & Torsional Pendulum', expr: 'T = 2π√(I/mgd), Tₜₒᵣ = 2π√(I/C)', note: 'd = pivot to COM distance' },
  { id: 'p11_shm3', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'SHM & Waves', title: 'Wave Speed & Sound Speed', expr: 'vₛₜᵣ = √(T/μ), vₛₒᵤₙ𝒹 = √(γRT/M)', note: 'Laplace correction' },
  { id: 'p11_shm4', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'SHM & Waves', title: 'Standing Waves & Organ Pipes', expr: 'Open: fₙ = nv/2L, Closed: fₙ = (2n−1)v/4L', note: 'Beats = |f₁ − f₂|' },
  { id: 'p11_shm5', subject: 'PHYSICS', classLevel: '11', examLevel: 'MAIN', chapter: 'SHM & Waves', title: 'Doppler Effect in Sound', expr: 'f′ = f (v ± vₒ) / (v ∓ vₛ)', note: 'Approach raises frequency' },
  { id: 'p11_shm6', subject: 'PHYSICS', classLevel: '11', examLevel: 'ADVANCED', chapter: 'SHM & Waves', title: 'Damped Oscillation Amplitude', expr: 'A(t) = A₀ e^(−bt/2m), ω′ = √(k/m − b²/4m²)', note: 'Underdamped case' },

  // =========================================================================
  // PHYSICS — CLASS 12
  // =========================================================================
  { id: 'p12_el1', subject: 'PHYSICS', classLevel: '12', examLevel: 'MAIN', chapter: 'Electrostatics & Capacitance', title: 'Coulomb’s Law & Field', expr: 'F = kq₁q₂/r², E = −dV/dr', note: 'k = 1/(4πε₀) = 9×10⁹', isHighYield: true },
  { id: 'p12_el2', subject: 'PHYSICS', classLevel: '12', examLevel: 'MAIN', chapter: 'Electrostatics & Capacitance', title: 'Gauss’s Law', expr: '∮ E·dA = qₑₙ / ε₀', note: 'Closed Gaussian surface' },
  { id: 'p12_el3', subject: 'PHYSICS', classLevel: '12', examLevel: 'MAIN', chapter: 'Electrostatics & Capacitance', title: 'Electric Dipole Field & Torque', expr: 'Eₐₓ = 2kp/r³, Eₑq = kp/r³, τ = p × E', note: 'U = −p·E' },
  { id: 'p12_el4', subject: 'PHYSICS', classLevel: '12', examLevel: 'MAIN', chapter: 'Electrostatics & Capacitance', title: 'Capacitance & Stored Energy', expr: 'C = Kε₀A/d, U = ½CV² = Q²/(2C)', note: 'Energy density u = ½ε₀E²' },
  { id: 'p12_el5', subject: 'PHYSICS', classLevel: '12', examLevel: 'ADVANCED', chapter: 'Electrostatics & Capacitance', title: 'Self-Energy of Charged Sphere', expr: 'Uₛₕₑₗₗ = kQ²/(2R), Uₛₒₗᵢ𝒹 = 3kQ²/(5R)', note: 'Uniform charge distribution' },
  { id: 'p12_el6', subject: 'PHYSICS', classLevel: '12', examLevel: 'ADVANCED', chapter: 'Electrostatics & Capacitance', title: 'RC Circuit Transient', expr: 'q(t) = q₀(1 − e^(−t/RC))', note: 'Time constant τ = RC' },

  { id: 'p12_cur1', subject: 'PHYSICS', classLevel: '12', examLevel: 'MAIN', chapter: 'Current Electricity', title: 'Drift Velocity & Ohm’s Law', expr: 'I = neAvᵈ, J = σE, R = ρL/A', note: 'μ = vᵈ/E (mobility)' },
  { id: 'p12_cur2', subject: 'PHYSICS', classLevel: '12', examLevel: 'MAIN', chapter: 'Current Electricity', title: 'Power & Temperature Dependence', expr: 'P = I²R = V²/R, Rₜ = R₀(1 + αΔT)', note: 'Max power when R = r' },
  { id: 'p12_cur3', subject: 'PHYSICS', classLevel: '12', examLevel: 'MAIN', chapter: 'Current Electricity', title: 'Wheatstone & Cells Parallel', expr: 'P/Q = R/S, Eₑq = (ΣEᵢ/rᵢ)/(Σ1/rᵢ)', note: 'Kirchhoff: ΣI=0, ΣV=0' },
  { id: 'p12_cur4', subject: 'PHYSICS', classLevel: '12', examLevel: 'ADVANCED', chapter: 'Current Electricity', title: 'Galvanometer Conversion', expr: 'S = IᵍG/(I−Iᵍ), R = V/Iᵍ − G', note: 'Shunt(ammeter), Series(voltmeter)' },

  { id: 'p12_mag1', subject: 'PHYSICS', classLevel: '12', examLevel: 'MAIN', chapter: 'Magnetism & Matter', title: 'Biot-Savart & Wire Field', expr: 'dB = (μ₀/4π) I(dl×r̂)/r², Bʷⁱʳᵉ = μ₀I/(2πr)', note: 'Center of loop: μ₀I/(2R)' },
  { id: 'p12_mag2', subject: 'PHYSICS', classLevel: '12', examLevel: 'MAIN', chapter: 'Magnetism & Matter', title: 'Lorentz Force & Cyclotron Radius', expr: 'F = q(E + v × B), r = mv/(qB)', note: 'T = 2πm/(qB)' },
  { id: 'p12_mag3', subject: 'PHYSICS', classLevel: '12', examLevel: 'MAIN', chapter: 'Magnetism & Matter', title: 'Ampere Law & Solenoid', expr: '∮ B·dl = μ₀Iₑₙ, Bₛₒₗ = μ₀nI', note: 'Toroid: μ₀NI/(2πr)' },
  { id: 'p12_mag4', subject: 'PHYSICS', classLevel: '12', examLevel: 'ADVANCED', chapter: 'Magnetism & Matter', title: 'Helical Pitch & Magnetic Dipole', expr: 'Pitch = vcosθ · (2πm/qB), τ = M × B', note: 'M = NIA' },

  { id: 'p12_emi1', subject: 'PHYSICS', classLevel: '12', examLevel: 'MAIN', chapter: 'EMI, AC & EM Waves', title: 'Faraday’s Law & Motional EMF', expr: 'ε = −dΦ/dt, εₘₒₜ = Bvl', note: 'Rotating rod: ½Bωl²' },
  { id: 'p12_emi2', subject: 'PHYSICS', classLevel: '12', examLevel: 'MAIN', chapter: 'EMI, AC & EM Waves', title: 'LR Circuit & Inductor Energy', expr: 'I(t) = I₀(1−e^(−tR/L)), U = ½LI²', note: 'Time constant τ = L/R' },
  { id: 'p12_emi3', subject: 'PHYSICS', classLevel: '12', examLevel: 'MAIN', chapter: 'EMI, AC & EM Waves', title: 'LCR Impedance & Resonance', expr: 'Z = √[R² + (Xᴸ−Xᶜ)²], ω₀ = 1/√(LC)', note: 'Power factor cosφ = R/Z', isHighYield: true },
  { id: 'p12_emi4', subject: 'PHYSICS', classLevel: '12', examLevel: 'MAIN', chapter: 'EMI, AC & EM Waves', title: 'EM Wave Speed & Poynting Vector', expr: 'c = 1/√(μ₀ε₀) = E₀/B₀, S = (E × B)/μ₀', note: 'Intensity I = ½ε₀cE₀²' },
  { id: 'p12_emi5', subject: 'PHYSICS', classLevel: '12', examLevel: 'ADVANCED', chapter: 'EMI, AC & EM Waves', title: 'Quality Factor & LC Oscillation', expr: 'Q = (1/R)√(L/C) = ω₀L/R', note: 'Energy oscillates at 2ω₀' },

  { id: 'p12_opt1', subject: 'PHYSICS', classLevel: '12', examLevel: 'MAIN', chapter: 'Ray & Wave Optics', title: 'Mirror, Lens & Lens Maker', expr: '1/v+1/u=1/f, 1/f=(μ−1)(1/R₁−1/R₂)', note: 'Lens: 1/v − 1/u = 1/f', isHighYield: true },
  { id: 'p12_opt2', subject: 'PHYSICS', classLevel: '12', examLevel: 'MAIN', chapter: 'Ray & Wave Optics', title: 'Snell’s Law, TIR & Prism', expr: 'μ₁sinθ₁ = μ₂sinθ₂, sinθᶜ = 1/μ, μ = sin[(A+δₘ)/2]/sin(A/2)', note: 'Thin prism: δ = (μ−1)A' },
  { id: 'p12_opt3', subject: 'PHYSICS', classLevel: '12', examLevel: 'MAIN', chapter: 'Ray & Wave Optics', title: 'YDSE Fringe Width & Intensity', expr: 'β = λD/d, I = Iₘₐₓ cos²(φ/2)', note: 'Path diff Δx = d sinθ' },
  { id: 'p12_opt4', subject: 'PHYSICS', classLevel: '12', examLevel: 'MAIN', chapter: 'Ray & Wave Optics', title: 'Single Slit, Malus & Brewster', expr: 'a sinθ = nλ (min), I = I₀cos²θ, tanθᴮ = μ', note: 'Polarization & diffraction' },
  { id: 'p12_opt5', subject: 'PHYSICS', classLevel: '12', examLevel: 'ADVANCED', chapter: 'Ray & Wave Optics', title: 'Thin Film & Slab Shift in YDSE', expr: 'Shift = (μ−1)t·D/d, 2μt cos r = (n+½)λ', note: 'Constructive reflected light' },

  { id: 'p12_mod1', subject: 'PHYSICS', classLevel: '12', examLevel: 'MAIN', chapter: 'Modern Physics & Semiconductors', title: 'Photoelectric Equation', expr: 'Kₘₐₓ = hν − φ = eV₀', note: 'λ = 12400 / E(eV) Å', isHighYield: true },
  { id: 'p12_mod2', subject: 'PHYSICS', classLevel: '12', examLevel: 'MAIN', chapter: 'Modern Physics & Semiconductors', title: 'de Broglie Wavelength', expr: 'λ = h/p = h/√(2mK)', note: 'Electron: 12.27/√V Å' },
  { id: 'p12_mod3', subject: 'PHYSICS', classLevel: '12', examLevel: 'MAIN', chapter: 'Modern Physics & Semiconductors', title: 'Bohr Atom Energy & Radius', expr: 'rₙ = 0.529 n²/Z Å, Eₙ = −13.6 Z²/n² eV', note: '1/λ = RZ²(1/n₁² − 1/n₂²)' },
  { id: 'p12_mod4', subject: 'PHYSICS', classLevel: '12', examLevel: 'MAIN', chapter: 'Modern Physics & Semiconductors', title: 'Radioactive Decay & Half-Life', expr: 'N = N₀ e^(−λt), t₁/₂ = ln2 / λ = 0.693/λ', note: 'Mean life τ = 1/λ' },
  { id: 'p12_mod5', subject: 'PHYSICS', classLevel: '12', examLevel: 'MAIN', chapter: 'Modern Physics & Semiconductors', title: 'Nuclear Radius & Q-Value', expr: 'R = R₀A¹/³, Q = (Δm) × 931.5 MeV', note: 'R₀ ≈ 1.2 fm' },
  { id: 'p12_mod6', subject: 'PHYSICS', classLevel: '12', examLevel: 'ADVANCED', chapter: 'Modern Physics & Semiconductors', title: 'Bragg’s & Moseley’s Law', expr: '2d sinθ = nλ, √ν = a(Z − b)', note: 'X-ray diffraction & spectra' },
  { id: 'p12_mod7', subject: 'PHYSICS', classLevel: '12', examLevel: 'MAIN', chapter: 'Modern Physics & Semiconductors', title: 'Boolean & Transistor Basics', expr: 'Iᴱ = Iᴮ + Iᶜ, β = ΔIᶜ/ΔIᴮ, De Morgan: (A·B)′=A′+B′', note: 'Logic gates & diodes' },

  // =========================================================================
  // CHEMISTRY — CLASS 11
  // =========================================================================
  { id: 'c11_mol1', subject: 'CHEMISTRY', classLevel: '11', examLevel: 'MAIN', chapter: 'Mole Concept & Stoichiometry', title: 'Molarity, Molality & Dilution', expr: 'M = n/V(L), m = n/W(kg), M₁V₁ = M₂V₂', note: '1000M/(1000d − MMₛ) = m' },
  { id: 'c11_mol2', subject: 'CHEMISTRY', classLevel: '11', examLevel: 'MAIN', chapter: 'Mole Concept & Stoichiometry', title: 'Ideal & Real Gas Equation', expr: 'PV = nRT, (P + an²/V²)(V − nb) = nRT', note: 'van der Waals equation', isHighYield: true },
  { id: 'c11_mol3', subject: 'CHEMISTRY', classLevel: '11', examLevel: 'MAIN', chapter: 'Mole Concept & Stoichiometry', title: 'Equivalents & Normality', expr: 'N = M × n-factor, N₁V₁ = N₂V₂', note: 'Redox titration rule' },
  { id: 'c11_mol4', subject: 'CHEMISTRY', classLevel: '11', examLevel: 'ADVANCED', chapter: 'Mole Concept & Stoichiometry', title: 'Compressibility & Boyle Temp', expr: 'Z = PVₘ/RT, Tᴮ = a/(Rb), Tᶜ = 8a/(27Rb)', note: 'Z<1 attractive, Z>1 repulsive' },

  { id: 'c11_atm1', subject: 'CHEMISTRY', classLevel: '11', examLevel: 'MAIN', chapter: 'Atomic Structure & Bonding', title: 'Heisenberg Uncertainty Principle', expr: 'Δx · Δp ≥ h / (4π)', note: 'm·Δx·Δv ≥ h/(4π)' },
  { id: 'c11_atm2', subject: 'CHEMISTRY', classLevel: '11', examLevel: 'MAIN', chapter: 'Atomic Structure & Bonding', title: 'Angular Momentum & Nodes', expr: 'L = √[l(l+1)] ħ, Radial = n−l−1, Ang = l', note: 'Total nodes = n − 1' },
  { id: 'c11_atm3', subject: 'CHEMISTRY', classLevel: '11', examLevel: 'MAIN', chapter: 'Atomic Structure & Bonding', title: 'Bond Order & Dipole Moment', expr: 'BO = ½(Nᵇ − Nₐ), μ = q × d', note: 'Fajan rule: small cation, big anion' },
  { id: 'c11_atm4', subject: 'CHEMISTRY', classLevel: '11', examLevel: 'ADVANCED', chapter: 'Atomic Structure & Bonding', title: 'Radial Probability & ψ²', expr: '4πr²ψ²dr, Formal Charge = V − L − ½B', note: 'Max at r = a₀ for 1s' },

  { id: 'c11_th1', subject: 'CHEMISTRY', classLevel: '11', examLevel: 'MAIN', chapter: 'Thermodynamics & Thermochemistry', title: 'Gibbs Free Energy', expr: 'ΔG = ΔH − TΔS = ΔG° + RT lnQ', note: 'ΔG < 0 spontaneous', isHighYield: true },
  { id: 'c11_th2', subject: 'CHEMISTRY', classLevel: '11', examLevel: 'MAIN', chapter: 'Thermodynamics & Thermochemistry', title: 'Enthalpy–Internal Energy', expr: 'ΔH = ΔU + ΔnᵍRT', note: 'Hess’s law: ΔHᵣₓₙ = ΣBEᵣ − ΣBEₚ' },
  { id: 'c11_th3', subject: 'CHEMISTRY', classLevel: '11', examLevel: 'MAIN', chapter: 'Thermodynamics & Thermochemistry', title: 'Kirchhoff & Entropy Change', expr: 'ΔS = nCᵥ ln(T₂/T₁) + nR ln(V₂/V₁)', note: 'ΔH₂−ΔH₁ = ΔCₚ(T₂−T₁)' },
  { id: 'c11_th4', subject: 'CHEMISTRY', classLevel: '11', examLevel: 'MAIN', chapter: 'Thermodynamics & Thermochemistry', title: 'Equilibrium Constant & ΔG°', expr: 'ΔG° = −RT lnK = −2.303 RT logK', note: 'Spontaneous when K > 1', isHighYield: true },

  { id: 'c11_eq1', subject: 'CHEMISTRY', classLevel: '11', examLevel: 'MAIN', chapter: 'Chemical & Ionic Equilibrium', title: 'Kp & Kc Relation', expr: 'Kₚ = Kᶜ(RT)^(Δnᵍ)', note: 'Only gaseous species in Δnᵍ' },
  { id: 'c11_eq2', subject: 'CHEMISTRY', classLevel: '11', examLevel: 'MAIN', chapter: 'Chemical & Ionic Equilibrium', title: 'pH, pOH & Weak Acid', expr: 'pH = −log[H⁺], [H⁺] = √(KₐC), pH+pOH = 14', note: 'At 298 K (Kʷ = 10⁻¹⁴)', isHighYield: true },
  { id: 'c11_eq3', subject: 'CHEMISTRY', classLevel: '11', examLevel: 'MAIN', chapter: 'Chemical & Ionic Equilibrium', title: 'Henderson-Hasselbalch (Buffer)', expr: 'pH = pKₐ + log([Salt]/[Acid])', note: 'Max capacity when [Salt]=[Acid]' },
  { id: 'c11_eq4', subject: 'CHEMISTRY', classLevel: '11', examLevel: 'MAIN', chapter: 'Chemical & Ionic Equilibrium', title: 'Solubility Product (Ksp)', expr: 'Kₛₚ = xˣ·yʸ·S^(x+y)', note: 'For AₓBᵧ type salt' },
  { id: 'c11_eq5', subject: 'CHEMISTRY', classLevel: '11', examLevel: 'ADVANCED', chapter: 'Chemical & Ionic Equilibrium', title: 'Salt Hydrolysis (Weak+Weak)', expr: 'pH = 7 + ½(pKₐ − pKᵇ)', note: 'Independent of concentration' },
  { id: 'c11_eq6', subject: 'CHEMISTRY', classLevel: '11', examLevel: 'ADVANCED', chapter: 'Chemical & Ionic Equilibrium', title: 'van’t Hoff Equation', expr: 'ln(K₂/K₁) = −(ΔH°/R)(1/T₂ − 1/T₁)', note: 'T dependence of equilibrium' },

  { id: 'c11_goc1', subject: 'CHEMISTRY', classLevel: '11', examLevel: 'MAIN', chapter: 'GOC, Hydrocarbons & Periodic', title: 'Hückel Aromaticity Rule', expr: '(4n + 2) π electrons', note: 'Cyclic, planar, conjugated' },
  { id: 'c11_goc2', subject: 'CHEMISTRY', classLevel: '11', examLevel: 'MAIN', chapter: 'GOC, Hydrocarbons & Periodic', title: 'Acidity & Stability Order', expr: '−NO₂ > −CN > −COOH > −X > −OR > −R', note: 'EWG↑ acidity, EDG↑ basicity' },
  { id: 'c11_goc3', subject: 'CHEMISTRY', classLevel: '11', examLevel: 'MAIN', chapter: 'GOC, Hydrocarbons & Periodic', title: 'Optical Isomers & DU Formula', expr: 'DU = C + 1 − (H + X − N)/2', note: 'Meso reduces count below 2ⁿ' },
  { id: 'c11_goc4', subject: 'CHEMISTRY', classLevel: '11', examLevel: 'ADVANCED', chapter: 'GOC, Hydrocarbons & Periodic', title: 'Carbocation Stability & Rearrangement', expr: '3° > Allyl/Benzyl > 2° > 1° > CH₃⁺', note: 'Hyperconj: α-H count decides' },
  { id: 'c11_goc5', subject: 'CHEMISTRY', classLevel: '11', examLevel: 'ADVANCED', chapter: 'GOC, Hydrocarbons & Periodic', title: 'Markownikoff vs Anti-Markownikoff', expr: 'HBr + Peroxide → Free Radical (Anti)', note: 'Only HBr shows peroxide effect' },

  // =========================================================================
  // CHEMISTRY — CLASS 12
  // =========================================================================
  { id: 'c12_sol1', subject: 'CHEMISTRY', classLevel: '12', examLevel: 'MAIN', chapter: 'Solutions & Colligative Properties', title: 'Raoult’s Law & Henry’s Law', expr: 'P = P°₁X₁ + P°₂X₂, p = Kₕ·x', note: 'Positive dev: ΔH > 0, ΔV > 0' },
  { id: 'c12_sol2', subject: 'CHEMISTRY', classLevel: '12', examLevel: 'MAIN', chapter: 'Solutions & Colligative Properties', title: 'Colligative Properties (with i)', expr: 'ΔTᵇ = iKᵇm, ΔTᶠ = iKᶠm, π = iCRT', note: 'i = 1 + α(n−1) for dissociation', isHighYield: true },
  { id: 'c12_sol3', subject: 'CHEMISTRY', classLevel: '12', examLevel: 'ADVANCED', chapter: 'Solutions & Colligative Properties', title: 'Relative Lowering of VP', expr: '(P° − P)/P° = i·n₂ / (n₁ + i·n₂)', note: 'Association: i = 1 − α(1 − 1/n)' },

  { id: 'c12_ec1', subject: 'CHEMISTRY', classLevel: '12', examLevel: 'MAIN', chapter: 'Electrochemistry', title: 'Nernst Equation (298 K)', expr: 'E = E° − (0.0591/n) log Q', note: 'At eq: E° = (0.0591/n) log K', isHighYield: true },
  { id: 'c12_ec2', subject: 'CHEMISTRY', classLevel: '12', examLevel: 'MAIN', chapter: 'Electrochemistry', title: 'Kohlrausch & Molar Conductivity', expr: 'Λₘ = κ × 1000 / M, Λ° = λ°₊ + λ°₋', note: 'Λₘ = Λ°ₘ − A√C (strong)' },
  { id: 'c12_ec3', subject: 'CHEMISTRY', classLevel: '12', examLevel: 'MAIN', chapter: 'Electrochemistry', title: 'Faraday’s Laws of Electrolysis', expr: 'w = (E × I × t) / 96500 = ZIt', note: 'ΔG° = −nFE°cell' },

  { id: 'c12_kin1', subject: 'CHEMISTRY', classLevel: '12', examLevel: 'MAIN', chapter: 'Chemical Kinetics', title: 'First Order Kinetics', expr: 'k = (2.303/t) log(A₀/A), t₁/₂ = 0.693/k', note: 't₁/₂ independent of A₀', isHighYield: true },
  { id: 'c12_kin2', subject: 'CHEMISTRY', classLevel: '12', examLevel: 'MAIN', chapter: 'Chemical Kinetics', title: 'Zero & Second Order Half-Life', expr: '0th: t₁/₂ = A₀/(2k), 2nd: t₁/₂ = 1/(kA₀)', note: 'General: t₁/₂ ∝ A₀^(1−n)' },
  { id: 'c12_kin3', subject: 'CHEMISTRY', classLevel: '12', examLevel: 'MAIN', chapter: 'Chemical Kinetics', title: 'Arrhenius Equation', expr: 'k = A e^(−Eₐ/RT), ln(k₂/k₁) = (Eₐ/R)(1/T₁−1/T₂)', note: 'Slope of ln k vs 1/T = −Eₐ/R' },
  { id: 'c12_kin4', subject: 'CHEMISTRY', classLevel: '12', examLevel: 'ADVANCED', chapter: 'Chemical Kinetics', title: 'Parallel & Sequential Reactions', expr: 'kₑ𝒻𝒻 = k₁ + k₂, tₘₐₓ = ln(k₂/k₁)/(k₂−k₁)', note: 'For A → B → C intermediate peak' },

  { id: 'c12_ino1', subject: 'CHEMISTRY', classLevel: '12', examLevel: 'MAIN', chapter: 'Coordination & d/f Block', title: 'Spin-Only Magnetic Moment', expr: 'μ = √[n(n+2)] BM', note: 'n = unpaired electrons' },
  { id: 'c12_ino2', subject: 'CHEMISTRY', classLevel: '12', examLevel: 'MAIN', chapter: 'Coordination & d/f Block', title: 'CFSE (Octahedral & Tetrahedral)', expr: 'CFSEₒ = (−0.4t₂ᵍ + 0.6eᵍ)Δ₀, Δₜ ≈ (4/9)Δ₀', note: 'Add n·P pairing energy' },
  { id: 'c12_ino3', subject: 'CHEMISTRY', classLevel: '12', examLevel: 'ADVANCED', chapter: 'Coordination & d/f Block', title: 'Effective Atomic Number (EAN)', expr: 'EAN = Z − ON + 2 × CN', note: 'Stable carbonyls follow 18e⁻ rule' },

  { id: 'c12_org1', subject: 'CHEMISTRY', classLevel: '12', examLevel: 'MAIN', chapter: 'Organic Reactions & Tests', title: 'SN1 vs SN2 Rate Law', expr: 'SN1: k[RX] (3°>2°>1°), SN2: k[RX][Nu⁻] (1°>2°>3°)', note: 'SN2 gives Walden inversion' },
  { id: 'c12_org2', subject: 'CHEMISTRY', classLevel: '12', examLevel: 'MAIN', chapter: 'Organic Reactions & Tests', title: 'Aldol vs Cannizzaro', expr: 'α-H → Aldol, No α-H → Cannizzaro (disprop.)', note: 'Key carbonyl distinction' },
  { id: 'c12_org3', subject: 'CHEMISTRY', classLevel: '12', examLevel: 'MAIN', chapter: 'Organic Reactions & Tests', title: 'Tollens, Fehling & Iodoform', expr: 'Iodoform: CH₃CO− / CH₃CH(OH)− → CHI₃↓', note: 'Yellow ppt test' },
  { id: 'c12_org4', subject: 'CHEMISTRY', classLevel: '12', examLevel: 'ADVANCED', chapter: 'Organic Reactions & Tests', title: 'Named C–C / N Reactions', expr: 'Reimer-Tiemann: Salicylaldehyde, Hoffmann: −1C Amine', note: 'Kolbe, Sandmeyer, Gabriel' },

  // =========================================================================
  // MATHEMATICS — CLASS 11
  // =========================================================================
  { id: 'm11_q1', subject: 'MATHS', classLevel: '11', examLevel: 'MAIN', chapter: 'Quadratics, Complex & Binomial', title: 'Quadratic Roots & Vieta', expr: 'α+β = −b/a, αβ = c/a, D = b²−4ac', note: 'x = [−b ± √D]/(2a)', isHighYield: true },
  { id: 'm11_q2', subject: 'MATHS', classLevel: '11', examLevel: 'MAIN', chapter: 'Quadratics, Complex & Binomial', title: 'Euler & De Moivre Theorem', expr: 'eⁱθ = cosθ + i sinθ, (cosθ+i sinθ)ⁿ = cos nθ+i sin nθ', note: 'eⁱπ + 1 = 0', isHighYield: true },
  { id: 'm11_q3', subject: 'MATHS', classLevel: '11', examLevel: 'MAIN', chapter: 'Quadratics, Complex & Binomial', title: 'Cube Roots of Unity', expr: '1 + ω + ω² = 0, ω³ = 1', note: 'ω = (−1 + i√3)/2' },
  { id: 'm11_q4', subject: 'MATHS', classLevel: '11', examLevel: 'MAIN', chapter: 'Quadratics, Complex & Binomial', title: 'Binomial General Term', expr: 'Tᵣ₊₁ = ⁿCᵣ xⁿ⁻ʳ yʳ, ΣⁿCᵣ = 2ⁿ', note: 'Σ(−1)ʳ ⁿCᵣ = 0' },
  { id: 'm11_q5', subject: 'MATHS', classLevel: '11', examLevel: 'ADVANCED', chapter: 'Quadratics, Complex & Binomial', title: 'Complex Rotation & Section', expr: '(z₃−z₁)/(z₂−z₁) = |r₃₁/r₂₁| eⁱθ', note: 'Coni’s theorem for geometry' },
  { id: 'm11_q6', subject: 'MATHS', classLevel: '11', examLevel: 'ADVANCED', chapter: 'Quadratics, Complex & Binomial', title: 'Vandermonde Identity', expr: 'Σ ᵐCᵣ · ⁿCₖ₋ᵣ = ᵐ⁺ⁿCₖ', note: 'Used in Adv binomial sums' },

  { id: 'm11_ss1', subject: 'MATHS', classLevel: '11', examLevel: 'MAIN', chapter: 'Series, P&C & Trigonometry', title: 'AP, GP & AM–GM–HM', expr: 'Sₙ(GP) = a(rⁿ−1)/(r−1), AM ≥ GM ≥ HM', note: 'Infinite GP: a/(1−r), |r|<1', isHighYield: true },
  { id: 'm11_ss2', subject: 'MATHS', classLevel: '11', examLevel: 'MAIN', chapter: 'Series, P&C & Trigonometry', title: 'Sum of Squares & Cubes', expr: 'Σn² = n(n+1)(2n+1)/6, Σn³ = [n(n+1)/2]²', note: 'Telescoping method for Adv' },
  { id: 'm11_ss3', subject: 'MATHS', classLevel: '11', examLevel: 'MAIN', chapter: 'Series, P&C & Trigonometry', title: 'P&C Core & Derangement', expr: 'ⁿCᵣ + ⁿCᵣ₋₁ = ⁿ⁺¹Cᵣ, Dₙ = n!(1−1/1!+1/2!−...)', note: 'Beggar method: ⁿ⁺ʳ⁻¹Cᵣ₋₁' },
  { id: 'm11_ss4', subject: 'MATHS', classLevel: '11', examLevel: 'MAIN', chapter: 'Series, P&C & Trigonometry', title: 'Double & Triple Angle Trig', expr: 'sin2θ = 2sinθcosθ, cos2θ = 1−2sin²θ, sin3θ = 3sinθ−4sin³θ', note: 'sin²θ + cos²θ = 1' },
  { id: 'm11_ss5', subject: 'MATHS', classLevel: '11', examLevel: 'ADVANCED', chapter: 'Series, P&C & Trigonometry', title: 'Product of Sines & Trig Series', expr: 'sinθ sin(60°−θ) sin(60°+θ) = ¼ sin3θ', note: 'cos product = ¼ cos3θ' },

  { id: 'm11_co1', subject: 'MATHS', classLevel: '11', examLevel: 'MAIN', chapter: 'Coordinate Geometry & Conics', title: 'Line Distance & Angle', expr: 'd = |Ax₁+By₁+C|/√(A²+B²), tanθ = |(m₁−m₂)/(1+m₁m₂)|', note: 'Family: L₁ + λL₂ = 0' },
  { id: 'm11_co2', subject: 'MATHS', classLevel: '11', examLevel: 'MAIN', chapter: 'Coordinate Geometry & Conics', title: 'Circle & Tangent Condition', expr: 'x²+y²+2gx+2fy+c=0, r = √(g²+f²−c)', note: 'Tangent: |c| = r√(1+m²)' },
  { id: 'm11_co3', subject: 'MATHS', classLevel: '11', examLevel: 'MAIN', chapter: 'Coordinate Geometry & Conics', title: 'Parabola Standard (y² = 4ax)', expr: 'Tangent: y = mx + a/m, Normal: y = mx − 2am − am³', note: 'Focus (a,0), LR = 4a' },
  { id: 'm11_co4', subject: 'MATHS', classLevel: '11', examLevel: 'MAIN', chapter: 'Coordinate Geometry & Conics', title: 'Ellipse & Hyperbola Eccentricity', expr: 'E: e = √(1−b²/a²), H: e = √(1+b²/a²)', note: 'LR = 2b²/a for both' },
  { id: 'm11_co5', subject: 'MATHS', classLevel: '11', examLevel: 'ADVANCED', chapter: 'Coordinate Geometry & Conics', title: 'Director Circle & Radical Axis', expr: 'E: x²+y² = a²+b², H: x²+y² = a²−b², S₁−S₂ = 0', note: 'Locus of ⊥ tangents' },

  // =========================================================================
  // MATHEMATICS — CLASS 12
  // =========================================================================
  { id: 'm12_mat1', subject: 'MATHS', classLevel: '12', examLevel: 'MAIN', chapter: 'Matrices, Determinants & ITF', title: 'Inverse & Adjoint Identities', expr: 'A·adj(A) = |A|I, |adj A| = |A|ⁿ⁻¹', note: '|adj(adj A)| = |A|^(n−1)²', isHighYield: true },
  { id: 'm12_mat2', subject: 'MATHS', classLevel: '12', examLevel: 'MAIN', chapter: 'Matrices, Determinants & ITF', title: 'ITF Core Identities', expr: 'sin⁻¹x+cos⁻¹x = π/2, tan⁻¹x+tan⁻¹y = tan⁻¹[(x+y)/(1−xy)]', note: 'Check xy < 1 condition' },
  { id: 'm12_mat3', subject: 'MATHS', classLevel: '12', examLevel: 'ADVANCED', chapter: 'Matrices, Determinants & ITF', title: 'Cayley-Hamilton Theorem', expr: 'det(A − λI) = 0 ⇒ p(A) = O', note: 'Fast Aⁿ & A⁻¹ computation' },

  { id: 'm12_cal1', subject: 'MATHS', classLevel: '12', examLevel: 'MAIN', chapter: 'Limits, Differentiation & AOD', title: 'Standard Limits', expr: 'lim (sinx/x)=1, lim (eˣ−1)/x=1, lim (1+x)^(1/x)=e', note: 'L’Hôpital for 0/0, ∞/∞', isHighYield: true },
  { id: 'm12_cal2', subject: 'MATHS', classLevel: '12', examLevel: 'MAIN', chapter: 'Limits, Differentiation & AOD', title: '1∞ Indeterminate Form', expr: 'lim f(x)^g(x) = e^(lim g(x)[f(x)−1])', note: 'Super common in JEE Main' },
  { id: 'm12_cal3', subject: 'MATHS', classLevel: '12', examLevel: 'MAIN', chapter: 'Limits, Differentiation & AOD', title: 'Mean Value Theorems', expr: 'LMVT: f′(c) = [f(b)−f(a)]/(b−a)', note: 'Rolle: f(a)=f(b) ⇒ f′(c)=0' },
  { id: 'm12_cal4', subject: 'MATHS', classLevel: '12', examLevel: 'ADVANCED', chapter: 'Limits, Differentiation & AOD', title: 'Maclaurin Series Expansions', expr: 'sinx=x−x³/6, cosx=1−x²/2, eˣ=1+x+x²/2, ln(1+x)=x−x²/2', note: 'Essential for hard limits' },

  { id: 'm12_int1', subject: 'MATHS', classLevel: '12', examLevel: 'MAIN', chapter: 'Integration & Differential Eq.', title: 'King’s & Queen’s Property', expr: '∫ₐᵇ f(x)dx = ∫ₐᵇ f(a+b−x)dx', note: 'Most powerful definite rule', isHighYield: true },
  { id: 'm12_int2', subject: 'MATHS', classLevel: '12', examLevel: 'MAIN', chapter: 'Integration & Differential Eq.', title: 'Special Integrals & By Parts', expr: '∫ eˣ[f(x)+f′(x)]dx = eˣf(x)+C', note: '∫ u·dv = uv − ∫ v·du' },
  { id: 'm12_int3', subject: 'MATHS', classLevel: '12', examLevel: 'MAIN', chapter: 'Integration & Differential Eq.', title: 'Linear Differential Equation', expr: 'IF = e^(∫P dx), y·IF = ∫Q·IF dx', note: 'For dy/dx + Py = Q' },
  { id: 'm12_int4', subject: 'MATHS', classLevel: '12', examLevel: 'ADVANCED', chapter: 'Integration & Differential Eq.', title: 'Newton-Leibniz Rule', expr: 'd/dx ∫ₐ₍ₓ₎ᵇ₍ₓ₎ f(t)dt = f(b)b′ − f(a)a′', note: 'Differentiating under integral' },
  { id: 'm12_int5', subject: 'MATHS', classLevel: '12', examLevel: 'ADVANCED', chapter: 'Integration & Differential Eq.', title: 'Walli’s Reduction Formula', expr: '∫₀^(π/2) sinⁿx dx = [(n−1)(n−3)...]/[n(n−2)...] · k', note: 'k = π/2 if n even, else 1' },

  { id: 'm12_v3d1', subject: 'MATHS', classLevel: '12', examLevel: 'MAIN', chapter: 'Vectors, 3D & Probability', title: 'Scalar Triple & Lagrange Identity', expr: '[a b c] = a·(b×c), |a×b|² = |a|²|b|² − (a·b)²', note: 'Coplanar iff [a b c] = 0' },
  { id: 'm12_v3d2', subject: 'MATHS', classLevel: '12', examLevel: 'MAIN', chapter: 'Vectors, 3D & Probability', title: 'Shortest Distance (Skew Lines)', expr: 'd = |(a₂−a₁)·(b₁×b₂)| / |b₁×b₂|', note: 'Parallel: |(a₂−a₁)×b| / |b|' },
  { id: 'm12_v3d3', subject: 'MATHS', classLevel: '12', examLevel: 'MAIN', chapter: 'Vectors, 3D & Probability', title: 'Bayes’ Theorem & Variance', expr: 'P(Eᵢ|A) = P(Eᵢ)P(A|Eᵢ) / ΣP(Eⱼ)P(A|Eⱼ)', note: 'Var = E(X²) − [E(X)]²', isHighYield: true },
  { id: 'm12_v3d4', subject: 'MATHS', classLevel: '12', examLevel: 'ADVANCED', chapter: 'Vectors, 3D & Probability', title: 'Vector Triple Product (BAC-CAB)', expr: 'a × (b × c) = b(a·c) − c(a·b)', note: 'Non-associative product' },
  { id: 'm12_v3d5', subject: 'MATHS', classLevel: '12', examLevel: 'MAIN', chapter: 'Vectors, 3D & Probability', title: 'Plane & Point Distance', expr: 'd = |r·n − d| / |n|, cosθ = |n₁·n₂| / (|n₁||n₂|)', note: 'Line-plane angle uses sinθ' },
];

export const HIGH_YIELD_FORMULAS: JeeFormula[] = JEE_FORMULAS.filter((f) => f.isHighYield);
