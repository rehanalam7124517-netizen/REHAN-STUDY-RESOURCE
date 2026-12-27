import React from 'react';

export type BannerTone =
  | 'blue'
  | 'violet'
  | 'teal'
  | 'amber'
  | 'rose'
  | 'indigo'
  | 'emerald'
  | 'sky';

interface PageBannerProps {
  tone: BannerTone;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  title: string;
  subtitle: string;
  statLabel?: string;
  statValue?: string;
  secondaryStatLabel?: string;
  secondaryStatValue?: string;
  action?: React.ReactNode;
  forceRow?: boolean;
}

const SYMBOLS: Record<BannerTone, string[]> = {
  blue: ['∫', 'v', 'Δ', 'F=ma', 'ω', 'π'],
  violet: ['Σ', 'x²', 'λ', 'eˣ', '∞', 'θ'],
  teal: ['θ', 't', 'ω', 'PV=nRT', 'Δ', 'α'],
  amber: ['π', 'p', 'μ', 'hν', 'σ', 'Ω'],
  rose: ['f(x)', 'e', '∞', '∂', '∇', 'β'],
  indigo: ['∇', 'ħ', 'ψ', 'E=mc²', 'λ', 'Φ'],
  emerald: ['α', 'β', 'γ', 'pH', 'ΔG', 'K'],
  sky: ['%', 'σ', 'n', 'Σx', 'r²', 'π'],
};

