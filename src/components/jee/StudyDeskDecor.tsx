import React from 'react';

interface FloatingGlyph {
  text: string;
  top: string;
  left?: string;
  right?: string;
  size: string;
  rotate: number;
  color: string;
  opacity: number;
  anim: 'slow' | 'mid' | 'none';
  delay?: string;
}

const GLYPHS: FloatingGlyph[] = [
  // Left & upper-left
  { text: '∫', top: '5%', left: '1.5%', size: '26px', rotate: -14, color: '#2563EB', opacity: 0.16, anim: 'slow' },
  { text: 'F = ma', top: '12%', left: '6%', size: '11px', rotate: -6, color: '#4F46E5', opacity: 0.14, anim: 'mid', delay: '0.6s' },
  { text: 'K = ½mv²', top: '20%', left: '2.5%', size: '10px', rotate: 8, color: '#0284C7', opacity: 0.13, anim: 'none' },
  { text: 'Δ', top: '27%', left: '1%', size: '22px', rotate: 14, color: '#0D9488', opacity: 0.16, anim: 'slow', delay: '1.2s' },
  { text: 'pH = -log[H⁺]', top: '34%', left: '3%', size: '10px', rotate: 5, color: '#059669', opacity: 0.13, anim: 'none' },
  { text: 'τ = r × F', top: '41%', left: '6%', size: '10px', rotate: -7, color: '#D97706', opacity: 0.13, anim: 'mid', delay: '0.8s' },
  { text: 'λ', top: '47%', left: '1.5%', size: '24px', rotate: -10, color: '#7C3AED', opacity: 0.15, anim: 'mid', delay: '0.4s' },
  { text: 'θ', top: '55%', left: '4.5%', size: '20px', rotate: 11, color: '#D97706', opacity: 0.15, anim: 'slow', delay: '1.8s' },
  { text: 'Q = mcΔT', top: '61%', left: '1.5%', size: '10px', rotate: 6, color: '#E11D48', opacity: 0.13, anim: 'none' },
  { text: 'v² = u² + 2as', top: '67%', left: '2.5%', size: '10px', rotate: -4, color: '#2563EB', opacity: 0.13, anim: 'none' },
  { text: 'Σ', top: '74%', left: '2%', size: '25px', rotate: -8, color: '#E11D48', opacity: 0.14, anim: 'mid', delay: '1.0s' },
  { text: 'nCr', top: '80%', left: '6%', size: '11px', rotate: 9, color: '#7C3AED', opacity: 0.13, anim: 'none' },
  { text: 'π', top: '86%', left: '1.8%', size: '26px', rotate: 12, color: '#0284C7', opacity: 0.16, anim: 'slow', delay: '2.2s' },
  { text: 'α + β = -b/a', top: '93%', left: '5%', size: '10px', rotate: -5, color: '#7C3AED', opacity: 0.13, anim: 'none' },

  // Center ambient layer
  { text: '∞', top: '9%', left: '36%', size: '22px', rotate: 8, color: '#0D9488', opacity: 0.11, anim: 'slow', delay: '0.9s' },
  { text: 'î · ĵ · k̂', top: '17%', left: '52%', size: '11px', rotate: -5, color: '#2563EB', opacity: 0.11, anim: 'none' },
  { text: 'ω', top: '26%', left: '60%', size: '20px', rotate: -11, color: '#4F46E5', opacity: 0.11, anim: 'mid', delay: '1.5s' },
  { text: 'lim sinx/x = 1', top: '36%', left: '32%', size: '10px', rotate: 3, color: '#059669', opacity: 0.09, anim: 'none' },
  { text: 'eⁱπ + 1 = 0', top: '44%', left: '48%', size: '11px', rotate: -3, color: '#7C3AED', opacity: 0.10, anim: 'none' },
  { text: 'ε₀', top: '53%', left: '38%', size: '18px', rotate: 9, color: '#0284C7', opacity: 0.10, anim: 'slow', delay: '1.1s' },
  { text: '∇', top: '62%', left: '44%', size: '20px', rotate: 16, color: '#2563EB', opacity: 0.11, anim: 'slow', delay: '0.3s' },
  { text: '∂y/∂x', top: '71%', left: '35%', size: '11px', rotate: -6, color: '#E11D48', opacity: 0.10, anim: 'none' },
  { text: 'σ', top: '79%', left: '53%', size: '20px', rotate: -9, color: '#D97706', opacity: 0.11, anim: 'mid', delay: '2.0s' },
  { text: '∏', top: '87%', left: '60%', size: '20px', rotate: 5, color: '#0D9488', opacity: 0.10, anim: 'none' },
  { text: 'ψ', top: '92%', left: '40%', size: '22px', rotate: 7, color: '#E11D48', opacity: 0.11, anim: 'slow', delay: '1.1s' },

  // Right & edge-balance layer
  { text: 'E = mc²', top: '5%', right: '3%', size: '12px', rotate: 7, color: '#2563EB', opacity: 0.17, anim: 'mid', delay: '0.2s' },
  { text: 'π', top: '12%', right: '1.5%', size: '27px', rotate: 14, color: '#7C3AED', opacity: 0.17, anim: 'slow', delay: '1.3s' },
  { text: 'E = hν', top: '18%', right: '6%', size: '10.5px', rotate: -8, color: '#D97706', opacity: 0.15, anim: 'none' },
  { text: 'PV = nRT', top: '24%', right: '2.5%', size: '10.5px', rotate: -6, color: '#059669', opacity: 0.15, anim: 'none' },
  { text: 'Ω', top: '31%', right: '1.5%', size: '23px', rotate: -10, color: '#D97706', opacity: 0.16, anim: 'slow', delay: '0.7s' },
  { text: 'ΔG = ΔH − TΔS', top: '39%', right: '2%', size: '10px', rotate: 4, color: '#0D9488', opacity: 0.14, anim: 'none' },
  { text: 'ρ', top: '45%', right: '6%', size: '20px', rotate: 12, color: '#E11D48', opacity: 0.14, anim: 'slow', delay: '0.9s' },
  { text: '∫ eˣ dx', top: '51%', right: '1.5%', size: '12px', rotate: -9, color: '#4F46E5', opacity: 0.15, anim: 'mid', delay: '1.6s' },
  { text: 'Φ', top: '59%', right: '3%', size: '23px', rotate: 11, color: '#E11D48', opacity: 0.15, anim: 'slow', delay: '0.5s' },
  { text: 'B = μ₀I/2πr', top: '65%', right: '1.5%', size: '10px', rotate: -5, color: '#0284C7', opacity: 0.14, anim: 'none' },
  { text: 'λ = h/p', top: '71%', right: '5%', size: '11px', rotate: 6, color: '#0284C7', opacity: 0.15, anim: 'none' },
  { text: 'ħ', top: '78%', right: '3.5%', size: '25px', rotate: -12, color: '#7C3AED', opacity: 0.16, anim: 'mid', delay: '1.9s' },
  { text: 'μ', top: '86%', right: '1.8%', size: '22px', rotate: 9, color: '#0D9488', opacity: 0.16, anim: 'slow', delay: '0.8s' },
  { text: 'det(A)', top: '91%', right: '8%', size: '10.5px', rotate: 7, color: '#4F46E5', opacity: 0.13, anim: 'none' },
  { text: '√(a² + b²)', top: '95%', right: '3%', size: '10.5px', rotate: -4, color: '#2563EB', opacity: 0.14, anim: 'none' },
];

