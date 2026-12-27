import React, { useLayoutEffect, useRef, useState } from 'react';

interface DesktopFitFrameProps {
  /** When true and available width < virtualWidth, scales the desktop canvas to fit 100% inside the screen width. */
  active: boolean;
  /** Target desktop canvas width in CSS pixels. Defaults to 960. */
  virtualWidth?: number;
  children: React.ReactNode;
}

/**
 * Scales a fixed-width desktop layout down proportionally so it fits completely
 * inside a mobile viewport with zero horizontal scrolling or overflow.
 * When inactive (or on real desktop screens >= virtualWidth), renders children
 * unwrapped so sticky positioning and position:fixed overlays work natively.
 */
export const DesktopFitFrame: React.FC<DesktopFitFrameProps> = ({
  active,
  virtualWidth = 960,
  children,
}) => {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const [dims, setDims] = useState<{ outerW: number; innerH: number }>({
    outerW: 0,
    innerH: 0,
  });

  useLayoutEffect(() => {
    if (!active) return;
    const outerEl = outerRef.current;
    const innerEl = innerRef.current;
    if (!outerEl) return;

    const measure = () => {
      const nextOuterW = outerEl.clientWidth;
      const nextInnerH = innerEl ? innerEl.scrollHeight : 0;
      setDims((prev) =>
        prev.outerW === nextOuterW && prev.innerH === nextInnerH
          ? prev
          : { outerW: nextOuterW, innerH: nextInnerH }
      );
    };

    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }

    const ro = new ResizeObserver(measure);
    ro.observe(outerEl);
    if (innerEl) ro.observe(innerEl);
    return () => ro.disconnect();
  }, [active, virtualWidth]);

  if (!active) {
    return <>{children}</>;
  }

  const shouldScale = dims.outerW > 0 && dims.outerW < virtualWidth;
  const scale = shouldScale ? dims.outerW / virtualWidth : 1;

  return (
    <div
      ref={outerRef}
      className="w-full overflow-hidden"
      style={
        shouldScale && dims.innerH > 0
          ? { height: `${Math.ceil(dims.innerH * scale)}px` }
          : undefined
      }
    >
      <div
        ref={innerRef}
        style={
          shouldScale
            ? {
                width: `${virtualWidth}px`,
                transform: `scale(${scale})`,
                transformOrigin: 'top left',
              }
            : { width: '100%' }
        }
      >
        {children}
      </div>
    </div>
  );
};
