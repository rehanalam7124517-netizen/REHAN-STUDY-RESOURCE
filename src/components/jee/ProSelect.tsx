import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface ProSelectOption {
  value: string;
  label: string;
  color?: string;
  badge?: string | number;
  description?: string;
  icon?: React.ComponentType<{ size?: number; className?: string; style?: React.CSSProperties }>;
}

interface ProSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: ProSelectOption[];
  placeholder?: string;
  ariaLabel?: string;
  size?: 'xs' | 'sm' | 'md';
  className?: string;
  menuClassName?: string;
  disabled?: boolean;
  fullWidth?: boolean;
  align?: 'left' | 'right';
}

/**
 * Polished custom dropdown selector replacing native <select> elements across the app.
 * Features colored dots/icons, count badges, smooth popover, keyboard navigation, and dark/light theme matching.
 */
export const ProSelect: React.FC<ProSelectProps> = ({
  value,
  onChange,
  options,
  placeholder = 'Select…',
  ariaLabel,
  size = 'sm',
  className = '',
  menuClassName = '',
  disabled = false,
  fullWidth = true,
  align = 'left',
}) => {
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(0);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const menuId = useId();

  const selectedIndex = useMemo(
    () => Math.max(0, options.findIndex((o) => o.value === value)),
    [options, value]
  );
  const selected = useMemo(
    () => options.find((o) => o.value === value) || null,
    [options, value]
  );

  useEffect(() => {
    if (!open) return;
    setHighlighted(selectedIndex);
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
    };
  }, [open, selectedIndex]);

  useEffect(() => {
    if (!open || !listRef.current) return;
    const item = listRef.current.children[highlighted] as HTMLElement | undefined;
    item?.scrollIntoView({ block: 'nearest' });
  }, [highlighted, open]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (!open) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlighted((i) => Math.min(options.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlighted((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const opt = options[highlighted];
      if (opt) {
        onChange(opt.value);
        setOpen(false);
      }
    } else if (e.key === 'Tab') {
      setOpen(false);
    }
  };

  const sizeClass =
    size === 'xs'
      ? 'h-8 px-2.5 text-[11.5px] rounded-xl gap-1.5'
      : size === 'md'
        ? 'h-10.5 px-3.5 text-[13.5px] rounded-xl gap-2'
        : 'h-9.5 px-3 text-[12.5px] rounded-xl gap-2';

  const SelectedIcon = selected?.icon;

  return (
    <div
      ref={rootRef}
      className={`relative ${fullWidth ? 'w-full' : 'inline-block'} ${className}`}
    >
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={ariaLabel}
        onClick={() => !disabled && setOpen((v) => !v)}
        onKeyDown={handleKeyDown}
        className={`w-full flex items-center justify-between border font-semibold transition-all duration-150 select-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed bg-[var(--surface-card)] text-[var(--text-primary)] ${sizeClass} ${
          open
            ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/20 shadow-sm'
            : 'border-slate-300/90 dark:border-slate-600/80 hover:border-[var(--accent)]/60 hover:bg-[var(--surface-hover)] shadow-[0_1px_2px_rgba(15,23,42,0.04)]'
        }`}
      >
        <span className="flex items-center gap-2 min-w-0 truncate">
          {SelectedIcon ? (
            <SelectedIcon
              size={size === 'xs' ? 12 : 14}
              className="shrink-0"
              style={selected?.color ? { color: selected.color } : undefined}
            />
          ) : selected?.color ? (
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0 ring-2 ring-white/60 dark:ring-slate-900/50"
              style={{ backgroundColor: selected.color }}
            />
          ) : null}
          <span className={`truncate ${selected ? '' : 'text-[var(--text-muted)] font-medium'}`}>
            {selected ? selected.label : placeholder}
          </span>
        </span>
        <span className="flex items-center gap-1.5 shrink-0">
          {selected?.badge !== undefined && selected.badge !== '' && (
            <span
              className="px-1.5 py-0.5 rounded-md text-[10.5px] font-bold tabular-nums leading-none"
              style={
                selected.color
                  ? {
                      backgroundColor: `color-mix(in srgb, ${selected.color} 14%, transparent)`,
                      color: selected.color,
                    }
                  : {
                      backgroundColor: 'var(--border-hairline)',
                      color: 'var(--text-secondary)',
                    }
              }
            >
              {selected.badge}
            </span>
          )}
          <ChevronDown
            size={size === 'xs' ? 13 : 15}
            className={`text-[var(--text-muted)] transition-transform duration-150 ${
              open ? 'rotate-180 text-[var(--accent-text)]' : ''
            }`}
          />
        </span>
      </button>

      {open && (
        <div
          id={menuId}
          ref={listRef}
          role="listbox"
          aria-label={ariaLabel}
          className={`absolute top-full mt-1.5 z-[80] min-w-full w-max max-w-[min(320px,calc(100vw-2rem))] max-h-72 overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-700/90 bg-[var(--surface-card)] p-1.5 shadow-[0_14px_38px_-10px_rgba(15,23,42,0.28)] ${
            align === 'right' ? 'right-0' : 'left-0'
          } ${menuClassName}`}
        >
          {options.length === 0 ? (
            <div className="px-3 py-2 text-xs text-[var(--text-muted)]">No options</div>
          ) : (
            options.map((opt, idx) => {
              const isSelected = opt.value === value;
              const isHighlighted = idx === highlighted;
              const OptIcon = opt.icon;
              return (
                <button
                  key={`${opt.value}-${idx}`}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setHighlighted(idx)}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      : isHighlighted
                        ? 'bg-[var(--surface-hover)] text-[var(--text-primary)]'
                        : 'text-[var(--text-primary)] hover:bg-[var(--surface-hover)]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    {OptIcon ? (
                      <span
                        className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: opt.color
                            ? `color-mix(in srgb, ${opt.color} 14%, transparent)`
                            : 'var(--border-hairline)',
                          color: opt.color || 'var(--text-secondary)',
                        }}
                      >
                        <OptIcon size={13} />
                      </span>
                    ) : opt.color ? (
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: opt.color }}
                      />
                    ) : null}
                    <span className="min-w-0">
                      <span className="block text-[12.5px] font-semibold truncate leading-tight">
                        {opt.label}
                      </span>
                      {opt.description && (
                        <span className="block text-[10.5px] text-[var(--text-muted)] truncate mt-0.5">
                          {opt.description}
                        </span>
                      )}
                    </span>
                  </span>
                  <span className="flex items-center gap-1.5 shrink-0">
                    {opt.badge !== undefined && opt.badge !== '' && (
                      <span
                        className="px-1.5 py-0.5 rounded-md text-[10.5px] font-bold tabular-nums leading-none"
                        style={
                          opt.color
                            ? {
                                backgroundColor: `color-mix(in srgb, ${opt.color} 14%, transparent)`,
                                color: opt.color,
                              }
                            : {
                                backgroundColor: 'var(--border-hairline)',
                                color: 'var(--text-secondary)',
                              }
                        }
                      >
                        {opt.badge}
                      </span>
                    )}
                    {isSelected && <Check size={14} className="shrink-0" strokeWidth={2.5} />}
                  </span>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
