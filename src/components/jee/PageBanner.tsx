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
}

const SYMBOLS: Record<BannerTone, string[]> = {
  blue: ['∫', 'v', 'Δ'],
  violet: ['Σ', 'x²', 'λ'],
  teal: ['θ', 't', 'ω'],
  amber: ['π', 'p', 'μ'],
  rose: ['f(x)', 'e', '∞'],
  indigo: ['∇', 'ħ', 'ψ'],
  emerald: ['α', 'β', 'γ'],
  sky: ['%', 'σ', 'n'],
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
}) => {
  const [symA, symB, symC] = SYMBOLS[tone];

  return (
    <section
      className={`ss-banner ss-banner-${tone} relative overflow-hidden rounded-[22px] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-white`}
    >
      {/* Decorative geometric academic SVG art */}
      <svg
        aria-hidden="true"
        viewBox="0 0 320 140"
        className="pointer-events-none select-none absolute right-0 top-0 h-full w-auto opacity-[0.18]"
      >
        <g fill="none" stroke="white" strokeWidth="1.2">
          <circle cx="260" cy="70" r="56" strokeDasharray="5 6" />
          <circle cx="260" cy="70" r="34" />
          <ellipse cx="260" cy="70" rx="74" ry="22" transform="rotate(-18 260 70)" />
          <circle cx="195" cy="30" r="14" />
          <circle cx="305" cy="112" r="4" fill="white" fillOpacity="0.85" stroke="none" />
          <circle cx="188" cy="112" r="3" fill="#FDE68A" fillOpacity="0.9" stroke="none" />
        </g>
        <text x="148" y="46" fill="white" fillOpacity="0.7" fontSize="18" fontWeight="600">
          {symA}
        </text>
        <text x="292" y="34" fill="#FDE68A" fillOpacity="0.85" fontSize="16" fontWeight="600">
          {symB}
        </text>
        <text x="218" y="126" fill="#99F6E4" fillOpacity="0.8" fontSize="15" fontWeight="600">
          {symC}
        </text>
      </svg>

      <div className="relative z-10 flex items-center gap-4 min-w-0">
        <div className="w-12 h-12 rounded-full bg-white/18 border border-white/28 backdrop-blur-sm flex items-center justify-center shrink-0 shadow-sm">
          <Icon size={22} strokeWidth={2.1} className="text-white" />
        </div>
        <div className="min-w-0 space-y-1">
          <h2 className="font-display text-[20px] sm:text-[23px] font-bold tracking-tight leading-tight text-white">
            {title}
          </h2>
          <p className="text-[12.5px] sm:text-[13px] text-white/85 leading-snug max-w-xl">
            {subtitle}
          </p>
        </div>
      </div>

      <div className="relative z-10 flex items-center flex-wrap gap-3 sm:gap-5 shrink-0">
        {(statValue || secondaryStatValue) && (
          <div className="flex items-center gap-4 tabular-nums">
            {statValue && (
              <div className="text-left sm:text-right">
                <div className="font-display text-[22px] font-bold leading-none text-white">
                  {statValue}
                </div>
                {statLabel && (
                  <div className="text-[11px] font-medium text-white/80 mt-0.5 whitespace-nowrap">
                    {statLabel}
                  </div>
                )}
              </div>
            )}
            {secondaryStatValue && (
              <div className="text-left sm:text-right pl-4 border-l border-white/25">
                <div className="font-display text-[22px] font-bold leading-none text-[#FDE68A]">
                  {secondaryStatValue}
                </div>
                {secondaryStatLabel && (
                  <div className="text-[11px] font-medium text-white/80 mt-0.5 whitespace-nowrap">
                    {secondaryStatLabel}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
        {action}
      </div>
    </section>
  );
};