const SPARKLES: { top: string; left?: string; right?: string; size: number; color: string; delay: string }[] = [
  { top: '4%', left: '14%', size: 13, color: '#F59E0B', delay: '0s' },
  { top: '8%', left: '46%', size: 9, color: '#0D9488', delay: '1.2s' },
  { top: '11%', right: '14%', size: 14, color: '#7C3AED', delay: '0.9s' },
  { top: '16%', left: '26%', size: 10, color: '#E11D48', delay: '1.4s' },
  { top: '21%', right: '9%', size: 12, color: '#2563EB', delay: '0.4s' },
  { top: '29%', left: '10%', size: 10, color: '#F59E0B', delay: '1.9s' },
  { top: '33%', right: '19%', size: 11, color: '#E11D48', delay: '1.8s' },
  { top: '38%', left: '20%', size: 12, color: '#0D9488', delay: '1.1s' },
  { top: '43%', right: '5%', size: 10, color: '#7C3AED', delay: '0.6s' },
  { top: '49%', right: '11%', size: 13, color: '#0D9488', delay: '0.2s' },
  { top: '54%', left: '12%', size: 11, color: '#4F46E5', delay: '2.1s' },
  { top: '60%', right: '22%', size: 9, color: '#F59E0B', delay: '1.6s' },
  { top: '64%', right: '14%', size: 13, color: '#F59E0B', delay: '0.7s' },
  { top: '69%', left: '18%', size: 11, color: '#0284C7', delay: '0.3s' },
  { top: '73%', left: '28%', size: 10, color: '#E11D48', delay: '1.5s' },
  { top: '77%', right: '9%', size: 12, color: '#2563EB', delay: '2.4s' },
  { top: '83%', left: '14%', size: 13, color: '#7C3AED', delay: '0.6s' },
  { top: '88%', right: '18%', size: 11, color: '#0D9488', delay: '1.2s' },
  { top: '92%', left: '26%', size: 9, color: '#F59E0B', delay: '2.0s' },
  { top: '95%', right: '3%', size: 14, color: '#E11D48', delay: '0.3s' },
];

const DOT_CONFETTI: { top: string; left?: string; right?: string; size: number; color: string }[] = [
  { top: '3%', left: '34%', size: 5, color: '#2563EB' },
  { top: '7%', left: '62%', size: 4, color: '#E11D48' },
  { top: '9%', right: '28%', size: 6, color: '#F59E0B' },
  { top: '14%', left: '18%', size: 5, color: '#7C3AED' },
  { top: '15%', left: '68%', size: 4, color: '#0D9488' },
  { top: '21%', right: '4%', size: 6, color: '#E11D48' },
  { top: '25%', left: '42%', size: 4, color: '#2563EB' },
  { top: '29%', left: '9%', size: 5, color: '#7C3AED' },
  { top: '35%', right: '1%', size: 6, color: '#2563EB' },
  { top: '37%', left: '56%', size: 4, color: '#059669' },
  { top: '42%', left: '72%', size: 5, color: '#F59E0B' },
  { top: '46%', left: '30%', size: 4, color: '#E11D48' },
  { top: '49%', left: '8%', size: 5, color: '#0D9488' },
  { top: '53%', right: '26%', size: 5, color: '#7C3AED' },
  { top: '58%', right: '8%', size: 4, color: '#0284C7' },
  { top: '60%', left: '3%', size: 6, color: '#E11D48' },
  { top: '66%', right: '7%', size: 5, color: '#059669' },
  { top: '70%', left: '50%', size: 4, color: '#7C3AED' },
  { top: '74%', right: '24%', size: 5, color: '#2563EB' },
  { top: '79%', left: '11%', size: 4, color: '#D97706' },
  { top: '81%', left: '30%', size: 5, color: '#F59E0B' },
  { top: '85%', right: '3%', size: 5, color: '#E11D48' },
  { top: '88%', right: '12%', size: 6, color: '#7C3AED' },
  { top: '92%', left: '1%', size: 5, color: '#0D9488' },
  { top: '96%', left: '66%', size: 4, color: '#E11D48' },
  { top: '97%', left: '22%', size: 5, color: '#2563EB' },
];

