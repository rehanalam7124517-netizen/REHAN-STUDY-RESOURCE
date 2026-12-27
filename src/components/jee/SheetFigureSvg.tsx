import React from 'react';
import type { SheetFigureVariant } from '../../types/practiceSheet';

interface SheetFigureSvgProps {
  variant: SheetFigureVariant;
  className?: string;
}

/**
 * Crisp transparent inline SVG figures for Maths, Physics & Chemistry diagrams
 * (number lines, parabola/abs graphs, vector figures, scattering/variation curves, skeletal structure).
 */
export const SheetFigureSvg: React.FC<SheetFigureSvgProps> = ({
  variant,
  className = 'w-full max-w-[280px]',
}) => {
  const stroke = 'var(--text-primary)';
  const accent = '#6D28D9';
  const blue = '#2563EB';
  const teal = '#0D9488';

  if (variant === 'NUMBER_LINE_Q72') {
    return (
      <svg
        viewBox="0 0 340 88"
        className={`block ${className}`}
        role="img"
        aria-label="Number line showing open circles at -5 and 5, closed circles at -2 and 2"
      >
        <line x1="18" y1="48" x2="322" y2="48" stroke={stroke} strokeWidth="2.2" />
        <polyline points="26,42 18,48 26,54" fill="none" stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
        <polyline points="314,42 322,48 314,54" fill="none" stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
        <line x1="68" y1="22" x2="128" y2="22" stroke={accent} strokeWidth="2.6" />
        <line x1="68" y1="22" x2="68" y2="48" stroke={accent} strokeWidth="1.8" strokeDasharray="3 3" />
        <line x1="128" y1="22" x2="128" y2="48" stroke={accent} strokeWidth="1.8" strokeDasharray="3 3" />
        <line x1="212" y1="22" x2="272" y2="22" stroke={accent} strokeWidth="2.6" />
        <line x1="212" y1="22" x2="212" y2="48" stroke={accent} strokeWidth="1.8" strokeDasharray="3 3" />
        <line x1="272" y1="22" x2="272" y2="48" stroke={accent} strokeWidth="1.8" strokeDasharray="3 3" />
        {[68, 128, 212, 272].map((x) => (
          <line key={x} x1={x} y1="43" x2={x} y2="53" stroke={stroke} strokeWidth="2" />
        ))}
        <circle cx="68" cy="22" r="4.8" fill="var(--surface-canvas)" stroke={accent} strokeWidth="2.2" />
        <circle cx="128" cy="22" r="4.8" fill={accent} stroke={accent} strokeWidth="2" />
        <circle cx="212" cy="22" r="4.8" fill={accent} stroke={accent} strokeWidth="2" />
        <circle cx="272" cy="22" r="4.8" fill="var(--surface-canvas)" stroke={accent} strokeWidth="2.2" />
        <text x="18" y="72" fontSize="13" fontWeight="700" fill={stroke} textAnchor="middle">−∞</text>
        <text x="68" y="72" fontSize="13" fontWeight="700" fill={stroke} textAnchor="middle">−5</text>
        <text x="128" y="72" fontSize="13" fontWeight="700" fill={stroke} textAnchor="middle">−2</text>
        <text x="212" y="72" fontSize="13" fontWeight="700" fill={stroke} textAnchor="middle">2</text>
        <text x="272" y="72" fontSize="13" fontWeight="700" fill={stroke} textAnchor="middle">5</text>
        <text x="320" y="72" fontSize="13" fontWeight="700" fill={stroke} textAnchor="middle">+∞</text>
      </svg>
    );
  }

  // Physics Basic Maths Q58: |x| + 2 graph options
  if (variant.startsWith('ABS_V_')) {
    const path =
      variant === 'ABS_V_SHIFT_UP'
        ? 'M 32 10 L 60 32 L 88 10'
        : variant === 'ABS_V_ORIGIN'
          ? 'M 30 16 L 60 46 L 90 16'
          : variant === 'ABS_V_SHIFT_DOWN'
            ? 'M 30 28 L 60 58 L 90 28'
            : 'M 20 16 L 44 46 L 76 12';
    return (
      <svg viewBox="0 0 120 74" className={`block w-28 h-[68px] ${className}`} role="img" aria-label={`Graph ${variant}`}>
        <line x1="12" y1="46" x2="108" y2="46" stroke={stroke} strokeWidth="1.5" />
        <line x1="60" y1="6" x2="60" y2="68" stroke={stroke} strokeWidth="1.5" />
        <text x="110" y="49" fontSize="9.5" fontWeight="700" fill={stroke}>x</text>
        <text x="53" y="11" fontSize="9.5" fontWeight="700" fill={stroke}>y</text>
        <path d={path} fill="none" stroke={blue} strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
    );
  }

  // Physics Basic Maths Q62: y - 1 = x^2 graph options
  if (variant.startsWith('PARAB_Y_')) {
    const path =
      variant === 'PARAB_Y_UP1'
        ? 'M 36 8 Q 60 54 84 8'
        : variant === 'PARAB_Y_ORIGIN'
          ? 'M 32 14 Q 60 74 88 14'
          : variant === 'PARAB_Y_RIGHT1'
            ? 'M 52 10 Q 76 76 100 10'
            : 'M 20 10 Q 44 76 68 10';
    return (
      <svg viewBox="0 0 120 74" className={`block w-28 h-[68px] ${className}`} role="img" aria-label={`Parabola ${variant}`}>
        <line x1="12" y1="46" x2="108" y2="46" stroke={stroke} strokeWidth="1.5" />
        <line x1="60" y1="6" x2="60" y2="68" stroke={stroke} strokeWidth="1.5" />
        <text x="110" y="49" fontSize="9.5" fontWeight="700" fill={stroke}>x</text>
        <text x="52" y="11" fontSize="9.5" fontWeight="700" fill={stroke}>y</text>
        <path d={path} fill="none" stroke={blue} strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }

  // Generic axis curve options (Chem Mole Q36 & Atom Q38)
  if (variant.startsWith('GRAPH_')) {
    return (
      <svg viewBox="0 0 120 72" className={`block w-28 h-[66px] ${className}`} role="img" aria-label={`Curve ${variant}`}>
        <line x1="20" y1="56" x2="108" y2="56" stroke={stroke} strokeWidth="1.7" />
        <line x1="20" y1="56" x2="20" y2="10" stroke={stroke} strokeWidth="1.7" />
        <polyline points="16,16 20,10 24,16" fill="none" stroke={stroke} strokeWidth="1.5" />
        <polyline points="102,52 108,56 102,60" fill="none" stroke={stroke} strokeWidth="1.5" />
        {variant === 'GRAPH_FLAT' && (
          <line x1="20" y1="32" x2="100" y2="32" stroke={teal} strokeWidth="2.6" />
        )}
        {variant === 'GRAPH_DECAY_CURVE' && (
          <path d="M 26 14 Q 36 46 102 52" fill="none" stroke={teal} strokeWidth="2.5" strokeLinecap="round" />
        )}
        {variant === 'GRAPH_INCREASE_LINE' && (
          <line x1="20" y1="56" x2="98" y2="16" stroke={teal} strokeWidth="2.5" />
        )}
        {variant === 'GRAPH_DECREASE_LINE' && (
          <line x1="20" y1="16" x2="98" y2="52" stroke={teal} strokeWidth="2.5" />
        )}
      </svg>
    );
  }

  // Physics Vector diagrams
  if (variant === 'VEC_ANGLE_60_AB' || variant === 'VEC_ANGLE_60_10_6' || variant === 'VEC_ANGLE_60_EQ' || variant === 'VEC_COMP_THETA') {
    const labelA = 'a';
    const labelB = 'b';
    const ang = variant === 'VEC_COMP_THETA' ? 'θ' : '60°';
    const tilt = variant === 'VEC_ANGLE_60_EQ' ? 'M 64 90 L 116 20' : 'M 64 90 L 116 20';
    const baseStart = variant === 'VEC_ANGLE_60_EQ' ? 14 : 64;
    const baseEnd = variant === 'VEC_ANGLE_60_EQ' ? 116 : 168;
    const tailX = variant === 'VEC_ANGLE_60_EQ' ? 116 : 64;
    return (
      <svg viewBox="0 0 190 112" className={`block w-full max-w-[210px] ${className}`} role="img" aria-label="Vector angle diagram">
        <defs>
          <marker id="ss-vec-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill={blue} />
          </marker>
        </defs>
        <line x1={baseStart} y1="90" x2={baseEnd} y2="90" stroke={blue} strokeWidth="2.3" markerEnd={variant === 'VEC_ANGLE_60_EQ' ? undefined : 'url(#ss-vec-arr)'} markerStart={variant === 'VEC_ANGLE_60_EQ' ? 'url(#ss-vec-arr)' : undefined} />
        <path d={variant === 'VEC_ANGLE_60_EQ' ? 'M 116 90 L 72 22' : tilt} fill="none" stroke={blue} strokeWidth="2.3" markerEnd="url(#ss-vec-arr)" />
        <path
          d={variant === 'VEC_ANGLE_60_EQ' ? 'M 94 90 A 22 22 0 0 1 104 71' : 'M 86 90 A 22 22 0 0 0 77 72'}
          fill="none"
          stroke={stroke}
          strokeWidth="1.5"
        />
        <text x={variant === 'VEC_ANGLE_60_EQ' ? 80 : 88} y="82" fontSize="11.5" fontWeight="700" fill={stroke}>{ang}</text>
        <text x={variant === 'VEC_ANGLE_60_EQ' ? 62 : 118} y="106" fontSize="12.5" fontWeight="700" fill={stroke}>{labelA}</text>
        <text x={variant === 'VEC_ANGLE_60_EQ' ? 80 : 78} y="42" fontSize="12.5" fontWeight="700" fill={stroke}>{labelB}</text>
        <circle cx={tailX} cy="90" r="2.8" fill={stroke} />
      </svg>
    );
  }

  if (variant === 'VEC_PENTAGON_5F') {
    const pts = [
      { x: 90, y: 14, l: 'E' },
      { x: 142, y: 50, l: 'D' },
      { x: 122, y: 108, l: 'C' },
      { x: 58, y: 108, l: 'B' },
      { x: 38, y: 50, l: 'A' },
    ];
    return (
      <svg viewBox="0 0 180 124" className={`block w-full max-w-[190px] ${className}`} role="img" aria-label="Regular pentagon with five equal forces from center O">
        <defs>
          <marker id="ss-pent-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill={blue} />
          </marker>
        </defs>
        <polygon points={pts.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke={stroke} strokeWidth="1.8" />
        <circle cx="90" cy="66" r="3" fill={stroke} />
        <text x="95" y="64" fontSize="10" fontWeight="700" fill={stroke}>O</text>
        {pts.map((p) => (
          <g key={p.l}>
            <line x1="90" y1="66" x2={p.x} y2={p.y} stroke={blue} strokeWidth="1.9" markerEnd="url(#ss-pent-arr)" />
            <text x={p.x + (p.x > 90 ? 6 : p.x < 90 ? -12 : -4)} y={p.y + (p.y > 90 ? 11 : -5)} fontSize="10.5" fontWeight="700" fill={stroke}>
              {p.l}
            </text>
          </g>
        ))}
        <text x="108" y="42" fontSize="9.5" fontWeight="700" fill={blue}>F₀</text>
      </svg>
    );
  }

  if (variant === 'VEC_TRIANGLE_ABC') {
    return (
      <svg viewBox="0 0 180 116" className={`block w-full max-w-[190px] ${className}`} role="img" aria-label="Equilateral triangle of vectors A, B, C">
        <defs>
          <marker id="ss-tri-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill={blue} />
          </marker>
        </defs>
        <line x1="36" y1="90" x2="144" y2="90" stroke={blue} strokeWidth="2.3" markerEnd="url(#ss-tri-arr)" />
        <line x1="144" y1="90" x2="90" y2="18" stroke={blue} strokeWidth="2.3" markerEnd="url(#ss-tri-arr)" />
        <line x1="90" y1="18" x2="36" y2="90" stroke={blue} strokeWidth="2.3" markerEnd="url(#ss-tri-arr)" />
        <text x="86" y="108" fontSize="12" fontWeight="700" fill={stroke}>A⃗</text>
        <text x="122" y="54" fontSize="12" fontWeight="700" fill={stroke}>B⃗</text>
        <text x="48" y="54" fontSize="12" fontWeight="700" fill={stroke}>C⃗</text>
      </svg>
    );
  }

  if (variant === 'VEC_MIRROR_REFLECT') {
    return (
      <svg viewBox="0 0 210 112" className={`block w-full max-w-[220px] ${className}`} role="img" aria-label="Reflection on a plane mirror with unit vectors">
        <defs>
          <marker id="ss-mir-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill={blue} />
          </marker>
        </defs>
        <line x1="20" y1="90" x2="190" y2="90" stroke={stroke} strokeWidth="2.2" />
        {[30, 50, 70, 90, 110, 130, 150, 170].map((x) => (
          <line key={x} x1={x} y1="90" x2={x - 7} y2="100" stroke={stroke} strokeWidth="1.2" opacity="0.65" />
        ))}
        <line x1="105" y1="90" x2="105" y2="16" stroke={stroke} strokeWidth="1.6" strokeDasharray="4 3" markerEnd="url(#ss-mir-arr)" />
        <line x1="45" y1="26" x2="105" y2="90" stroke={blue} strokeWidth="2.2" markerEnd="url(#ss-mir-arr)" />
        <line x1="105" y1="90" x2="165" y2="26" stroke={blue} strokeWidth="2.2" markerEnd="url(#ss-mir-arr)" />
        <text x="109" y="18" fontSize="11" fontWeight="700" fill={stroke}>n̂</text>
        <text x="56" y="64" fontSize="11" fontWeight="700" fill={blue}>ê₁</text>
        <text x="142" y="64" fontSize="11" fontWeight="700" fill={blue}>ê₂</text>
        <text x="86" y="76" fontSize="10" fontWeight="700" fill={stroke}>θ₁</text>
        <text x="112" y="76" fontSize="10" fontWeight="700" fill={stroke}>θ₂</text>
      </svg>
    );
  }

  if (variant === 'VEC_TORQUE_OP') {
    return (
      <svg viewBox="0 0 180 118" className={`block w-full max-w-[190px] ${className}`} role="img" aria-label="Torque vector diagram at point P from O">
        <defs>
          <marker id="ss-trq-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill={blue} />
          </marker>
        </defs>
        <line x1="40" y1="94" x2="122" y2="62" stroke={blue} strokeWidth="2.3" markerEnd="url(#ss-trq-arr)" />
        <line x1="122" y1="62" x2="122" y2="14" stroke={blue} strokeWidth="2.3" markerEnd="url(#ss-trq-arr)" />
        <circle cx="40" cy="94" r="3.5" fill={stroke} />
        <circle cx="122" cy="62" r="3.5" fill={stroke} />
        <text x="24" y="100" fontSize="11.5" fontWeight="700" fill={stroke}>O</text>
        <text x="128" y="66" fontSize="11.5" fontWeight="700" fill={stroke}>P</text>
        <text x="78" y="72" fontSize="11.5" fontWeight="700" fill={blue}>r⃗</text>
        <text x="128" y="24" fontSize="11.5" fontWeight="700" fill={blue}>F⃗</text>
      </svg>
    );
  }

  if (variant === 'CHEM_ANTIVIRAL_P') {
    // Simplified skeletal diagram of 5-iodo-2'-deoxyuridine-type nucleoside analogue (C9H10FIN2O5 / MW ~372)
    return (
      <svg viewBox="0 0 210 132" className={`block w-full max-w-[220px] ${className}`} role="img" aria-label="Antiviral compound P skeletal structure">
        {/* Pyrimidine ring */}
        <polygon points="88,24 114,34 114,60 88,70 62,60 62,34" fill="none" stroke={teal} strokeWidth="1.9" />
        {/* Substituents on pyrimidine */}
        <line x1="88" y1="24" x2="88" y2="10" stroke={stroke} strokeWidth="1.6" />
        <text x="84" y="9" fontSize="10.5" fontWeight="700" fill={stroke}>O</text>
        <line x1="62" y1="34" x2="48" y2="26" stroke={stroke} strokeWidth="1.6" />
        <text x="40" y="27" fontSize="10.5" fontWeight="700" fill={stroke}>I</text>
        <text x="117" y="49" fontSize="9.5" fontWeight="700" fill={stroke}>NH</text>
        <line x1="114" y1="60" x2="128" y2="66" stroke={stroke} strokeWidth="1.6" />
        <text x="131" y="69" fontSize="10" fontWeight="700" fill={stroke}>O</text>
        <line x1="88" y1="70" x2="104" y2="82" stroke={stroke} strokeWidth="1.6" />
        {/* Sugar ring (furanose) */}
        <polygon points="74,88 104,88 112,110 89,122 66,110" fill="none" stroke={teal} strokeWidth="1.9" />
        <text x="85" y="84" fontSize="9.5" fontWeight="700" fill={stroke}>O</text>
        <line x1="66" y1="110" x2="50" y2="118" stroke={stroke} strokeWidth="1.6" />
        <text x="34" y="122" fontSize="9.5" fontWeight="700" fill={stroke}>HO</text>
        <line x1="112" y1="110" x2="128" y2="116" stroke={stroke} strokeWidth="1.6" />
        <text x="131" y="120" fontSize="10" fontWeight="700" fill={stroke}>F</text>
        <line x1="74" y1="88" x2="56" y2="78" stroke={stroke} strokeWidth="1.6" />
        <text x="36" y="80" fontSize="9.5" fontWeight="700" fill={stroke}>HO</text>
      </svg>
    );
  }

  // ───────── CHEMICAL BONDING DIAGRAMS ─────────
  const amber = '#D97706';
  const rose = '#DB2777';

  if (variant === 'CB_ZERO_OVERLAP_A') {
    return (
      <svg viewBox="0 0 210 96" className={`block w-44 h-20 ${className}`} role="img" aria-label="px and py along z-axis zero overlap">
        <line x1="16" y1="48" x2="194" y2="48" stroke={stroke} strokeWidth="1.6" />
        <polyline points="186,43 194,48 186,53" fill="none" stroke={stroke} strokeWidth="1.5" />
        <text x="196" y="51" fontSize="10" fontWeight="700" fill={stroke}>z</text>
        {/* px vertical */}
        <ellipse cx="64" cy="28" rx="9" ry="19" fill="none" stroke={amber} strokeWidth="1.9" />
        <ellipse cx="64" cy="68" rx="9" ry="19" fill="none" stroke={amber} strokeWidth="1.9" />
        <text x="64" y="32" fontSize="10" fontWeight="700" fill={amber} textAnchor="middle">+</text>
        <text x="64" y="72" fontSize="10" fontWeight="700" fill={amber} textAnchor="middle">−</text>
        <text x="64" y="94" fontSize="9.5" fontWeight="700" fill={stroke} textAnchor="middle">pₓ</text>
        {/* py tilted */}
        <g transform="rotate(32 132 48)">
          <ellipse cx="132" cy="28" rx="9" ry="19" fill="none" stroke={amber} strokeWidth="1.9" />
          <ellipse cx="132" cy="68" rx="9" ry="19" fill="none" stroke={amber} strokeWidth="1.9" />
          <text x="132" y="32" fontSize="10" fontWeight="700" fill={amber} textAnchor="middle">+</text>
          <text x="132" y="72" fontSize="10" fontWeight="700" fill={amber} textAnchor="middle">−</text>
        </g>
        <text x="132" y="94" fontSize="9.5" fontWeight="700" fill={stroke} textAnchor="middle">pᵧ</text>
      </svg>
    );
  }

  if (variant === 'CB_ZERO_OVERLAP_B') {
    return (
      <svg viewBox="0 0 220 76" className={`block w-48 h-16 ${className}`} role="img" aria-label="pz and s orbital along z-axis">
        <line x1="10" y1="38" x2="206" y2="38" stroke={stroke} strokeWidth="1.4" strokeDasharray="4 3" />
        <polyline points="198,33 206,38 198,43" fill="none" stroke={stroke} strokeWidth="1.5" />
        <text x="208" y="42" fontSize="10" fontWeight="700" fill={stroke}>z</text>
        <path d="M 32 38 C 32 22, 68 22, 82 38 C 68 54, 32 54, 32 38 Z" fill="none" stroke={amber} strokeWidth="1.9" />
        <path d="M 82 38 C 96 22, 132 22, 132 38 C 132 54, 96 54, 82 38 Z" fill="none" stroke={amber} strokeWidth="1.9" />
        <text x="58" y="42" fontSize="11" fontWeight="700" fill={amber} textAnchor="middle">+</text>
        <text x="108" y="42" fontSize="11" fontWeight="700" fill={amber} textAnchor="middle">−</text>
        <circle cx="164" cy="38" r="18" fill="none" stroke={amber} strokeWidth="1.9" />
        <text x="164" y="42" fontSize="11" fontWeight="700" fill={amber} textAnchor="middle">+</text>
      </svg>
    );
  }

  if (variant === 'CB_ZERO_OVERLAP_C') {
    return (
      <svg viewBox="0 0 180 96" className={`block w-40 h-20 ${className}`} role="img" aria-label="px and px sideways overlap along z-axis">
        <line x1="20" y1="48" x2="154" y2="48" stroke={stroke} strokeWidth="1.5" />
        <polyline points="146,43 154,48 146,53" fill="none" stroke={stroke} strokeWidth="1.5" />
        <text x="158" y="51" fontSize="10" fontWeight="700" fill={stroke}>z</text>
        <ellipse cx="70" cy="28" rx="9" ry="19" fill="none" stroke={amber} strokeWidth="1.9" />
        <ellipse cx="70" cy="68" rx="9" ry="19" fill="none" stroke={amber} strokeWidth="1.9" />
        <ellipse cx="86" cy="28" rx="9" ry="19" fill="none" stroke={blue} strokeWidth="1.9" />
        <ellipse cx="86" cy="68" rx="9" ry="19" fill="none" stroke={blue} strokeWidth="1.9" />
        <text x="78" y="29" fontSize="9.5" fontWeight="700" fill={stroke} textAnchor="middle">+</text>
        <text x="78" y="72" fontSize="9.5" fontWeight="700" fill={stroke} textAnchor="middle">−</text>
        <text x="70" y="94" fontSize="9" fontWeight="700" fill={stroke} textAnchor="middle">pₓ</text>
        <text x="88" y="94" fontSize="9" fontWeight="700" fill={stroke} textAnchor="middle">pₓ</text>
      </svg>
    );
  }

  if (variant === 'CB_LEWIS_CO2_A' || variant === 'CB_LEWIS_CO2_B' || variant === 'CB_LEWIS_CO2_C') {
    const label =
      variant === 'CB_LEWIS_CO2_A'
        ? ':Ö⁻ — C ≡ O⁺:'
        : variant === 'CB_LEWIS_CO2_B'
          ? ':Ö = C = Ö:'
          : ':O ≡ C — Ö:';
    return (
      <svg viewBox="0 0 180 44" className={`block w-40 h-10 ${className}`} role="img" aria-label={`CO2 Lewis structure ${label}`}>
        <text x="90" y="26" fontSize="14" fontWeight="700" fill={stroke} textAnchor="middle">{label}</text>
      </svg>
    );
  }

  if (variant === 'CB_OVERLAP_SIGMA_PI') {
    return (
      <svg viewBox="0 0 320 74" className={`block w-full max-w-[320px] ${className}`} role="img" aria-label="Head-on sigma vs sideways pi vs delta orbital overlap">
        {/* Sigma */}
        <line x1="12" y1="32" x2="96" y2="32" stroke={stroke} strokeWidth="1.2" strokeDasharray="3 3" />
        <circle cx="34" cy="32" r="13" fill="none" stroke={amber} strokeWidth="1.8" />
        <ellipse cx="64" cy="32" rx="19" ry="9" fill="none" stroke={amber} strokeWidth="1.8" />
        <text x="54" y="62" fontSize="10" fontWeight="700" fill={stroke} textAnchor="middle">σ (head-on)</text>
        {/* Pi */}
        <line x1="118" y1="32" x2="202" y2="32" stroke={stroke} strokeWidth="1.2" strokeDasharray="3 3" />
        <ellipse cx="148" cy="20" rx="7" ry="12" fill="none" stroke={blue} strokeWidth="1.8" />
        <ellipse cx="148" cy="44" rx="7" ry="12" fill="none" stroke={blue} strokeWidth="1.8" />
        <ellipse cx="168" cy="20" rx="7" ry="12" fill="none" stroke={blue} strokeWidth="1.8" />
        <ellipse cx="168" cy="44" rx="7" ry="12" fill="none" stroke={blue} strokeWidth="1.8" />
        <text x="160" y="62" fontSize="10" fontWeight="700" fill={stroke} textAnchor="middle">π (lateral)</text>
        {/* Delta */}
        <rect x="236" y="16" width="22" height="32" rx="4" fill="none" stroke={teal} strokeWidth="1.7" />
        <rect x="264" y="16" width="22" height="32" rx="4" fill="none" stroke={teal} strokeWidth="1.7" />
        <line x1="258" y1="22" x2="264" y2="22" stroke={teal} strokeWidth="1.4" strokeDasharray="2 2" />
        <line x1="258" y1="42" x2="264" y2="42" stroke={teal} strokeWidth="1.4" strokeDasharray="2 2" />
        <text x="261" y="62" fontSize="10" fontWeight="700" fill={stroke} textAnchor="middle">δ (4-lobe)</text>
      </svg>
    );
  }

  // ───────── IUPAC SKELETAL DIAGRAMS ─────────
  if (variant === 'IUPAC_MORPHOLINE_Q2') {
    return (
      <svg viewBox="0 0 210 92" className={`block w-full max-w-[210px] ${className}`} role="img" aria-label="Substituted morpholine ring structure">
        {/* Ring: O at bottom, N at top-right */}
        <polyline points="68,66 44,50 44,24 68,12 94,24 94,50 76,66" fill="none" stroke={rose} strokeWidth="2.2" strokeLinejoin="round" />
        <text x="72" y="75" fontSize="11.5" fontWeight="800" fill={stroke} textAnchor="middle">O</text>
        <text x="97" y="25" fontSize="11.5" fontWeight="800" fill={stroke}>N</text>
        {/* gem-dimethyl on left C */}
        <line x1="44" y1="24" x2="22" y2="14" stroke={rose} strokeWidth="2" />
        <line x1="44" y1="24" x2="22" y2="34" stroke={rose} strokeWidth="2" />
        {/* ethyl on N */}
        <line x1="108" y1="22" x2="128" y2="32" stroke={rose} strokeWidth="2" />
        <line x1="128" y1="32" x2="152" y2="18" stroke={rose} strokeWidth="2" />
        {/* methyl on N */}
        <line x1="104" y1="28" x2="104" y2="48" stroke={rose} strokeWidth="2" />
        {/* methyl on top ring */}
        <line x1="68" y1="12" x2="68" y2="2" stroke={rose} strokeWidth="1.8" opacity="0" />
      </svg>
    );
  }

  if (variant === 'IUPAC_PYRENE_Q6') {
    return (
      <svg viewBox="0 0 180 120" className={`block w-36 h-24 ${className}`} role="img" aria-label="Pyrene polycyclic aromatic ring">
        <g fill="none" stroke={rose} strokeWidth="2">
          {/* Top ring */}
          <polygon points="90,8 110,20 110,42 90,54 70,42 70,20" />
          <circle cx="90" cy="31" r="11" strokeWidth="1.4" />
          {/* Middle-left */}
          <polygon points="70,42 90,54 90,76 70,88 50,76 50,54" />
          <circle cx="70" cy="65" r="11" strokeWidth="1.4" />
          {/* Middle-right */}
          <polygon points="110,42 130,54 130,76 110,88 90,76 90,54" />
          <circle cx="110" cy="65" r="11" strokeWidth="1.4" />
          {/* Bottom */}
          <polygon points="90,76 110,88 110,110 90,118 70,110 70,88" />
          <circle cx="90" cy="98" r="10" strokeWidth="1.4" />
        </g>
      </svg>
    );
  }

  if (variant === 'IUPAC_OXADIAZINE_Q9') {
    return (
      <svg viewBox="0 0 150 92" className={`block w-36 h-20 ${className}`} role="img" aria-label="1,3,5-oxadiazine ring with O and two NH">
        <polyline points="68,18 46,32 46,56" fill="none" stroke={rose} strokeWidth="2.1" />
        <polyline points="82,18 104,32 104,56" fill="none" stroke={rose} strokeWidth="2.1" />
        <polyline points="56,66 75,78 94,66" fill="none" stroke={rose} strokeWidth="2.1" />
        <text x="75" y="19" fontSize="12" fontWeight="800" fill={stroke} textAnchor="middle">O</text>
        <text x="41" y="67" fontSize="11.5" fontWeight="800" fill={stroke} textAnchor="middle">HN</text>
        <text x="109" y="67" fontSize="11.5" fontWeight="800" fill={stroke} textAnchor="middle">NH</text>
      </svg>
    );
  }

  if (variant === 'IUPAC_CYCLOHEXANEDIONE_Q22') {
    return (
      <svg viewBox="0 0 160 112" className={`block w-36 h-24 ${className}`} role="img" aria-label="5-methylcyclohexane-1,3-dione structure">
        <polygon points="72,28 102,44 102,76 72,92 42,76 42,44" fill="none" stroke={rose} strokeWidth="2.1" />
        {/* Methyl at C4/C5 */}
        <line x1="42" y1="44" x2="20" y2="30" stroke={rose} strokeWidth="2" />
        {/* C=O at top */}
        <line x1="69" y1="28" x2="69" y2="10" stroke={rose} strokeWidth="1.9" />
        <line x1="75" y1="28" x2="75" y2="10" stroke={rose} strokeWidth="1.9" />
        <text x="72" y="9" fontSize="11" fontWeight="800" fill={stroke} textAnchor="middle">O</text>
        {/* C=O at bottom-right */}
        <line x1="100" y1="73" x2="119" y2="85" stroke={rose} strokeWidth="1.9" />
        <line x1="103" y1="79" x2="122" y2="91" stroke={rose} strokeWidth="1.9" />
        <text x="128" y="96" fontSize="11" fontWeight="800" fill={stroke}>O</text>
      </svg>
    );
  }

  if (variant === 'IUPAC_BENZYL_ESTER_Q24') {
    return (
      <svg viewBox="0 0 260 96" className={`block w-full max-w-[260px] ${className}`} role="img" aria-label="Cyclohexylmethyl cyclohexanecarboxylate">
        <polygon points="24,42 46,30 68,42 68,68 46,80 24,68" fill="none" stroke={rose} strokeWidth="2" />
        <line x1="68" y1="42" x2="94" y2="28" stroke={rose} strokeWidth="2" />
        {/* C=O */}
        <line x1="91" y1="29" x2="91" y2="12" stroke={rose} strokeWidth="1.8" />
        <line x1="97" y1="29" x2="97" y2="12" stroke={rose} strokeWidth="1.8" />
        <text x="94" y="10" fontSize="10.5" fontWeight="800" fill={stroke} textAnchor="middle">O</text>
        {/* -O-CH2- */}
        <line x1="94" y1="28" x2="116" y2="42" stroke={rose} strokeWidth="2" />
        <text x="120" y="47" fontSize="10.5" fontWeight="800" fill={stroke}>O</text>
        <line x1="130" y1="44" x2="146" y2="44" stroke={rose} strokeWidth="2" />
        <text x="160" y="47" fontSize="10.5" fontWeight="700" fill={stroke} textAnchor="middle">CH₂</text>
        <line x1="175" y1="44" x2="192" y2="44" stroke={rose} strokeWidth="2" />
        <polygon points="192,42 214,30 236,42 236,68 214,80 192,68" fill="none" stroke={rose} strokeWidth="2" />
      </svg>
    );
  }

  // ───────── WORK, POWER & ENERGY DIAGRAMS ─────────
  if (variant === 'WPE_SPRING_HANG') {
    return (
      <svg viewBox="0 0 180 140" className={`block w-44 h-32 ${className}`} role="img" aria-label="Vertical hanging spring with 10 kg mass and downward force F">
        <line x1="36" y1="16" x2="114" y2="16" stroke={stroke} strokeWidth="2.4" />
        {[44, 56, 68, 80, 92, 104].map((x) => (
          <line key={x} x1={x} y1="16" x2={x + 6} y2="8" stroke={stroke} strokeWidth="1.2" opacity="0.7" />
        ))}
        <polyline points="75,16 75,26 65,32 85,40 65,48 85,56 65,64 85,72 75,78 75,88" fill="none" stroke={blue} strokeWidth="2.1" strokeLinejoin="round" />
        <text x="92" y="54" fontSize="10.5" fontWeight="700" fill={stroke}>k = 100 N/m</text>
        <rect x="61" y="88" width="28" height="22" rx="3" fill="none" stroke={stroke} strokeWidth="2" />
        <text x="95" y="103" fontSize="10.5" fontWeight="700" fill={stroke}>10 kg</text>
        <line x1="75" y1="110" x2="75" y2="128" stroke={blue} strokeWidth="2.2" />
        <polyline points="70,122 75,129 80,122" fill="none" stroke={blue} strokeWidth="2" />
        <text x="75" y="138" fontSize="10.5" fontWeight="800" fill={blue} textAnchor="middle">F</text>
      </svg>
    );
  }

  if (variant === 'WPE_BLOCK_WEDGE') {
    return (
      <svg viewBox="0 0 180 118" className={`block w-44 h-28 ${className}`} role="img" aria-label="Block m stationary on moving wedge M with angle theta">
        <line x1="20" y1="98" x2="150" y2="98" stroke={stroke} strokeWidth="2.2" />
        {[28, 42, 56, 70, 84, 98, 112, 126, 140].map((x) => (
          <line key={x} x1={x} y1="98" x2={x - 7} y2="108" stroke={stroke} strokeWidth="1.2" opacity="0.6" />
        ))}
        <polygon points="48,98 48,22 108,98" fill="none" stroke={stroke} strokeWidth="2.1" />
        <g transform="rotate(51 64 42)">
          <rect x="52" y="24" width="22" height="16" rx="2" fill="none" stroke={blue} strokeWidth="2" />
          <text x="63" y="36" fontSize="10" fontWeight="700" fill={blue} textAnchor="middle">m</text>
        </g>
        <text x="62" y="76" fontSize="11.5" fontWeight="700" fill={stroke}>M</text>
        <text x="89" y="93" fontSize="10.5" fontWeight="700" fill={stroke}>θ</text>
        <line x1="94" y1="74" x2="128" y2="74" stroke={blue} strokeWidth="2.1" />
        <polyline points="122,69 129,74 122,79" fill="none" stroke={blue} strokeWidth="2" />
        <text x="134" y="78" fontSize="11" fontWeight="700" fill={blue}>v</text>
      </svg>
    );
  }

  if (variant === 'WPE_VERT_CIRCLE_PROJ') {
    return (
      <svg viewBox="0 0 210 112" className={`block w-52 h-28 ${className}`} role="img" aria-label="Vertical circle breaking at highest point B with parabolic path to C">
        <line x1="16" y1="92" x2="196" y2="92" stroke={stroke} strokeWidth="1.8" />
        <circle cx="88" cy="58" r="34" fill="none" stroke={stroke} strokeWidth="1.9" />
        <line x1="88" y1="24" x2="88" y2="92" stroke={stroke} strokeWidth="1.5" strokeDasharray="3 3" />
        <path d="M 88 24 Q 134 24 166 92" fill="none" stroke={blue} strokeWidth="2.2" />
        <line x1="88" y1="24" x2="120" y2="24" stroke={blue} strokeWidth="1.9" />
        <polyline points="114,20 121,24 114,28" fill="none" stroke={blue} strokeWidth="1.8" />
        <line x1="56" y1="92" x2="86" y2="92" stroke={blue} strokeWidth="1.9" />
        <text x="48" y="96" fontSize="9.5" fontWeight="700" fill={blue}>vₐ</text>
        <text x="124" y="24" fontSize="9.5" fontWeight="700" fill={blue}>vᵦ</text>
        <text x="88" y="16" fontSize="10.5" fontWeight="700" fill={stroke} textAnchor="middle">B</text>
        <text x="88" y="106" fontSize="10.5" fontWeight="700" fill={stroke} textAnchor="middle">A</text>
        <text x="168" y="106" fontSize="10.5" fontWeight="700" fill={stroke} textAnchor="middle">C</text>
      </svg>
    );
  }

  if (variant === 'WPE_CHAIN_TABLE') {
    return (
      <svg viewBox="0 0 180 124" className={`block w-44 h-28 ${className}`} role="img" aria-label="Uniform chain on table with hanging block M pulled by force F">
        <polyline points="26,30 128,30 128,112" fill="none" stroke={stroke} strokeWidth="2.2" />
        {[30, 44, 58, 72, 86, 100, 114].map((x) => (
          <line key={x} x1={x} y1="30" x2={x - 5} y2="38" stroke={stroke} strokeWidth="1.2" opacity="0.65" />
        ))}
        {/* Chain links horizontal */}
        {[46, 62, 78, 94, 110].map((x) => (
          <rect key={x} x={x} y="23" width="12" height="5" rx="2" fill="none" stroke={blue} strokeWidth="1.6" />
        ))}
        {/* Chain links vertical */}
        {[34, 48, 62, 76, 88].map((y) => (
          <rect key={y} x="131" y={y} width="5" height="11" rx="2" fill="none" stroke={blue} strokeWidth="1.6" />
        ))}
        <rect x="125" y="100" width="18" height="16" rx="2" fill="none" stroke={stroke} strokeWidth="2" />
        <text x="134" y="112" fontSize="9.5" fontWeight="700" fill={stroke} textAnchor="middle">M</text>
        <line x1="46" y1="25" x2="22" y2="25" stroke={blue} strokeWidth="2" />
        <polyline points="28,21 21,25 28,29" fill="none" stroke={blue} strokeWidth="1.8" />
        <text x="18" y="21" fontSize="10" fontWeight="800" fill={blue}>F</text>
      </svg>
    );
  }

  if (variant === 'WPE_SPRING_PEDESTAL') {
    return (
      <svg viewBox="0 0 180 132" className={`block w-44 h-32 ${className}`} role="img" aria-label="Mass M falling from height H onto vertical spring pedestal">
        <rect x="64" y="12" width="38" height="22" rx="3" fill="none" stroke={stroke} strokeWidth="2" />
        <text x="83" y="27" fontSize="11" fontWeight="700" fill={stroke} textAnchor="middle">M</text>
        <line x1="83" y1="34" x2="83" y2="54" stroke={blue} strokeWidth="1.9" />
        <polyline points="78,48 83,55 88,48" fill="none" stroke={blue} strokeWidth="1.8" />
        <line x1="56" y1="62" x2="110" y2="62" stroke={stroke} strokeWidth="2.4" />
        <polyline points="83,62 83,70 71,76 95,84 71,92 95,100 71,108 83,114" fill="none" stroke={blue} strokeWidth="2" strokeLinejoin="round" />
        <line x1="46" y1="116" x2="120" y2="116" stroke={stroke} strokeWidth="2.4" />
        {[52, 64, 76, 88, 100, 112].map((x) => (
          <line key={x} x1={x} y1="116" x2={x - 5} y2="124" stroke={stroke} strokeWidth="1.2" opacity="0.6" />
        ))}
        <line x1="126" y1="34" x2="126" y2="62" stroke={stroke} strokeWidth="1.4" />
        <text x="134" y="52" fontSize="10.5" fontWeight="700" fill={stroke}>H</text>
      </svg>
    );
  }

  if (variant === 'WPE_TWO_DISCS_SPRING') {
    return (
      <svg viewBox="0 0 140 128" className={`block w-36 h-32 ${className}`} role="img" aria-label="Two discs connected by vertical spring on horizontal surface">
        <rect x="44" y="16" width="52" height="10" rx="2" fill="none" stroke={stroke} strokeWidth="2" />
        <polyline points="70,26 70,34 56,42 84,52 56,62 84,72 56,82 84,92 70,100" fill="none" stroke={blue} strokeWidth="2.1" strokeLinejoin="round" />
        <rect x="44" y="100" width="52" height="10" rx="2" fill="none" stroke={stroke} strokeWidth="2" />
        <line x1="28" y1="112" x2="112" y2="112" stroke={stroke} strokeWidth="2.2" />
        {[34, 46, 58, 70, 82, 94, 106].map((x) => (
          <line key={x} x1={x} y1="112" x2={x - 5} y2="120" stroke={stroke} strokeWidth="1.2" opacity="0.65" />
        ))}
      </svg>
    );
  }

  if (variant === 'WPE_PULL_THETA') {
    return (
      <svg viewBox="0 0 210 92" className={`block w-48 h-20 ${className}`} role="img" aria-label="Block pulled by force F at angle theta">
        <line x1="18" y1="74" x2="192" y2="74" stroke={stroke} strokeWidth="2.2" />
        <rect x="52" y="42" width="44" height="32" rx="3" fill="none" stroke={stroke} strokeWidth="2" />
        <line x1="96" y1="56" x2="148" y2="56" stroke={stroke} strokeWidth="1.4" strokeDasharray="3 3" />
        <line x1="96" y1="56" x2="146" y2="26" stroke={blue} strokeWidth="2.2" />
        <polyline points="139,25 147,26 144,33" fill="none" stroke={blue} strokeWidth="1.9" />
        <text x="150" y="24" fontSize="11" fontWeight="800" fill={blue}>F</text>
        <path d="M 118 56 A 22 22 0 0 0 115 45" fill="none" stroke={stroke} strokeWidth="1.4" />
        <text x="122" y="51" fontSize="10" fontWeight="700" fill={stroke}>θ</text>
      </svg>
    );
  }

  if (variant === 'WPE_INCLINE_SPRING_PULLEY') {
    return (
      <svg viewBox="0 0 220 120" className={`block w-56 h-28 ${className}`} role="img" aria-label="Block B on 30 degree incline linked by spring and pulley to block A">
        <line x1="18" y1="102" x2="204" y2="102" stroke={stroke} strokeWidth="2.2" />
        <polyline points="42,102 104,36 192,36" fill="none" stroke={stroke} strokeWidth="2.2" />
        <circle cx="104" cy="36" r="6" fill="var(--surface-card)" stroke={stroke} strokeWidth="1.9" />
        {/* Block A */}
        <rect x="152" y="16" width="26" height="16" rx="2" fill="none" stroke={blue} strokeWidth="2" />
        <text x="165" y="28" fontSize="10" fontWeight="700" fill={blue} textAnchor="middle">A</text>
        <line x1="104" y1="30" x2="152" y2="24" stroke={blue} strokeWidth="1.8" />
        {/* Spring + B on incline */}
        <line x1="99" y1="34" x2="78" y2="56" stroke={blue} strokeWidth="1.8" />
        <polyline points="78,56 72,62 64,62 66,70 58,70 60,78 52,82" fill="none" stroke={blue} strokeWidth="1.8" />
        <g transform="rotate(-47 46 86)">
          <rect x="34" y="76" width="22" height="16" rx="2" fill="none" stroke={blue} strokeWidth="2" />
          <text x="45" y="88" fontSize="10" fontWeight="700" fill={blue} textAnchor="middle">B</text>
        </g>
        <text x="64" y="96" fontSize="10" fontWeight="700" fill={stroke}>30°</text>
        <text x="108" y="16" fontSize="9.5" fontWeight="700" fill={stroke} textAnchor="middle">k = 1 kN/m</text>
      </svg>
    );
  }

  if (variant === 'WPE_PENDULUM_THETA') {
    return (
      <svg viewBox="0 0 150 120" className={`block w-36 h-28 ${className}`} role="img" aria-label="Simple pendulum bob M in vertical circle of radius L">
        <circle cx="75" cy="60" r="40" fill="none" stroke={stroke} strokeWidth="1.9" />
        <line x1="75" y1="20" x2="75" y2="100" stroke={stroke} strokeWidth="1.3" strokeDasharray="3 3" />
        <line x1="75" y1="60" x2="106" y2="85" stroke={blue} strokeWidth="2" />
        <circle cx="75" cy="60" r="2.8" fill={stroke} />
        <text x="75" y="14" fontSize="10.5" fontWeight="700" fill={stroke} textAnchor="middle">B</text>
        <text x="75" y="114" fontSize="10.5" fontWeight="700" fill={stroke} textAnchor="middle">A</text>
        <text x="82" y="80" fontSize="10" fontWeight="700" fill={stroke}>θ</text>
        <text x="62" y="64" fontSize="10.5" fontWeight="700" fill={stroke}>L</text>
        <line x1="75" y1="100" x2="100" y2="100" stroke={blue} strokeWidth="2" />
        <polyline points="94,96 101,100 94,104" fill="none" stroke={blue} strokeWidth="1.8" />
        <text x="108" y="103" fontSize="10.5" fontWeight="800" fill={blue}>V</text>
      </svg>
    );
  }

  if (variant === 'WPE_MAN_INCLINE') {
    return (
      <svg viewBox="0 0 190 112" className={`block w-48 h-28 ${className}`} role="img" aria-label="Man pulling 25 kg block up 37 degree inclined plane">
        <line x1="16" y1="96" x2="176" y2="96" stroke={stroke} strokeWidth="2.2" />
        <polygon points="30,96 146,20 146,96" fill="none" stroke={stroke} strokeWidth="2.1" />
        <g transform="rotate(-33 58 78)">
          <rect x="44" y="64" width="24" height="18" rx="2" fill="none" stroke={blue} strokeWidth="2" />
          <text x="56" y="77" fontSize="8.5" fontWeight="700" fill={blue} textAnchor="middle">25</text>
        </g>
        <line x1="68" y1="68" x2="100" y2="48" stroke={blue} strokeWidth="1.9" />
        {/* stick man */}
        <circle cx="106" cy="30" r="4.5" fill="none" stroke={stroke} strokeWidth="1.8" />
        <line x1="106" y1="35" x2="102" y2="48" stroke={stroke} strokeWidth="1.8" />
        <line x1="102" y1="48" x2="112" y2="44" stroke={stroke} strokeWidth="1.8" />
        <text x="56" y="92" fontSize="10" fontWeight="700" fill={stroke}>37°</text>
      </svg>
    );
  }

  if (variant === 'WPE_UX_GRAPH') {
    return (
      <svg viewBox="0 0 190 98" className={`block w-48 h-24 ${className}`} role="img" aria-label="Potential energy U(x) rising linearly from 0 to a then staying constant">
        <line x1="28" y1="78" x2="170" y2="78" stroke={stroke} strokeWidth="1.8" />
        <line x1="28" y1="78" x2="28" y2="14" stroke={stroke} strokeWidth="1.8" />
        <polyline points="28,78 86,28 156,28" fill="none" stroke={blue} strokeWidth="2.5" strokeLinejoin="round" />
        <line x1="86" y1="28" x2="86" y2="78" stroke={stroke} strokeWidth="1.3" strokeDasharray="3 3" />
        <text x="86" y="92" fontSize="10.5" fontWeight="700" fill={stroke} textAnchor="middle">a</text>
        <text x="174" y="81" fontSize="10.5" fontWeight="700" fill={stroke}>x</text>
        <text x="20" y="20" fontSize="10.5" fontWeight="700" fill={stroke} textAnchor="end">U(x)</text>
      </svg>
    );
  }

  if (variant.startsWith('WPE_FX_')) {
    return (
      <svg viewBox="0 0 130 78" className={`block w-32 h-[74px] ${className}`} role="img" aria-label={`Force vs x graph ${variant}`}>
        <line x1="24" y1="42" x2="118" y2="42" stroke={stroke} strokeWidth="1.6" />
        <line x1="24" y1="10" x2="24" y2="70" stroke={stroke} strokeWidth="1.6" />
        <line x1="66" y1="22" x2="66" y2="62" stroke={stroke} strokeWidth="1.1" strokeDasharray="3 3" opacity="0.55" />
        <text x="66" y="54" fontSize="9" fontWeight="700" fill={stroke} textAnchor="middle">a</text>
        <text x="120" y="45" fontSize="9" fontWeight="700" fill={stroke}>x</text>
        <text x="24" y="9" fontSize="8.5" fontWeight="700" fill={stroke} textAnchor="middle">F</text>
        {variant === 'WPE_FX_A' && <polyline points="24,60 66,60 66,42 110,42" fill="none" stroke={blue} strokeWidth="2.4" />}
        {variant === 'WPE_FX_B' && <polyline points="24,62 66,42 110,42" fill="none" stroke={blue} strokeWidth="2.4" />}
        {variant === 'WPE_FX_C' && <polyline points="24,58 66,58 66,42 110,42" fill="none" stroke={blue} strokeWidth="2.4" />}
        {variant === 'WPE_FX_D' && <polyline points="24,22 66,22 66,42 110,42" fill="none" stroke={blue} strokeWidth="2.4" />}
      </svg>
    );
  }

  if (variant.startsWith('WPE_WV_')) {
    return (
      <svg viewBox="0 0 120 74" className={`block w-28 h-[68px] ${className}`} role="img" aria-label={`Work vs speed graph ${variant}`}>
        <line x1="20" y1="58" x2="110" y2="58" stroke={stroke} strokeWidth="1.6" />
        <line x1="20" y1="58" x2="20" y2="10" stroke={stroke} strokeWidth="1.6" />
        <text x="10" y="20" fontSize="9" fontWeight="700" fill={stroke}>W</text>
        <text x="106" y="70" fontSize="9" fontWeight="700" fill={stroke}>v</text>
        {variant === 'WPE_WV_A' && <line x1="20" y1="58" x2="98" y2="16" stroke={blue} strokeWidth="2.4" />}
        {variant === 'WPE_WV_B' && <line x1="20" y1="28" x2="98" y2="28" stroke={blue} strokeWidth="2.4" />}
        {variant === 'WPE_WV_C' && <path d="M 20 58 Q 34 22 98 16" fill="none" stroke={blue} strokeWidth="2.4" />}
        {variant === 'WPE_WV_D' && <path d="M 20 58 Q 76 54 98 14" fill="none" stroke={blue} strokeWidth="2.4" />}
      </svg>
    );
  }

  if (variant === 'WPE_VERT_TUBE') {
    return (
      <svg viewBox="0 0 160 116" className={`block w-40 h-28 ${className}`} role="img" aria-label="Smooth vertical circular tube of radius R with ball at height h">
        <circle cx="84" cy="56" r="42" fill="none" stroke={stroke} strokeWidth="2" />
        <circle cx="84" cy="56" r="30" fill="none" stroke={stroke} strokeWidth="2" />
        <line x1="84" y1="56" x2="116" y2="80" stroke={stroke} strokeWidth="1.5" />
        <text x="104" y="64" fontSize="10" fontWeight="700" fill={stroke}>R</text>
        <circle cx="62" cy="80" r="5" fill={blue} />
        <line x1="62" y1="80" x2="40" y2="80" stroke={stroke} strokeWidth="1.2" strokeDasharray="3 3" />
        <line x1="40" y1="80" x2="40" y2="98" stroke={stroke} strokeWidth="1.5" />
        <text x="32" y="92" fontSize="10" fontWeight="700" fill={stroke}>h</text>
        <text x="76" y="91" fontSize="10" fontWeight="700" fill={blue}>v</text>
      </svg>
    );
  }

  if (variant === 'WPE_INCLINE_PULL_P') {
    return (
      <svg viewBox="0 0 190 100" className={`block w-48 h-24 ${className}`} role="img" aria-label="Block m pulled up rough incline with power P">
        <line x1="16" y1="84" x2="176" y2="84" stroke={stroke} strokeWidth="2.2" />
        <polygon points="28,84 146,18 146,84" fill="none" stroke={stroke} strokeWidth="2.1" />
        <g transform="rotate(-29 88 50)">
          <rect x="74" y="34" width="26" height="18" rx="2" fill="none" stroke={blue} strokeWidth="2" />
          <text x="87" y="47" fontSize="10" fontWeight="700" fill={blue} textAnchor="middle">m</text>
        </g>
        <line x1="99" y1="36" x2="132" y2="18" stroke={blue} strokeWidth="2.2" />
        <polyline points="124,17 132,18 128,25" fill="none" stroke={blue} strokeWidth="1.8" />
        <text x="136" y="18" fontSize="10.5" fontWeight="800" fill={blue}>P</text>
        <text x="96" y="64" fontSize="10" fontWeight="700" fill={stroke}>μ</text>
        <text x="58" y="80" fontSize="10" fontWeight="700" fill={stroke}>θ</text>
      </svg>
    );
  }

  if (variant === 'WPE_HEMISPHERE') {
    return (
      <svg viewBox="0 0 210 108" className={`block w-52 h-24 ${className}`} role="img" aria-label="Block sliding off horizontal shelf onto circular curve of radius r at angle theta">
        <line x1="20" y1="42" x2="110" y2="42" stroke={stroke} strokeWidth="2.1" />
        <path d="M 110 42 A 54 54 0 0 1 164 96" fill="none" stroke={stroke} strokeWidth="2.1" />
        <rect x="44" y="28" width="18" height="14" rx="2" fill="none" stroke={blue} strokeWidth="2" />
        <line x1="62" y1="35" x2="88" y2="35" stroke={blue} strokeWidth="1.9" />
        <text x="74" y="26" fontSize="10.5" fontWeight="700" fill={blue} textAnchor="middle">v₀</text>
        <line x1="110" y1="42" x2="110" y2="96" stroke={stroke} strokeWidth="1.5" />
        <line x1="110" y1="96" x2="148" y2="57" stroke={blue} strokeWidth="1.7" />
        <text x="108" y="34" fontSize="10" fontWeight="700" fill={stroke} textAnchor="middle">B</text>
        <text x="155" y="54" fontSize="10" fontWeight="700" fill={stroke}>C</text>
        <text x="104" y="106" fontSize="10" fontWeight="700" fill={stroke}>O</text>
        <text x="116" y="76" fontSize="10" fontWeight="700" fill={stroke}>θ</text>
        <text x="102" y="72" fontSize="10" fontWeight="700" fill={stroke}>r</text>
      </svg>
    );
  }

  if (variant === 'WPE_TWO_STRING_PEND') {
    return (
      <svg viewBox="0 0 180 124" className={`block w-44 h-28 ${className}`} role="img" aria-label="Ball held at position A by two light strings swinging to B">
        <line x1="34" y1="16" x2="146" y2="16" stroke={stroke} strokeWidth="2.2" />
        <line x1="34" y1="16" x2="34" y2="112" stroke={stroke} strokeWidth="2.2" />
        <line x1="96" y1="16" x2="96" y2="92" stroke={stroke} strokeWidth="1.3" strokeDasharray="3 3" />
        <line x1="96" y1="16" x2="64" y2="82" stroke={blue} strokeWidth="2" />
        <line x1="34" y1="82" x2="64" y2="82" stroke={stroke} strokeWidth="1.8" />
        <line x1="96" y1="16" x2="128" y2="82" stroke={blue} strokeWidth="2" strokeDasharray="4 3" />
        <circle cx="64" cy="82" r="6" fill={blue} />
        <circle cx="128" cy="82" r="6" fill="none" stroke={blue} strokeWidth="2" />
        <text x="64" y="100" fontSize="10.5" fontWeight="700" fill={stroke} textAnchor="middle">A</text>
        <text x="128" y="100" fontSize="10.5" fontWeight="700" fill={stroke} textAnchor="middle">B</text>
        <text x="86" y="42" fontSize="10" fontWeight="700" fill={stroke}>β</text>
        <text x="101" y="42" fontSize="10" fontWeight="700" fill={stroke}>β</text>
      </svg>
    );
  }

  if (variant === 'WPE_PULLEY_2_1') {
    return (
      <svg viewBox="0 0 150 132" className={`block w-36 h-32 ${className}`} role="img" aria-label="Pulley system with 2 kg and 1 kg blocks">
        <line x1="36" y1="14" x2="114" y2="14" stroke={stroke} strokeWidth="2.4" />
        {/* Fixed upper pulley */}
        <circle cx="88" cy="34" r="12" fill="var(--surface-card)" stroke={stroke} strokeWidth="2" />
        <circle cx="88" cy="34" r="2.6" fill={stroke} />
        <line x1="88" y1="14" x2="88" y2="22" stroke={stroke} strokeWidth="2" />
        {/* Movable lower pulley */}
        <circle cx="64" cy="78" r="12" fill="var(--surface-card)" stroke={stroke} strokeWidth="2" />
        <circle cx="64" cy="78" r="2.6" fill={stroke} />
        {/* Rope */}
        <line x1="52" y1="14" x2="52" y2="78" stroke={blue} strokeWidth="1.9" />
        <line x1="76" y1="34" x2="76" y2="78" stroke={blue} strokeWidth="1.9" />
        <line x1="100" y1="34" x2="100" y2="66" stroke={blue} strokeWidth="1.9" />
        {/* Blocks */}
        <rect x="88" y="66" width="24" height="22" rx="2" fill="none" stroke={stroke} strokeWidth="2" />
        <text x="118" y="81" fontSize="10" fontWeight="700" fill={stroke}>2 kg</text>
        <line x1="64" y1="90" x2="64" y2="102" stroke={blue} strokeWidth="1.9" />
        <rect x="52" y="102" width="24" height="22" rx="2" fill="none" stroke={stroke} strokeWidth="2" />
        <text x="82" y="117" fontSize="10" fontWeight="700" fill={stroke}>1 kg</text>
      </svg>
    );
  }

  if (variant === 'WPE_PIPE_CIRCLE') {
    return (
      <svg viewBox="0 0 210 102" className={`block w-52 h-24 ${className}`} role="img" aria-label="Block M on rough surface connected via smooth pipe to mass m in vertical circle">
        <line x1="18" y1="54" x2="144" y2="54" stroke={stroke} strokeWidth="2" />
        <rect x="34" y="34" width="26" height="18" rx="2" fill="none" stroke={stroke} strokeWidth="2" />
        <text x="47" y="47" fontSize="10" fontWeight="700" fill={stroke} textAnchor="middle">M</text>
        <text x="47" y="68" fontSize="9.5" fontWeight="700" fill={stroke} textAnchor="middle">μ</text>
        <rect x="118" y="40" width="22" height="8" rx="2" fill="none" stroke={stroke} strokeWidth="1.8" />
        <line x1="60" y1="44" x2="162" y2="44" stroke={blue} strokeWidth="1.9" />
        <ellipse cx="162" cy="44" rx="14" ry="30" fill="none" stroke={stroke} strokeWidth="1.7" />
        <line x1="162" y1="44" x2="162" y2="74" stroke={blue} strokeWidth="1.9" />
        <circle cx="162" cy="74" r="4" fill={blue} />
        <text x="168" y="62" fontSize="9.5" fontWeight="700" fill={stroke}>r</text>
        <text x="162" y="88" fontSize="10" fontWeight="700" fill={stroke} textAnchor="middle">m</text>
      </svg>
    );
  }

  if (variant === 'WPE_ROD_CASES') {
    return (
      <svg viewBox="0 0 240 112" className={`block w-60 h-28 ${className}`} role="img" aria-label="Case 1 single massless rod with 2m, Case 2 two-part massless rod with m and m">
        {/* Case 1 */}
        <line x1="36" y1="16" x2="88" y2="16" stroke={stroke} strokeWidth="2.2" />
        <line x1="62" y1="16" x2="62" y2="82" stroke={blue} strokeWidth="2.2" />
        <circle cx="62" cy="82" r="5" fill={blue} />
        <text x="62" y="10" fontSize="9.5" fontWeight="700" fill={stroke} textAnchor="middle">A</text>
        <text x="42" y="86" fontSize="9.5" fontWeight="700" fill={stroke}>2m</text>
        <text x="72" y="86" fontSize="9.5" fontWeight="700" fill={stroke}>C</text>
        <text x="62" y="104" fontSize="9.5" fontWeight="700" fill={stroke} textAnchor="middle">Case (1)</text>
        {/* Case 2 */}
        <line x1="150" y1="16" x2="202" y2="16" stroke={stroke} strokeWidth="2.2" />
        <line x1="176" y1="16" x2="176" y2="82" stroke={blue} strokeWidth="2.2" />
        <circle cx="176" cy="49" r="5" fill={blue} />
        <circle cx="176" cy="82" r="5" fill={blue} />
        <text x="158" y="52" fontSize="9.5" fontWeight="700" fill={stroke}>B</text>
        <text x="186" y="52" fontSize="9.5" fontWeight="700" fill={stroke}>m</text>
        <text x="158" y="86" fontSize="9.5" fontWeight="700" fill={stroke}>C</text>
        <text x="186" y="86" fontSize="9.5" fontWeight="700" fill={stroke}>m</text>
        <text x="176" y="104" fontSize="9.5" fontWeight="700" fill={stroke} textAnchor="middle">Case (2)</text>
      </svg>
    );
  }

  if (variant === 'WPE_SWING_4M') {
    return (
      <svg viewBox="0 0 220 112" className={`block w-56 h-28 ${className}`} role="img" aria-label="4m block on table tied over pulley to swinging mass m at 60 degrees">
        <line x1="20" y1="36" x2="128" y2="36" stroke={stroke} strokeWidth="2.2" />
        <rect x="34" y="18" width="32" height="18" rx="2" fill="none" stroke={stroke} strokeWidth="2" />
        <text x="50" y="31" fontSize="10" fontWeight="700" fill={stroke} textAnchor="middle">4m</text>
        <circle cx="132" cy="36" r="6" fill="var(--surface-card)" stroke={stroke} strokeWidth="1.9" />
        <line x1="66" y1="28" x2="132" y2="30" stroke={blue} strokeWidth="1.9" />
        <line x1="138" y1="36" x2="138" y2="92" stroke={stroke} strokeWidth="1.3" strokeDasharray="3 3" />
        <line x1="138" y1="36" x2="178" y2="82" stroke={blue} strokeWidth="2" />
        <path d="M 104 82 A 54 54 0 0 0 184 78" fill="none" stroke={stroke} strokeWidth="1.3" strokeDasharray="3 3" />
        <rect x="132" y="88" width="12" height="10" rx="1.5" fill="none" stroke={stroke} strokeWidth="1.8" />
        <text x="138" y="108" fontSize="9.5" fontWeight="700" fill={stroke} textAnchor="middle">B</text>
        <rect x="172" y="76" width="12" height="10" rx="1.5" fill="none" stroke={blue} strokeWidth="1.8" />
        <text x="184" y="96" fontSize="9.5" fontWeight="700" fill={stroke}>A</text>
        <text x="148" y="64" fontSize="9.5" fontWeight="700" fill={stroke}>60°</text>
      </svg>
    );
  }

  if (variant === 'WPE_CART_SPRING') {
    return (
      <svg viewBox="0 0 220 96" className={`block w-52 h-24 ${className}`} role="img" aria-label="Mass M attached to spring k on cart accelerating right with a">
        <line x1="18" y1="82" x2="202" y2="82" stroke={stroke} strokeWidth="2.2" />
        <rect x="38" y="48" width="144" height="14" rx="2" fill="none" stroke={stroke} strokeWidth="2" />
        <circle cx="64" cy="72" r="9" fill="none" stroke={stroke} strokeWidth="2" />
        <circle cx="156" cy="72" r="9" fill="none" stroke={stroke} strokeWidth="2" />
        <rect x="44" y="24" width="24" height="24" rx="2" fill="none" stroke={stroke} strokeWidth="2" />
        <text x="56" y="40" fontSize="10.5" fontWeight="700" fill={stroke} textAnchor="middle">M</text>
        <polyline points="68,36 78,36 84,26 92,46 100,26 108,46 116,26 122,36 132,36" fill="none" stroke={blue} strokeWidth="2" strokeLinejoin="round" />
        <text x="100" y="20" fontSize="10.5" fontWeight="700" fill={blue} textAnchor="middle">k</text>
        <rect x="132" y="20" width="6" height="28" fill={stroke} />
        <line x1="150" y1="36" x2="180" y2="36" stroke={blue} strokeWidth="2.1" />
        <polyline points="174,31 181,36 174,41" fill="none" stroke={blue} strokeWidth="1.9" />
        <text x="165" y="28" fontSize="10.5" fontWeight="700" fill={blue} textAnchor="middle">a</text>
      </svg>
    );
  }

  if (variant === 'WPE_LOOP_TRACK') {
    return (
      <svg viewBox="0 0 210 116" className={`block w-52 h-28 ${className}`} role="img" aria-label="Track from height h terminating in vertical loop of radius R with points A, B, C">
        <line x1="20" y1="98" x2="186" y2="98" stroke={stroke} strokeWidth="1.4" strokeDasharray="3 3" />
        <line x1="42" y1="22" x2="42" y2="98" stroke={stroke} strokeWidth="1.8" />
        <path d="M 42 22 C 62 28, 72 68, 92 74 C 108 78, 118 98, 136 98" fill="none" stroke={stroke} strokeWidth="2.1" />
        <circle cx="136" cy="70" r="28" fill="none" stroke={blue} strokeWidth="2.1" />
        <text x="34" y="64" fontSize="10.5" fontWeight="700" fill={stroke}>h</text>
        <text x="42" y="16" fontSize="10" fontWeight="700" fill={stroke} textAnchor="middle">O</text>
        <text x="136" y="36" fontSize="10.5" fontWeight="700" fill={stroke} textAnchor="middle">A</text>
        <text x="136" y="112" fontSize="10.5" fontWeight="700" fill={stroke} textAnchor="middle">B</text>
        <text x="172" y="74" fontSize="10.5" fontWeight="700" fill={stroke}>C</text>
        <line x1="136" y1="70" x2="112" y2="86" stroke={stroke} strokeWidth="1.4" />
        <text x="120" y="72" fontSize="9.5" fontWeight="700" fill={stroke}>R</text>
      </svg>
    );
  }

  if (variant === 'WPE_ACC_WEDGE') {
    return (
      <svg viewBox="0 0 180 118" className={`block w-44 h-28 ${className}`} role="img" aria-label="Elevator box with rough wedge accelerating upward at a">
        <rect x="46" y="18" width="84" height="84" fill="none" stroke={stroke} strokeWidth="2" />
        <polygon points="46,102 130,52 130,102" fill="none" stroke={stroke} strokeWidth="1.9" />
        <g transform="rotate(-31 86 72)">
          <rect x="74" y="56" width="22" height="16" rx="2" fill="none" stroke={blue} strokeWidth="2" />
        </g>
        <text x="64" y="98" fontSize="10" fontWeight="700" fill={stroke}>θ</text>
        <line x1="142" y1="76" x2="142" y2="42" stroke={blue} strokeWidth="2.1" />
        <polyline points="137,48 142,41 147,48" fill="none" stroke={blue} strokeWidth="1.9" />
        <text x="150" y="64" fontSize="10.5" fontWeight="700" fill={blue}>a</text>
      </svg>
    );
  }

  if (variant === 'WPE_AX_UX_GRAPHS') {
    return (
      <svg viewBox="0 0 320 114" className={`block w-full max-w-[320px] ${className}`} role="img" aria-label="a(x) and U(x) graphs from x=0 to x=8 m">
        {/* a-x graph */}
        <line x1="36" y1="88" x2="144" y2="88" stroke={stroke} strokeWidth="1.6" />
        <line x1="36" y1="88" x2="36" y2="18" stroke={stroke} strokeWidth="1.6" />
        <polyline points="36,36 74,36 112,88" fill="none" stroke={blue} strokeWidth="2.3" />
        <line x1="74" y1="36" x2="74" y2="88" stroke={stroke} strokeWidth="1.1" strokeDasharray="3 3" />
        <text x="24" y="40" fontSize="9.5" fontWeight="700" fill={stroke}>2</text>
        <text x="74" y="102" fontSize="9.5" fontWeight="700" fill={stroke} textAnchor="middle">4</text>
        <text x="112" y="102" fontSize="9.5" fontWeight="700" fill={stroke} textAnchor="middle">8</text>
        <text x="36" y="13" fontSize="9.5" fontWeight="700" fill={stroke} textAnchor="middle">a (m/s²)</text>
        <text x="148" y="92" fontSize="9.5" fontWeight="700" fill={stroke}>x</text>
        {/* U-x graph */}
        <line x1="196" y1="54" x2="306" y2="54" stroke={stroke} strokeWidth="1.6" />
        <line x1="196" y1="98" x2="196" y2="16" stroke={stroke} strokeWidth="1.6" />
        <line x1="196" y1="26" x2="278" y2="82" stroke={blue} strokeWidth="2.3" />
        <line x1="278" y1="54" x2="278" y2="82" stroke={stroke} strokeWidth="1.1" strokeDasharray="3 3" />
        <text x="180" y="30" fontSize="9" fontWeight="700" fill={stroke}>+120</text>
        <text x="180" y="86" fontSize="9" fontWeight="700" fill={stroke}>−120</text>
        <text x="236" y="49" fontSize="9" fontWeight="700" fill={stroke} textAnchor="middle">4</text>
        <text x="278" y="49" fontSize="9" fontWeight="700" fill={stroke} textAnchor="middle">8</text>
        <text x="196" y="12" fontSize="9.5" fontWeight="700" fill={stroke} textAnchor="middle">U (J)</text>
        <text x="309" y="57" fontSize="9.5" fontWeight="700" fill={stroke}>x</text>
      </svg>
    );
  }

  if (variant === 'WPE_INCLINE_PEND') {
    return (
      <svg viewBox="0 0 190 98" className={`block w-48 h-24 ${className}`} role="img" aria-label="Pendulum swinging on smooth wedge accelerating horizontally at a">
        <line x1="24" y1="80" x2="146" y2="80" stroke={stroke} strokeWidth="2" />
        <polygon points="34,80 108,80 108,28" fill="none" stroke={stroke} strokeWidth="2" />
        <line x1="108" y1="28" x2="152" y2="28" stroke={stroke} strokeWidth="1.8" />
        <line x1="152" y1="28" x2="152" y2="80" stroke={stroke} strokeWidth="1.8" />
        <line x1="108" y1="80" x2="152" y2="80" stroke={stroke} strokeWidth="1.8" />
        <circle cx="88" cy="58" r="14" fill="none" stroke={blue} strokeWidth="1.7" />
        <line x1="88" y1="44" x2="88" y2="72" stroke={blue} strokeWidth="1.6" />
        <text x="102" y="76" fontSize="9.5" fontWeight="700" fill={stroke}>θ</text>
        <line x1="118" y1="88" x2="148" y2="88" stroke={blue} strokeWidth="1.9" />
        <polyline points="142,84 149,88 142,92" fill="none" stroke={blue} strokeWidth="1.7" />
        <text x="133" y="96" fontSize="9.5" fontWeight="700" fill={blue} textAnchor="middle">a</text>
      </svg>
    );
  }

  if (variant === 'WPE_TWO_HORIZ_SPRINGS') {
    return (
      <svg viewBox="0 0 180 124" className={`block w-44 h-28 ${className}`} role="img" aria-label="Particle pulled perpendicular between two horizontal springs anchored at A and B">
        <rect x="30" y="16" width="120" height="92" fill="none" stroke={stroke} strokeWidth="1.8" />
        <circle cx="90" cy="16" r="3" fill={stroke} />
        <circle cx="90" cy="108" r="3" fill={stroke} />
        <line x1="30" y1="62" x2="150" y2="62" stroke={stroke} strokeWidth="1.2" strokeDasharray="3 3" />
        <polyline points="90,16 96,26 102,38 110,36 108,48 118,48 122,62" fill="none" stroke={blue} strokeWidth="1.8" />
        <polyline points="90,108 96,98 102,86 110,88 108,76 118,76 122,62" fill="none" stroke={blue} strokeWidth="1.8" />
        <rect x="118" y="56" width="10" height="12" rx="1.5" fill={blue} />
        <text x="90" y="11" fontSize="10" fontWeight="700" fill={stroke} textAnchor="middle">A</text>
        <text x="90" y="121" fontSize="10" fontWeight="700" fill={stroke} textAnchor="middle">B</text>
        <text x="80" y="60" fontSize="9.5" fontWeight="700" fill={stroke}>O</text>
        <text x="133" y="66" fontSize="9.5" fontWeight="700" fill={stroke}>P</text>
        <text x="106" y="72" fontSize="9" fontWeight="700" fill={stroke}>x</text>
        <text x="48" y="42" fontSize="9.5" fontWeight="700" fill={stroke}>L</text>
        <text x="48" y="88" fontSize="9.5" fontWeight="700" fill={stroke}>L</text>
      </svg>
    );
  }

  if (variant === 'WPE_VERT_PEND_SLACK') {
    return (
      <svg viewBox="0 0 140 112" className={`block w-36 h-28 ${className}`} role="img" aria-label="Pendulum of length l given horizontal velocity sqrt(kgl) at lowest point">
        <circle cx="70" cy="54" r="38" fill="none" stroke={stroke} strokeWidth="1.9" />
        <line x1="70" y1="54" x2="70" y2="92" stroke={stroke} strokeWidth="1.8" />
        <circle cx="70" cy="54" r="3" fill={stroke} />
        <circle cx="70" cy="92" r="4" fill={blue} />
        <line x1="70" y1="92" x2="100" y2="92" stroke={blue} strokeWidth="2" />
        <polyline points="94,88 101,92 94,96" fill="none" stroke={blue} strokeWidth="1.8" />
        <text x="60" y="54" fontSize="10" fontWeight="700" fill={stroke}>O</text>
        <text x="62" y="76" fontSize="10" fontWeight="700" fill={stroke}>ℓ</text>
        <text x="104" y="104" fontSize="9.5" fontWeight="700" fill={blue} textAnchor="middle">v=√(kgℓ)</text>
      </svg>
    );
  }

  if (variant === 'WPE_CURVED_ROAD') {
    return (
      <svg viewBox="0 0 210 88" className={`block w-52 h-20 ${className}`} role="img" aria-label="Car curving along road from A (r=400 m) through B to C (r=80 m)">
        <path d="M 18 58 Q 62 72 104 42 Q 146 12 192 44" fill="none" stroke={stroke} strokeWidth="2.2" />
        <path d="M 24 72 Q 66 86 108 56 Q 150 26 196 58" fill="none" stroke={stroke} strokeWidth="2.2" />
        <circle cx="42" cy="67" r="3.5" fill={blue} />
        <circle cx="104" cy="49" r="3.5" fill={blue} />
        <circle cx="158" cy="36" r="3.5" fill={blue} />
        <text x="42" y="83" fontSize="9.5" fontWeight="700" fill={stroke} textAnchor="middle">A</text>
        <text x="104" y="65" fontSize="9.5" fontWeight="700" fill={stroke} textAnchor="middle">B</text>
        <text x="158" y="25" fontSize="9.5" fontWeight="700" fill={stroke} textAnchor="middle">C</text>
        <text x="100" y="14" fontSize="9" fontWeight="700" fill={blue} textAnchor="middle">rₐ = 400 m · 200 m</text>
        <text x="166" y="72" fontSize="9" fontWeight="700" fill={blue} textAnchor="middle">r꜀ = 80 m</text>
      </svg>
    );
  }

  if (variant === 'WPE_POWER_X_GRAPH') {
    return (
      <svg viewBox="0 0 180 96" className={`block w-44 h-24 ${className}`} role="img" aria-label="Power vs x linear graph from P=2 W at x=0 to P=4 W at x=10 m">
        <line x1="34" y1="74" x2="152" y2="74" stroke={stroke} strokeWidth="1.8" />
        <line x1="34" y1="74" x2="34" y2="14" stroke={stroke} strokeWidth="1.8" />
        <line x1="34" y1="48" x2="118" y2="24" stroke={blue} strokeWidth="2.4" />
        <line x1="34" y1="24" x2="118" y2="24" stroke={stroke} strokeWidth="1.2" strokeDasharray="3 3" />
        <line x1="118" y1="24" x2="118" y2="74" stroke={stroke} strokeWidth="1.2" strokeDasharray="3 3" />
        <text x="26" y="28" fontSize="9.5" fontWeight="700" fill={stroke} textAnchor="end">4</text>
        <text x="26" y="52" fontSize="9.5" fontWeight="700" fill={stroke} textAnchor="end">2</text>
        <text x="118" y="88" fontSize="9.5" fontWeight="700" fill={stroke} textAnchor="middle">10</text>
        <text x="155" y="77" fontSize="9.5" fontWeight="700" fill={stroke}>x (m)</text>
        <text x="34" y="10" fontSize="9" fontWeight="700" fill={stroke} textAnchor="middle">P (W)</text>
      </svg>
    );
  }

  // Parabola sketches for Quadratic Equations Q44 Match the Column
  return (
    <svg
      viewBox="0 0 120 76"
      className={`block w-28 h-[72px] ${className}`}
      role="img"
      aria-label={`Parabola graph ${variant}`}
    >
      <line x1="10" y1="46" x2="110" y2="46" stroke={stroke} strokeWidth="1.5" />
      <line x1="60" y1="6" x2="60" y2="70" stroke={stroke} strokeWidth="1.5" />
      <text x="112" y="49" fontSize="9.5" fontWeight="700" fill={stroke}>x</text>
      <text x="53" y="11" fontSize="9.5" fontWeight="700" fill={stroke}>y</text>
      <text x="51" y="56" fontSize="8.5" fontWeight="600" fill={stroke}>O</text>
      {variant === 'PARABOLA_P' && (
        <path d="M 52 10 Q 78 50 104 10" fill="none" stroke={accent} strokeWidth="2.3" />
      )}
      {variant === 'PARABOLA_Q' && (
        <path d="M 14 14 Q 36 86 64 26" fill="none" stroke={accent} strokeWidth="2.3" />
      )}
      {variant === 'PARABOLA_R' && (
        <path d="M 22 14 Q 56 88 94 14" fill="none" stroke={accent} strokeWidth="2.3" />
      )}
      {variant === 'PARABOLA_S' && (
        <path d="M 56 64 Q 82 4 108 66" fill="none" stroke={accent} strokeWidth="2.3" />
      )}
    </svg>
  );
};