export const PageBanner: React.FC<PageBannerProps> = ({
  tone,
  icon: Icon,
  title,
  subtitle,
  statLabel,
  statValue,
  secondaryStatLabel,
  secondaryStatValue,
  action,
  forceRow = false,
}) => {
  const [symA, symB, symC, symD, symE, symF] = SYMBOLS[tone];

  return (
    <section
      className={`ss-banner ss-banner-${tone} ss-banner-sheen relative overflow-hidden rounded-[16px] p-3.5 sm:p-4 flex justify-between gap-2.5 text-white w-full ${
        forceRow ? 'flex-row items-center' : 'flex-col sm:flex-row sm:items-center'
      }`}
    >
      {/* Full-width multi-layered academic geometric SVG collage */}
      <svg
        aria-hidden="true"
        viewBox="0 0 680 150"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none select-none absolute inset-0 w-full h-full opacity-[0.22]"
      >
        <g fill="none" stroke="white" strokeWidth="1.05">
          {/* Fine background coordinate ticks */}
          <line x1="0" y1="75" x2="680" y2="75" strokeDasharray="3 8" strokeOpacity="0.35" />
          <line x1="220" y1="0" x2="220" y2="150" strokeDasharray="3 8" strokeOpacity="0.25" />
          <line x1="480" y1="0" x2="480" y2="150" strokeDasharray="3 8" strokeOpacity="0.25" />

          {/* Left subtle benzene hexagon */}
          <polygon points="48,18 68,29 68,53 48,64 28,53 28,29" strokeOpacity="0.45" />
          <circle cx="48" cy="41" r="9" strokeOpacity="0.4" strokeDasharray="2 3" />

          {/* Center-left flowing sine wave */}
          <path
            d="M110,118 Q155,74 200,118 T290,118 T380,118 T470,118"
            stroke="#99F6E4"
            strokeOpacity="0.55"
            strokeWidth="1.2"
          />

          {/* Constellation polygon */}
          <polyline
            points="160,34 218,18 286,44 352,22 418,52"
            strokeDasharray="4 5"
            strokeOpacity="0.45"
          />

          {/* Right-side orbital atom cluster */}
          <circle cx="595" cy="75" r="56" strokeDasharray="5 6" />
          <circle cx="595" cy="75" r="34" />
          <ellipse cx="595" cy="75" rx="76" ry="22" transform="rotate(-18 595 75)" />
          <ellipse cx="595" cy="75" rx="76" ry="22" transform="rotate(28 595 75)" strokeOpacity="0.65" />
          <circle cx="520" cy="30" r="14" strokeOpacity="0.6" />
          <polygon points="478,94 504,132 456,132" strokeOpacity="0.5" strokeDasharray="3 3" />

          {/* Glowing nodes */}
          <circle cx="645" cy="116" r="4" fill="white" fillOpacity="0.9" stroke="none" />
          <circle cx="516" cy="116" r="3" fill="#FDE68A" fillOpacity="0.95" stroke="none" />
          <circle cx="218" cy="18" r="3" fill="#FDE68A" fillOpacity="0.85" stroke="none" />
          <circle cx="352" cy="22" r="3.5" fill="#99F6E4" fillOpacity="0.85" stroke="none" />
          <circle cx="160" cy="34" r="2.5" fill="white" fillOpacity="0.8" stroke="none" />
          <circle cx="418" cy="52" r="2.5" fill="#F9A8D4" fillOpacity="0.85" stroke="none" />
        </g>

        {/* 4-point sparkles */}
        <path fill="#FDE68A" fillOpacity="0.85" d="M312 62l2.2 5.8 5.8 2.2-5.8 2.2-2.2 5.8-2.2-5.8-5.8-2.2 5.8-2.2z" />
        <path fill="white" fillOpacity="0.85" d="M642 22l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
        <path fill="#99F6E4" fillOpacity="0.85" d="M92 98l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4-1.6-4.4-4.4-1.6 4.4-1.6z" />
        <path fill="#F9A8D4" fillOpacity="0.85" d="M446 28l1.8 4.2 4.2 1.8-4.2 1.8-1.8 4.2-1.8-4.2-4.2-1.8 4.2-1.8z" />

        {/* Academic symbols spanning full width */}
        <text x="128" y="34" fill="white" fillOpacity="0.65" fontSize="15" fontWeight="700">{symA}</text>
        <text x="276" y="132" fill="#FDE68A" fillOpacity="0.72" fontSize="13" fontWeight="700">{symD}</text>
        <text x="386" y="128" fill="white" fillOpacity="0.58" fontSize="16" fontWeight="700">{symE}</text>
        <text x="488" y="42" fill="white" fillOpacity="0.72" fontSize="17" fontWeight="700">{symF}</text>
        <text x="628" y="44" fill="#FDE68A" fillOpacity="0.9" fontSize="15" fontWeight="700">{symB}</text>
        <text x="546" y="132" fill="#99F6E4" fillOpacity="0.85" fontSize="15" fontWeight="700">{symC}</text>
      </svg>

      {/* Top luminous hairline accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/70 to-transparent"
      />

      {/* Soft counter-glow on top-left and radial shimmer on bottom-right */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-10 -top-12 w-36 h-36 rounded-full bg-white/14 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -bottom-12 w-44 h-44 rounded-full bg-white/18 blur-2xl"
      />

      {/* Twinkling micro-sparkles across banner */}
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="pointer-events-none select-none absolute top-2.5 right-[28%] w-3.5 h-3.5 text-[#FDE68A] ss-twinkle"
      >
        <path fill="currentColor" d="M12 1l2.4 7.6L22 11l-7.6 2.4L12 21l-2.4-7.6L2 11l7.6-2.4L12 1z" />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="pointer-events-none select-none absolute bottom-2 left-[42%] w-3 h-3 text-white/80 ss-spark-drift"
      >
        <path fill="currentColor" d="M12 1l2.4 7.6L22 11l-7.6 2.4L12 21l-2.4-7.6L2 11l7.6-2.4L12 1z" />
      </svg>

      {/* Faint academic crest arc behind the right stats cluster */}
      <svg
        aria-hidden="true"
        viewBox="0 0 120 120"
        className="pointer-events-none select-none absolute -right-6 -top-6 w-28 h-28 opacity-[0.14] ss-spin-slow hidden sm:block"
      >
        <circle cx="60" cy="60" r="46" fill="none" stroke="white" strokeWidth="1.2" strokeDasharray="5 7" />
        <circle cx="60" cy="14" r="3" fill="#FDE68A" />
        <circle cx="106" cy="60" r="2.5" fill="#99F6E4" />
      </svg>

      <div className="relative z-10 flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/22 border border-white/40 ring-4 ring-white/10 backdrop-blur-sm flex items-center justify-center shrink-0 shadow-md">
          <Icon size={19} strokeWidth={2.15} className="text-white" />
        </div>
        <div className="min-w-0 space-y-0.5">
          <h2 className="font-display text-[17.5px] sm:text-[20px] font-bold tracking-tight leading-tight text-white">
            {title}
          </h2>
          <p className="text-[12px] sm:text-[12.5px] text-white/88 leading-snug max-w-xl">
            {subtitle}
          </p>
        </div>
      </div>

      <div
        className={`relative z-10 flex gap-2 shrink-0 ${
          forceRow ? 'w-auto flex-row items-center gap-3' : 'w-full sm:w-auto flex-col sm:flex-row sm:items-center sm:gap-3'
        }`}
      >
        {(statValue || secondaryStatValue) && (
          <div
            className={`tabular-nums px-3.5 rounded-2xl bg-white/14 border border-white/24 backdrop-blur-md shadow-sm ${
              forceRow ? 'w-auto py-2' : 'w-full sm:w-auto py-2.5 sm:py-2'
            } ${
              statValue && secondaryStatValue
                ? forceRow
                  ? 'flex items-center gap-3.5'
                  : 'grid grid-cols-2 sm:flex sm:items-center sm:gap-3.5'
                : forceRow
                  ? 'flex items-center justify-end'
                  : 'flex items-center justify-center sm:justify-end'
            }`}
          >
            {statValue && (
              <div className={forceRow ? 'text-right px-0 min-w-0' : 'text-center sm:text-right px-2 sm:px-0 min-w-0'}>
                <div className={`font-display font-bold leading-none text-white ${forceRow ? 'text-[21px]' : 'text-[18px] sm:text-[21px]'}`}>
                  {statValue}
                </div>
                {statLabel && (
                  <div className="text-[10px] font-medium text-white/85 mt-1 whitespace-nowrap">
                    {statLabel}
                  </div>
                )}
              </div>
            )}
            {secondaryStatValue && (
              <div
                className={`border-l border-white/28 min-w-0 ${
                  forceRow ? 'text-right pl-3.5' : 'text-center sm:text-right px-2 sm:px-0 sm:pl-3.5'
                }`}
              >
                <div className={`font-display font-bold leading-none text-[#FDE68A] ${forceRow ? 'text-[21px]' : 'text-[18px] sm:text-[21px]'}`}>
                  {secondaryStatValue}
                </div>
                {secondaryStatLabel && (
                  <div className="text-[10px] font-medium text-white/85 mt-1 whitespace-nowrap">
                    {secondaryStatLabel}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
        {action && <div className="w-full sm:w-auto flex">{action}</div>}
      </div>
    </section>
  );
};