const CROSSHAIRS: { top: string; left?: string; right?: string; color: string }[] = [
  { top: '13%', left: '44%', color: '#2563EB' },
  { top: '28%', right: '13%', color: '#0D9488' },
  { top: '48%', left: '22%', color: '#7C3AED' },
  { top: '64%', right: '28%', color: '#D97706' },
  { top: '82%', left: '48%', color: '#E11D48' },
];

/**
 * Rich ambient full-viewport JEE study desk decoration layer.
 * Uses pure lightweight SVG + CSS compositor animations across left, center, and right edges.
 */
export const StudyDeskDecor: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Fine engineering graph paper micro-grid */}
      <div className="ss-grid-pattern absolute inset-0 opacity-65 dark:opacity-45" />

      {/* Soft vibrant aurora orbs on all edges */}
      <div
        className="absolute -top-24 -left-24 w-72 h-72 rounded-full blur-3xl opacity-25 dark:opacity-30 ss-float-slow"
        style={{ background: 'radial-gradient(circle, #2563EB 0%, transparent 70%)' }}
      />
      <div
        className="absolute top-[10%] -right-24 w-80 h-80 rounded-full blur-3xl opacity-25 dark:opacity-28 ss-float-mid"
        style={{ background: 'radial-gradient(circle, #0D9488 0%, transparent 70%)' }}
      />
      <div
        className="absolute top-[42%] left-[25%] w-72 h-72 rounded-full blur-3xl opacity-14 dark:opacity-18 ss-float-slow"
        style={{ background: 'radial-gradient(circle, #EC4899 0%, transparent 70%)' }}
      />
      <div
        className="absolute top-[48%] -right-20 w-72 h-72 rounded-full blur-3xl opacity-22 dark:opacity-26 ss-float-slow"
        style={{ background: 'radial-gradient(circle, #7C3AED 0%, transparent 70%)' }}
      />
      <div
        className="absolute bottom-[8%] -right-16 w-64 h-64 rounded-full blur-3xl opacity-24 dark:opacity-24 ss-float-mid"
        style={{ background: 'radial-gradient(circle, #F59E0B 0%, transparent 70%)' }}
      />
      <div
        className="absolute bottom-[10%] -left-20 w-72 h-72 rounded-full blur-3xl opacity-22 dark:opacity-24 ss-float-slow"
        style={{ background: 'radial-gradient(circle, #E11D48 0%, transparent 70%)' }}
      />

      {/* Right-edge Atom Illustration */}
      <svg
        viewBox="0 0 180 180"
        className="absolute top-[14%] -right-10 w-36 h-36 sm:w-52 sm:h-52 opacity-[0.14] dark:opacity-[0.18] ss-float-slow"
      >
        <g fill="none" stroke="#2563EB" strokeWidth="1.3">
          <ellipse cx="90" cy="90" rx="72" ry="26" transform="rotate(-28 90 90)" />
          <ellipse cx="90" cy="90" rx="72" ry="26" transform="rotate(32 90 90)" />
          <ellipse cx="90" cy="90" rx="72" ry="26" transform="rotate(90 90 90)" />
          <circle cx="90" cy="90" r="8" fill="#4F46E5" fillOpacity="0.6" />
          <circle cx="152" cy="57" r="4" fill="#0D9488" stroke="none" />
          <circle cx="28" cy="122" r="3.5" fill="#F59E0B" stroke="none" />
          <circle cx="90" cy="18" r="3.5" fill="#E11D48" stroke="none" />
        </g>
      </svg>

      {/* Upper-right Prism Dispersion Optics Beam */}
      <svg
        viewBox="0 0 180 110"
        className="absolute top-[3%] right-[12%] w-32 h-20 sm:w-44 sm:h-24 opacity-[0.13] dark:opacity-[0.17] hidden sm:block"
      >
        <line x1="8" y1="62" x2="72" y2="52" stroke="#64748B" strokeWidth="1.6" />
        <polygon points="90,18 124,86 56,86" fill="none" stroke="#2563EB" strokeWidth="1.5" />
        <line x1="108" y1="54" x2="174" y2="30" stroke="#E11D48" strokeWidth="1.4" />
        <line x1="111" y1="60" x2="174" y2="48" stroke="#F59E0B" strokeWidth="1.4" />
        <line x1="114" y1="66" x2="174" y2="66" stroke="#10B981" strokeWidth="1.4" />
        <line x1="117" y1="72" x2="174" y2="84" stroke="#2563EB" strokeWidth="1.4" />
        <line x1="119" y1="76" x2="174" y2="98" stroke="#7C3AED" strokeWidth="1.4" />
      </svg>

      {/* Left-edge Benzene Hexagon Chain */}
      <svg
        viewBox="0 0 200 200"
        className="absolute top-[36%] -left-10 w-36 h-36 sm:w-48 sm:h-48 opacity-[0.13] dark:opacity-[0.17] ss-float-mid"
      >
        <g fill="none" stroke="#0D9488" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="74,26 116,50 116,98 74,122 32,98 32,50" />
          <polygon points="74,40 104,57 104,91 74,108 44,91 44,57" strokeDasharray="4 4" />
          <circle cx="74" cy="74" r="15" stroke="#10B981" strokeWidth="1.1" />
          <polygon points="116,98 158,122 158,170 116,194 74,170 74,122" stroke="#2563EB" strokeOpacity="0.65" />
          <line x1="116" y1="50" x2="146" y2="33" />
          <circle cx="146" cy="33" r="4.5" fill="#0D9488" fillOpacity="0.55" />
          <circle cx="158" cy="122" r="4" fill="#7C3AED" fillOpacity="0.55" />
        </g>
      </svg>

      {/* Mid-left DNA Double Helix */}
      <svg
        viewBox="0 0 90 190"
        className="absolute top-[60%] left-[4%] w-16 h-32 sm:w-20 sm:h-40 opacity-[0.12] dark:opacity-[0.16] hidden sm:block ss-float-slow"
      >
        <g fill="none" strokeWidth="1.5">
          <path d="M22,12 C68,42 22,72 68,102 C22,132 68,162 22,182" stroke="#0D9488" />
          <path d="M68,12 C22,42 68,72 22,102 C68,132 22,162 68,182" stroke="#7C3AED" />
          <line x1="31" y1="28" x2="59" y2="28" stroke="#F59E0B" />
          <line x1="40" y1="58" x2="50" y2="58" stroke="#2563EB" />
          <line x1="29" y1="88" x2="61" y2="88" stroke="#E11D48" />
          <line x1="30" y1="118" x2="60" y2="118" stroke="#0D9488" />
          <line x1="38" y1="148" x2="52" y2="148" stroke="#7C3AED" />
          <circle cx="22" cy="12" r="3" fill="#0D9488" />
          <circle cx="68" cy="12" r="3" fill="#7C3AED" />
        </g>
      </svg>

      {/* Mid-right 3D Cube Wireframe (Vector Geometry) */}
      <svg
        viewBox="0 0 120 120"
        className="absolute top-[42%] -right-4 w-24 h-24 sm:w-32 sm:h-32 opacity-[0.12] dark:opacity-[0.16] ss-float-mid"
      >
        <g fill="none" stroke="#4F46E5" strokeWidth="1.3">
          <polygon points="60,14 102,38 102,84 60,108 18,84 18,38" />
          <line x1="60" y1="14" x2="60" y2="60" strokeDasharray="3 3" />
          <line x1="102" y1="38" x2="60" y2="60" />
          <line x1="18" y1="38" x2="60" y2="60" />
          <line x1="60" y1="60" x2="60" y2="108" />
          <circle cx="60" cy="60" r="3.5" fill="#E11D48" stroke="none" />
          <circle cx="60" cy="14" r="3" fill="#2563EB" stroke="none" />
          <circle cx="102" cy="84" r="3" fill="#0D9488" stroke="none" />
        </g>
      </svg>

      {/* Upper-left Pendulum Arc */}
      <svg
        viewBox="0 0 120 120"
        className="absolute top-[8%] left-[12%] w-24 h-24 opacity-[0.11] dark:opacity-[0.15] hidden sm:block"
      >
        <g fill="none" stroke="#D97706" strokeWidth="1.3">
          <line x1="20" y1="14" x2="100" y2="14" strokeWidth="2" />
          <line x1="60" y1="14" x2="36" y2="82" strokeDasharray="3 3" />
          <line x1="60" y1="14" x2="88" y2="82" />
          <path d="M26,76 Q60,104 98,74" stroke="#E11D48" strokeDasharray="4 4" />
          <circle cx="36" cy="82" r="7" fill="#D97706" fillOpacity="0.3" />
          <circle cx="88" cy="82" r="7" fill="#D97706" fillOpacity="0.7" />
        </g>
      </svg>

      {/* Lower-right Sine Wave + Coordinate Axes */}
      <svg
        viewBox="0 0 220 120"
        className="absolute bottom-[20%] -right-6 w-40 h-24 sm:w-56 sm:h-28 opacity-[0.13] dark:opacity-[0.17]"
      >
        <g fill="none" strokeWidth="1.3">
          <line x1="12" y1="60" x2="210" y2="60" stroke="#7C3AED" strokeDasharray="4 4" />
          <line x1="110" y1="10" x2="110" y2="110" stroke="#7C3AED" strokeDasharray="4 4" />
          <path
            d="M12,60 Q37,12 62,60 T112,60 T162,60 T210,60"
            stroke="#2563EB"
            strokeWidth="1.8"
          />
          <path
            d="M12,60 Q37,108 62,60 T112,60 T162,60 T210,60"
            stroke="#E11D48"
            strokeWidth="1.2"
            strokeDasharray="3 4"
          />
          <circle cx="62" cy="60" r="3" fill="#F59E0B" />
          <circle cx="162" cy="60" r="3" fill="#0D9488" />
        </g>
      </svg>

      {/* Bottom-center Parabola + Tangent */}
      <svg
        viewBox="0 0 180 100"
        className="absolute bottom-[3%] left-[38%] w-36 h-20 opacity-[0.10] dark:opacity-[0.14] hidden sm:block"
      >
        <g fill="none" strokeWidth="1.3">
          <line x1="10" y1="84" x2="170" y2="84" stroke="#64748B" strokeDasharray="3 3" />
          <line x1="90" y1="10" x2="90" y2="94" stroke="#64748B" strokeDasharray="3 3" />
          <path d="M22,18 Q90,130 158,18" stroke="#7C3AED" strokeWidth="1.7" />
          <line x1="96" y1="90" x2="164" y2="28" stroke="#0D9488" strokeDasharray="4 3" />
          <circle cx="130" cy="59" r="3.5" fill="#F59E0B" />
        </g>
      </svg>

      {/* Top-center Geometric Constellation Arc */}
      <svg
        viewBox="0 0 260 110"
        className="absolute top-[2%] left-[24%] w-48 h-20 opacity-[0.12] dark:opacity-[0.16] hidden sm:block"
      >
        <g fill="none" stroke="#4F46E5" strokeWidth="1.1">
          <polyline points="18,74 62,34 118,52 164,18 228,44" strokeDasharray="4 5" />
          <circle cx="18" cy="74" r="3.5" fill="#2563EB" stroke="none" />
          <circle cx="62" cy="34" r="4" fill="#0D9488" stroke="none" />
          <circle cx="118" cy="52" r="3.5" fill="#F59E0B" stroke="none" />
          <circle cx="164" cy="18" r="4.5" fill="#7C3AED" stroke="none" />
          <circle cx="228" cy="44" r="3.5" fill="#E11D48" stroke="none" />
        </g>
      </svg>

      {/* Bottom-left Protractor / Compass Triangle */}
      <svg
        viewBox="0 0 160 140"
        className="absolute bottom-[6%] left-[10%] w-28 h-24 sm:w-36 sm:h-32 opacity-[0.13] dark:opacity-[0.16]"
      >
        <g fill="none" stroke="#D97706" strokeWidth="1.3">
          <polygon points="20,120 140,120 20,26" strokeDasharray="5 4" />
          <path d="M52,120 A32,32 0 0,0 44,97" stroke="#E11D48" />
          <rect x="20" y="106" width="14" height="14" stroke="#2563EB" />
          <circle cx="140" cy="120" r="3.5" fill="#D97706" stroke="none" />
          <circle cx="20" cy="26" r="3.5" fill="#0D9488" stroke="none" />
        </g>
      </svg>

      {/* Magnetic Field Dipole Loops (lower-right edge accent) */}
      <svg
        viewBox="0 0 150 110"
        className="absolute bottom-[2%] right-[14%] w-28 h-20 opacity-[0.11] dark:opacity-[0.15] hidden sm:block"
      >
        <g fill="none" stroke="#0284C7" strokeWidth="1.1">
          <rect x="55" y="47" width="40" height="16" rx="3" stroke="#E11D48" fill="#E11D48" fillOpacity="0.1" />
          <ellipse cx="75" cy="55" rx="44" ry="26" strokeDasharray="4 4" />
          <ellipse cx="75" cy="55" rx="64" ry="42" stroke="#0D9488" strokeDasharray="5 5" />
        </g>
      </svg>

      {/* Subtle Plus/Crosshair Drafting Marks */}
      {CROSSHAIRS.map((c, i) => (
        <svg
          key={`ch-${i}`}
          viewBox="0 0 16 16"
          className="absolute w-3.5 h-3.5 opacity-25"
          style={{ top: c.top, left: c.left, right: c.right, color: c.color }}
        >
          <path d="M8 1v14M1 8h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      ))}

      {/* Chemistry Erlenmeyer Flask with rising bubbles (mid-right) */}
      <svg
        viewBox="0 0 110 130"
        className="absolute top-[52%] right-[5%] w-20 h-24 sm:w-24 sm:h-28 opacity-[0.14] dark:opacity-[0.18] ss-float-slow"
      >
        <g fill="none" stroke="#059669" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M40,20 H70 M45,20 V50 L20,104 Q17,112 26,112 H84 Q93,112 90,104 L65,50 V20" />
          <path d="M29,88 Q42,81 55,88 T81,88 L87,104 Q88,108 82,108 H28 Q22,108 23,104 Z" fill="#10B981" fillOpacity="0.22" stroke="#0D9488" />
          <circle cx="46" cy="96" r="3" fill="#0D9488" fillOpacity="0.5" stroke="none" />
          <circle cx="63" cy="99" r="2.2" fill="#2563EB" fillOpacity="0.5" stroke="none" />
          <circle cx="52" cy="70" r="2.8" stroke="#0D9488" />
          <circle cx="58" cy="57" r="2" stroke="#7C3AED" />
          <circle cx="54" cy="36" r="3.2" fill="#F59E0B" fillOpacity="0.45" stroke="none" />
        </g>
      </svg>

      {/* Physics Resistor / Wheatstone Diamond Circuit (upper-mid-left) */}
      <svg
        viewBox="0 0 160 110"
        className="absolute top-[22%] left-[8%] w-28 h-20 opacity-[0.11] dark:opacity-[0.15] hidden sm:block"
      >
        <g fill="none" stroke="#2563EB" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
          <line x1="8" y1="55" x2="36" y2="55" />
          <polygon points="36,55 80,14 124,55 80,96" strokeDasharray="5 3" />
          <line x1="124" y1="55" x2="152" y2="55" />
          <line x1="80" y1="14" x2="80" y2="96" stroke="#E11D48" strokeOpacity="0.7" />
          <circle cx="80" cy="55" r="9" fill="none" stroke="#7C3AED" />
          <text x="76" y="59" fontSize="10" fill="#7C3AED" fontWeight="700" stroke="none">G</text>
          <circle cx="36" cy="55" r="3" fill="#2563EB" stroke="none" />
          <circle cx="124" cy="55" r="3" fill="#0D9488" stroke="none" />
        </g>
      </svg>

      {/* Maths Unit Circle with Trig Projections (top-center-right) */}
      <svg
        viewBox="0 0 130 130"
        className="absolute top-[15%] right-[22%] w-24 h-24 sm:w-28 sm:h-28 opacity-[0.11] dark:opacity-[0.15] hidden md:block"
      >
        <g fill="none" strokeWidth="1.2">
          <line x1="10" y1="65" x2="120" y2="65" stroke="#64748B" strokeDasharray="3 3" />
          <line x1="65" y1="10" x2="65" y2="120" stroke="#64748B" strokeDasharray="3 3" />
          <circle cx="65" cy="65" r="44" stroke="#7C3AED" strokeWidth="1.4" />
          <line x1="65" y1="65" x2="96" y2="34" stroke="#2563EB" strokeWidth="1.7" />
          <line x1="96" y1="34" x2="96" y2="65" stroke="#E11D48" strokeDasharray="3 2" />
          <path d="M80,65 A15,15 0 0,0 76,54" stroke="#F59E0B" strokeWidth="1.5" />
          <circle cx="96" cy="34" r="3.5" fill="#E11D48" stroke="none" />
          <circle cx="65" cy="65" r="2.8" fill="#7C3AED" stroke="none" />
        </g>
      </svg>

      {/* Wave Optics Double-Slit Interference Ripples (bottom-left-center) */}
      <svg
        viewBox="0 0 160 120"
        className="absolute bottom-[16%] left-[20%] w-32 h-24 opacity-[0.10] dark:opacity-[0.14] hidden md:block"
      >
        <g fill="none" strokeWidth="1.1">
          <circle cx="24" cy="40" r="18" stroke="#2563EB" strokeDasharray="4 4" />
          <circle cx="24" cy="40" r="36" stroke="#2563EB" strokeOpacity="0.65" />
          <circle cx="24" cy="40" r="56" stroke="#0D9488" strokeOpacity="0.5" />
          <circle cx="24" cy="80" r="18" stroke="#7C3AED" strokeDasharray="4 4" />
          <circle cx="24" cy="80" r="36" stroke="#7C3AED" strokeOpacity="0.65" />
          <circle cx="24" cy="80" r="56" stroke="#E11D48" strokeOpacity="0.45" />
        </g>
      </svg>

      {/* Statistics Normal Bell Curve (lower-mid-center) */}
      <svg
        viewBox="0 0 180 90"
        className="absolute bottom-[28%] left-[44%] w-36 h-18 opacity-[0.09] dark:opacity-[0.13] hidden lg:block"
      >
        <g fill="none" strokeWidth="1.4">
          <line x1="12" y1="76" x2="168" y2="76" stroke="#64748B" />
          <path d="M16,76 C48,76 62,14 90,14 C118,14 132,76 164,76" stroke="#0284C7" fill="#0284C7" fillOpacity="0.1" />
          <line x1="90" y1="14" x2="90" y2="76" stroke="#F59E0B" strokeDasharray="3 3" />
          <circle cx="90" cy="14" r="3" fill="#F59E0B" stroke="none" />
        </g>
      </svg>

      {/* Tiny Geometric Hollow Shapes (diamonds, rings, triangles) for lush rhythm */}
      <svg viewBox="0 0 24 24" className="absolute top-[19%] left-[29%] w-4 h-4 text-[#7C3AED] opacity-25 ss-float-mid">
        <polygon points="12,2 22,12 12,22 2,12" fill="none" stroke="currentColor" strokeWidth="1.8" />
      </svg>
      <svg viewBox="0 0 24 24" className="absolute top-[37%] right-[11%] w-4 h-4 text-[#0D9488] opacity-28 ss-float-slow">
        <polygon points="12,3 22,20 2,20" fill="none" stroke="currentColor" strokeWidth="1.8" />
      </svg>
      <svg viewBox="0 0 24 24" className="absolute top-[74%] left-[42%] w-4 h-4 text-[#F59E0B] opacity-26 ss-float-mid">
        <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeDasharray="4 3" />
      </svg>
      <svg viewBox="0 0 24 24" className="absolute top-[63%] right-[31%] w-4 h-4 text-[#E11D48] opacity-25 ss-float-slow">
        <polygon points="12,2 21,7 21,17 12,22 3,17 3,7" fill="none" stroke="currentColor" strokeWidth="1.6" />
      </svg>
      <svg viewBox="0 0 24 24" className="absolute top-[9%] right-[40%] w-3.5 h-3.5 text-[#2563EB] opacity-28 ss-twinkle">
        <polygon points="12,2 22,12 12,22 2,12" fill="currentColor" />
      </svg>

      {/* Slowly Rotating Celestial Orbit Accent (bottom-right) */}
      <svg
        viewBox="0 0 180 180"
        className="absolute -bottom-16 -right-16 w-48 h-48 sm:w-64 sm:h-64 opacity-[0.11] dark:opacity-[0.15] ss-spin-slow"
      >
        <circle cx="90" cy="90" r="78" fill="none" stroke="#4F46E5" strokeWidth="1.2" strokeDasharray="6 8" />
        <circle cx="90" cy="90" r="56" fill="none" stroke="#0D9488" strokeWidth="1" strokeDasharray="3 6" />
        <circle cx="168" cy="90" r="4" fill="#F59E0B" />
        <circle cx="12" cy="90" r="3.5" fill="#E11D48" />
        <circle cx="90" cy="12" r="3.5" fill="#2563EB" />
      </svg>

      {/* Projectile Trajectory & Apex Star (upper-left/center) */}
      <svg
        viewBox="0 0 210 90"
        className="absolute top-[30%] left-[22%] w-40 h-16 opacity-[0.10] dark:opacity-[0.14] hidden md:block"
      >
        <g fill="none" strokeWidth="1.3">
          <line x1="8" y1="80" x2="202" y2="80" stroke="#64748B" strokeDasharray="3 4" />
          <path d="M16,80 Q105,-14 194,80" stroke="#E11D48" strokeDasharray="5 4" />
          <circle cx="16" cy="80" r="3" fill="#2563EB" stroke="none" />
          <circle cx="194" cy="80" r="3" fill="#0D9488" stroke="none" />
          <path fill="#F59E0B" stroke="none" d="M105 22l2.2 5.4 5.4 2.2-5.4 2.2-2.2 5.4-2.2-5.4-5.4-2.2 5.4-2.2z" />
        </g>
      </svg>

      {/* Drafting Protractor Semi-Circle (mid-right lower) */}
      <svg
        viewBox="0 0 140 80"
        className="absolute bottom-[36%] right-[12%] w-28 h-16 opacity-[0.10] dark:opacity-[0.14] hidden lg:block"
      >
        <g fill="none" stroke="#0284C7" strokeWidth="1.2">
          <path d="M14,68 A56,56 0 0,1 126,68 Z" />
          <path d="M34,68 A36,36 0 0,1 106,68" strokeDasharray="3 3" />
          <line x1="70" y1="68" x2="70" y2="12" strokeDasharray="2 3" />
          <line x1="70" y1="68" x2="109" y2="29" stroke="#F59E0B" />
          <circle cx="70" cy="68" r="2.8" fill="#0284C7" stroke="none" />
        </g>
      </svg>

      {/* Molecular Tetrahedral Cluster (upper-right-center) */}
      <svg
        viewBox="0 0 100 100"
        className="absolute top-[25%] right-[16%] w-20 h-20 opacity-[0.11] dark:opacity-[0.15] hidden sm:block ss-float-mid"
      >
        <g fill="none" stroke="#059669" strokeWidth="1.3">
          <line x1="50" y1="50" x2="50" y2="16" />
          <line x1="50" y1="50" x2="20" y2="72" />
          <line x1="50" y1="50" x2="80" y2="72" />
          <line x1="50" y1="50" x2="36" y2="28" strokeDasharray="2 2" />
          <circle cx="50" cy="50" r="6" fill="#059669" fillOpacity="0.45" />
          <circle cx="50" cy="16" r="4" fill="#2563EB" fillOpacity="0.55" />
          <circle cx="20" cy="72" r="4" fill="#E11D48" fillOpacity="0.55" />
          <circle cx="80" cy="72" r="4" fill="#F59E0B" fillOpacity="0.55" />
          <circle cx="36" cy="28" r="3" fill="#7C3AED" fillOpacity="0.5" />
        </g>
      </svg>

      {/* Subtle diagonal aurora light streaks for atmospheric depth */}
      <div
        className="absolute -top-24 left-[18%] w-[520px] h-[160px] -rotate-12 blur-3xl opacity-[0.09] dark:opacity-[0.12]"
        style={{ background: 'linear-gradient(90deg, transparent, #2563EB, #0D9488, transparent)' }}
      />
      <div
        className="absolute bottom-[18%] right-[8%] w-[460px] h-[140px] rotate-12 blur-3xl opacity-[0.08] dark:opacity-[0.11]"
        style={{ background: 'linear-gradient(90deg, transparent, #7C3AED, #E11D48, transparent)' }}
      />

      {/* Top-left Rotating Bohr Electron Orbital Ring */}
      <svg
        viewBox="0 0 180 180"
        className="absolute -top-14 -left-14 w-44 h-44 sm:w-56 sm:h-56 opacity-[0.10] dark:opacity-[0.14] ss-spin-slow"
      >
        <circle cx="90" cy="90" r="76" fill="none" stroke="#2563EB" strokeWidth="1.2" strokeDasharray="7 9" />
        <circle cx="90" cy="90" r="54" fill="none" stroke="#7C3AED" strokeWidth="1" strokeDasharray="4 7" />
        <circle cx="90" cy="90" r="32" fill="none" stroke="#0D9488" strokeWidth="0.9" strokeDasharray="2 5" />
        <circle cx="166" cy="90" r="4" fill="#2563EB" />
        <circle cx="90" cy="36" r="3.5" fill="#F59E0B" />
        <circle cx="36" cy="90" r="3" fill="#E11D48" />
      </svg>

      {/* Biconvex Lens Ray Diagram (upper-left-mid, Physics Optics) */}
      <svg
        viewBox="0 0 190 100"
        className="absolute top-[42%] left-[12%] w-36 h-20 opacity-[0.10] dark:opacity-[0.14] hidden md:block ss-float-mid"
      >
        <g fill="none" strokeWidth="1.25">
          <line x1="8" y1="50" x2="182" y2="50" stroke="#64748B" strokeDasharray="4 4" />
          <path d="M95,12 Q114,50 95,88 Q76,50 95,12 Z" stroke="#0284C7" fill="#0284C7" fillOpacity="0.08" />
          <polyline points="18,28 95,28 156,64" stroke="#F59E0B" />
          <polyline points="18,28 95,50 156,64" stroke="#E11D48" strokeDasharray="3 3" />
          <circle cx="52" cy="50" r="2.8" fill="#0D9488" stroke="none" />
          <circle cx="138" cy="50" r="2.8" fill="#0D9488" stroke="none" />
          <circle cx="156" cy="64" r="3" fill="#7C3AED" stroke="none" />
        </g>
      </svg>

      {/* Harmonic Lissajous Figure (lower-right-mid, Maths Oscillations) */}
      <svg
        viewBox="0 0 120 120"
        className="absolute top-[68%] right-[16%] w-24 h-24 sm:w-28 sm:h-28 opacity-[0.11] dark:opacity-[0.15] hidden sm:block ss-float-slow"
      >
        <g fill="none" strokeWidth="1.35">
          <path
            d="M60,16 C106,16 106,104 60,104 C14,104 14,16 60,16 Z"
            stroke="#7C3AED"
            strokeOpacity="0.35"
            strokeDasharray="3 4"
          />
          <path
            d="M60,60 C82,12 108,42 84,60 C60,78 36,108 18,60 C36,12 60,42 60,60 C60,78 84,108 102,60 C84,12 60,42 60,60 Z"
            stroke="#2563EB"
          />
          <circle cx="60" cy="60" r="3" fill="#E11D48" stroke="none" />
        </g>
      </svg>

      {/* Vernier Caliper / Precision Ruler Scale (mid-left edge) */}
      <svg
        viewBox="0 0 180 46"
        className="absolute top-[78%] left-[14%] w-32 h-8 opacity-[0.11] dark:opacity-[0.15] hidden lg:block -rotate-6"
      >
        <g fill="none" stroke="#0D9488" strokeWidth="1.2">
          <rect x="6" y="8" width="168" height="30" rx="5" />
          <line x1="20" y1="8" x2="20" y2="24" />
          <line x1="34" y1="8" x2="34" y2="17" />
          <line x1="48" y1="8" x2="48" y2="24" />
          <line x1="62" y1="8" x2="62" y2="17" />
          <line x1="76" y1="8" x2="76" y2="26" stroke="#2563EB" />
          <line x1="90" y1="8" x2="90" y2="17" />
          <line x1="104" y1="8" x2="104" y2="24" />
          <line x1="118" y1="8" x2="118" y2="17" />
          <line x1="132" y1="8" x2="132" y2="24" />
          <line x1="146" y1="8" x2="146" y2="17" />
          <line x1="160" y1="8" x2="160" y2="24" />
          <circle cx="76" cy="30" r="2.5" fill="#F59E0B" stroke="none" />
        </g>
      </svg>

      {/* Floating Academic Symbols & Formulas */}
      {GLYPHS.map((g, i) => (
        <span
          key={i}
          className={`absolute font-display font-bold whitespace-nowrap ${
            g.anim === 'slow' ? 'ss-float-slow' : g.anim === 'mid' ? 'ss-float-mid' : ''
          }`}
          style={{
            top: g.top,
            left: g.left,
            right: g.right,
            fontSize: g.size,
            color: g.color,
            opacity: g.opacity,
            transform: `rotate(${g.rotate}deg)`,
            animationDelay: g.delay,
          }}
        >
          {g.text}
        </span>
      ))}

      {/* Twinkling 4-point Sparkles */}
      {SPARKLES.map((s, i) => (
        <svg
          key={`sp-${i}`}
          viewBox="0 0 24 24"
          className="absolute ss-twinkle"
          style={{
            top: s.top,
            left: s.left,
            right: s.right,
            width: s.size,
            height: s.size,
            color: s.color,
            opacity: 0.34,
            animationDelay: s.delay,
          }}
        >
          <path
            fill="currentColor"
            d="M12 1l2.6 7.4L22 11l-7.4 2.6L12 21l-2.6-7.4L2 11l7.4-2.6L12 1z"
          />
        </svg>
      ))}

      {/* Micro Confetti Accent Dots */}
      {DOT_CONFETTI.map((d, i) => (
        <span
          key={`dt-${i}`}
          className="absolute rounded-full"
          style={{
            top: d.top,
            left: d.left,
            right: d.right,
            width: d.size,
            height: d.size,
            backgroundColor: d.color,
            opacity: 0.24,
          }}
        />
      ))}
    </div>
  );
};
