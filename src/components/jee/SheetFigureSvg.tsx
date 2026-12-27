import React from 'react';
import type { SheetFigureVariant } from '../../types/practiceSheet';

interface SheetFigureSvgProps {
  variant: SheetFigureVariant;
  className?: string;
}

/**
 * Crisp transparent inline SVG figures for non-Venn math diagrams
 * (number lines, parabola sketches) supporting both Light and Dark mode.
 */
export const SheetFigureSvg: React.FC<SheetFigureSvgProps> = ({
  variant,
  className = 'w-full max-w-[280px]',
}) => {
  const stroke = 'var(--text-primary)';
  const accent = '#6D28D9';

  if (variant === 'NUMBER_LINE_Q72') {
    return (
      <svg
        viewBox="0 0 340 88"
        className={`block ${className}`}
        role="img"
        aria-label="Number line showing open circles at -5 and 5, closed circles at -2 and 2"
      >
        {/* Main axis */}
        <line x1="18" y1="48" x2="322" y2="48" stroke={stroke} strokeWidth="2.2" />
        {/* Left & right arrowheads */}
        <polyline points="26,42 18,48 26,54" fill="none" stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
        <polyline points="314,42 322,48 314,54" fill="none" stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />

        {/* Shaded brackets above [-5,-2] and [2,5] */}
        <line x1="68" y1="22" x2="128" y2="22" stroke={accent} strokeWidth="2.6" />
        <line x1="68" y1="22" x2="68" y2="48" stroke={accent} strokeWidth="1.8" strokeDasharray="3 3" />
        <line x1="128" y1="22" x2="128" y2="48" stroke={accent} strokeWidth="1.8" strokeDasharray="3 3" />

        <line x1="212" y1="22" x2="272" y2="22" stroke={accent} strokeWidth="2.6" />
        <line x1="212" y1="22" x2="212" y2="48" stroke={accent} strokeWidth="1.8" strokeDasharray="3 3" />
        <line x1="272" y1="22" x2="272" y2="48" stroke={accent} strokeWidth="1.8" strokeDasharray="3 3" />

        {/* Tick marks */}
        {[68, 128, 212, 272].map((x) => (
          <line key={x} x1={x} y1="43" x2={x} y2="53" stroke={stroke} strokeWidth="2" />
        ))}

        {/* Open circles at -5 and 5; Filled circles at -2 and 2 */}
        <circle cx="68" cy="22" r="4.8" fill="var(--surface-canvas)" stroke={accent} strokeWidth="2.2" />
        <circle cx="128" cy="22" r="4.8" fill={accent} stroke={accent} strokeWidth="2" />
        <circle cx="212" cy="22" r="4.8" fill={accent} stroke={accent} strokeWidth="2" />
        <circle cx="272" cy="22" r="4.8" fill="var(--surface-canvas)" stroke={accent} strokeWidth="2.2" />

        {/* Labels */}
        <text x="18" y="72" fontSize="13" fontWeight="700" fill={stroke} textAnchor="middle">−∞</text>
        <text x="68" y="72" fontSize="13" fontWeight="700" fill={stroke} textAnchor="middle">−5</text>
        <text x="128" y="72" fontSize="13" fontWeight="700" fill={stroke} textAnchor="middle">−2</text>
        <text x="212" y="72" fontSize="13" fontWeight="700" fill={stroke} textAnchor="middle">2</text>
        <text x="272" y="72" fontSize="13" fontWeight="700" fill={stroke} textAnchor="middle">5</text>
        <text x="320" y="72" fontSize="13" fontWeight="700" fill={stroke} textAnchor="middle">+∞</text>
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
      {/* Axes */}
      <line x1="10" y1="46" x2="110" y2="46" stroke={stroke} strokeWidth="1.5" />
      <line x1="60" y1="6" x2="60" y2="70" stroke={stroke} strokeWidth="1.5" />
      <text x="112" y="49" fontSize="9.5" fontWeight="700" fill={stroke}>x</text>
      <text x="53" y="11" fontSize="9.5" fontWeight="700" fill={stroke}>y</text>
      <text x="51" y="56" fontSize="8.5" fontWeight="600" fill={stroke}>O</text>

      {variant === 'PARABOLA_P' && (
        // Opens up, D < 0, vertex in Q1 (a,b,c > 0? Wait: graph P is entirely above x-axis, vertex to right of y-axis)
        <path d="M 52 10 Q 78 50 104 10" fill="none" stroke={accent} strokeWidth="2.3" />
      )}
      {variant === 'PARABOLA_Q' && (
        // Opens up, D > 0, both roots negative (vertex to left of y-axis, y-intercept positive)
        <path d="M 14 14 Q 36 86 64 26" fill="none" stroke={accent} strokeWidth="2.3" />
      )}
      {variant === 'PARABOLA_R' && (
        // Opens up, D > 0, one negative & one positive root (vertex near origin/left, below x-axis)
        <path d="M 22 14 Q 56 88 94 14" fill="none" stroke={accent} strokeWidth="2.3" />
      )}
      {variant === 'PARABOLA_S' && (
        // Opens down, D > 0, both roots positive, y-intercept negative (a < 0, c < 0, b > 0)
        <path d="M 56 64 Q 82 4 108 66" fill="none" stroke={accent} strokeWidth="2.3" />
      )}
    </svg>
  );
};
