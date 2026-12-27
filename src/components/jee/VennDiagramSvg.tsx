import React, { useId } from 'react';
import type { VennVariant } from '../../types/practiceSheet';

interface VennDiagramSvgProps {
  variant: VennVariant;
  className?: string;
  universalLabel?: 'U' | 'X';
  solid?: boolean;
}

/**
 * Crisp inline SVG Venn diagram renderer supporting 2-set and 3-set regions
 * in both Light and Dark mode without any blurry raster PDF crops.
 */
export const VennDiagramSvg: React.FC<VennDiagramSvgProps> = ({
  variant,
  className = 'w-full max-w-[200px]',
  universalLabel = 'U',
  solid = false,
}) => {
  const uid = useId().replace(/:/g, '');
  const hatchId = `vh-${uid}`;
  const clipA = `ca-${uid}`;
  const clipB = `cb-${uid}`;
  const clipC = `cc-${uid}`;
  const maskOnlyA = `moa-${uid}`;
  const maskOnlyB = `mob-${uid}`;
  const maskNoInter = `mni-${uid}`;
  const maskNoOnlyB = `mnob-${uid}`;

  const fillStyle = solid ? '#4F46E5' : `url(#${hatchId})`;
  const strokeColor = 'var(--text-primary)';

  // 3-circle diagram for Q50: A ∩ (B ∪ C)
  if (variant === 'A_INTER_B_UNION_C') {
    const ax = 80;
    const ay = 52;
    const cx = 56;
    const cy = 92;
    const bx = 104;
    const by = 92;
    const r = 34;

    return (
      <svg
        viewBox="0 0 160 144"
        className={`block ${className}`}
        role="img"
        aria-label="Three-set Venn diagram A, B, C"
      >
        <defs>
          <pattern
            id={hatchId}
            width="6"
            height="6"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="6" height="6" fill="rgba(79, 70, 229, 0.16)" />
            <line x1="0" y1="0" x2="0" y2="6" stroke="#4F46E5" strokeWidth="1.8" />
          </pattern>
          <clipPath id={clipA}>
            <circle cx={ax} cy={ay} r={r} />
          </clipPath>
          <clipPath id={clipB}>
            <circle cx={bx} cy={by} r={r} />
          </clipPath>
          <clipPath id={clipC}>
            <circle cx={cx} cy={cy} r={r} />
          </clipPath>
        </defs>

        {/* Shade A ∩ B and A ∩ C (union gives A ∩ (B ∪ C)) */}
        <g clipPath={`url(#${clipA})`}>
          <circle cx={bx} cy={by} r={r} fill={fillStyle} />
          <circle cx={cx} cy={cy} r={r} fill={fillStyle} />
        </g>

        <circle cx={ax} cy={ay} r={r} fill="none" stroke={strokeColor} strokeWidth="1.8" />
        <circle cx={bx} cy={by} r={r} fill="none" stroke={strokeColor} strokeWidth="1.8" />
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={strokeColor} strokeWidth="1.8" />

        <text x={ax} y={13} textAnchor="middle" fontSize="13" fontWeight="700" fill={strokeColor}>
          A
        </text>
        <text x={cx - 34} y={120} textAnchor="middle" fontSize="13" fontWeight="700" fill={strokeColor}>
          C
        </text>
        <text x={bx + 34} y={120} textAnchor="middle" fontSize="13" fontWeight="700" fill={strokeColor}>
          B
        </text>
      </svg>
    );
  }

  // Standard 2-circle diagram inside universal rectangle
  const ax = 68;
  const bx = 112;
  const cy = 58;
  const r = 34;

  return (
    <svg
      viewBox="0 0 190 112"
      className={`block ${className}`}
      role="img"
      aria-label={`Venn diagram ${variant}`}
    >
      <defs>
        <pattern
          id={hatchId}
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-45)"
        >
          <rect width="6" height="6" fill="rgba(79, 70, 229, 0.14)" />
          <line x1="0" y1="0" x2="0" y2="6" stroke="#4F46E5" strokeWidth="1.8" />
        </pattern>
        <clipPath id={clipA}>
          <circle cx={ax} cy={cy} r={r} />
        </clipPath>
        <mask id={maskOnlyA}>
          <rect x="0" y="0" width="190" height="112" fill="white" />
          <circle cx={bx} cy={cy} r={r} fill="black" />
        </mask>
        <mask id={maskOnlyB}>
          <rect x="0" y="0" width="190" height="112" fill="white" />
          <circle cx={ax} cy={cy} r={r} fill="black" />
        </mask>
        <mask id={maskNoInter}>
          <rect x="0" y="0" width="190" height="112" fill="white" />
          <g clipPath={`url(#${clipA})`}>
            <circle cx={bx} cy={cy} r={r} fill="black" />
          </g>
        </mask>
        <mask id={maskNoOnlyB}>
          <rect x="0" y="0" width="190" height="112" fill="white" />
          <circle cx={bx} cy={cy} r={r} fill="black" mask={`url(#${maskOnlyB})`} />
        </mask>
        <mask id={`mio-${uid}`}>
          <rect x="0" y="0" width="190" height="112" fill="white" />
          <circle cx={ax} cy={cy} r={r} fill="black" mask={`url(#${maskOnlyA})`} />
          <circle cx={bx} cy={cy} r={r} fill="black" mask={`url(#${maskOnlyB})`} />
        </mask>
      </defs>

      {/* Transparent universal box outline */}
      <rect
        x="8"
        y="10"
        width="164"
        height="94"
        rx="6"
        fill="transparent"
        stroke={strokeColor}
        strokeWidth="1.7"
      />

      {/* Shaded target region */}
      {variant === 'A_MINUS_B' && (
        <circle cx={ax} cy={cy} r={r} fill={fillStyle} mask={`url(#${maskOnlyA})`} />
      )}
      {variant === 'B_MINUS_A' && (
        <circle cx={bx} cy={cy} r={r} fill={fillStyle} mask={`url(#${maskOnlyB})`} />
      )}
      {variant === 'A_SYM_DIFF_B' && (
        <g mask={`url(#${maskNoInter})`}>
          <circle cx={ax} cy={cy} r={r} fill={fillStyle} />
          <circle cx={bx} cy={cy} r={r} fill={fillStyle} />
        </g>
      )}
      {variant === 'A_INTER_B' && (
        <g clipPath={`url(#${clipA})`}>
          <circle cx={bx} cy={cy} r={r} fill={fillStyle} />
        </g>
      )}
      {variant === 'A_FULL' && <circle cx={ax} cy={cy} r={r} fill={fillStyle} />}
      {variant === 'B_FULL' && <circle cx={bx} cy={cy} r={r} fill={fillStyle} />}
      {variant === 'COMP_INTER_2' && (
        <rect
          x="8"
          y="10"
          width="164"
          height="94"
          rx="6"
          fill={fillStyle}
          mask={`url(#${maskNoInter})`}
        />
      )}
      {variant === 'COMP_B_MINUS_A' && (
        <rect
          x="8"
          y="10"
          width="164"
          height="94"
          rx="6"
          fill={fillStyle}
          mask={`url(#${maskNoOnlyB})`}
        />
      )}
      {variant === 'INTER_PLUS_OUTSIDE' && (
        <rect
          x="8"
          y="10"
          width="164"
          height="94"
          rx="6"
          fill={fillStyle}
          mask={`url(#mio-${uid})`}
        />
      )}

      {/* Circle outlines on top */}
      <circle cx={ax} cy={cy} r={r} fill="none" stroke={strokeColor} strokeWidth="1.7" />
      <circle cx={bx} cy={cy} r={r} fill="none" stroke={strokeColor} strokeWidth="1.7" />

      {/* Labels */}
      <text x="20" y="25" fontSize="11.5" fontWeight="700" fill={strokeColor}>
        {universalLabel === 'X' ? 'X' : ''}
      </text>
      {universalLabel !== 'X' && (
        <text x="176" y="22" fontSize="11.5" fontWeight="700" fill={strokeColor}>
          U
        </text>
      )}
      <text x={ax - 22} y={cy - 36} textAnchor="middle" fontSize="11.5" fontWeight="700" fill={strokeColor}>
        A
      </text>
      <text x={bx + 22} y={cy - 36} textAnchor="middle" fontSize="11.5" fontWeight="700" fill={strokeColor}>
        B
      </text>
    </svg>
  );
};
