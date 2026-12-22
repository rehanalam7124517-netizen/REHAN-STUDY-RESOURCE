import React from 'react';

interface ProgressRingProps {
  progress: number; // 0 to 100
  size?: number;
  strokeWidth?: number;
  children?: React.ReactNode;
  colorClass?: string;
  bgClass?: string;
  gradientId?: string;
}

export const ProgressRing: React.FC<ProgressRingProps> = ({
  progress,
  size = 84,
  strokeWidth = 7.5,
  children,
  bgClass = 'text-[#E5E5EA]',
  gradientId,
}) => {
  const normalizedRadius = (size - strokeWidth) / 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const clampedProgress = Math.min(100, Math.max(0, progress));
  const strokeDashoffset = circumference - (clampedProgress / 100) * circumference;

  const resolvedGradientId = gradientId || `apple-ring-${size}-${strokeWidth}`;

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg height={size} width={size} className="rotate-[-90deg]">
        <defs>
          <linearGradient id={resolvedGradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            {clampedProgress >= 100 ? (
              <>
                <stop offset="0%" stopColor="#34C759" />
                <stop offset="100%" stopColor="#30D158" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#007AFF" />
                <stop offset="100%" stopColor="#5AC8FA" />
              </>
            )}
          </linearGradient>
        </defs>

        {/* Background Track */}
        <circle
          className={bgClass}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          fill="transparent"
          r={normalizedRadius}
          cx={size / 2}
          cy={size / 2}
        />

        {/* Progress Arc */}
        <circle
          stroke={`url(#${resolvedGradientId})`}
          strokeWidth={strokeWidth}
          strokeDasharray={`${circumference} ${circumference}`}
          style={{ strokeDashoffset }}
          strokeLinecap="round"
          fill="transparent"
          r={normalizedRadius}
          cx={size / 2}
          cy={size / 2}
          className="transition-all duration-700 ease-out"
        />
      </svg>

      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        {children}
      </div>
    </div>
  );
};
