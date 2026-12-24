import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, X, CheckCircle2, Info, AlertCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const ConfirmDialog: React.FC = () => {
  const { confirmState, closeConfirm } = useApp();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!confirmState) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) closeConfirm();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [confirmState, busy, closeConfirm]);

  if (!confirmState || typeof document === 'undefined') return null;

  const handleConfirm = async () => {
    setBusy(true);
    try {
      await confirmState.onConfirm();
      closeConfirm();
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[110] h-[100dvh] w-screen flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={() => {
        if (!busy) closeConfirm();
      }}
    >
      <div
        className="ss-card max-w-md w-full overflow-hidden text-center shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 space-y-2.5">
          <div
            className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto ${
              confirmState.danger
                ? 'bg-[var(--tone-danger-soft)] text-[var(--tone-danger)]'
                : 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
            }`}
          >
            <AlertTriangle size={22} />
          </div>
          <h3 className="font-display text-lg font-semibold tracking-tight text-[var(--text-primary)]">
            {confirmState.title}
          </h3>
          <p className="text-[13px] text-[var(--text-muted)] leading-relaxed">
            {confirmState.message}
          </p>
        </div>

        <div className="grid grid-cols-2 border-t border-[var(--border-hairline)]">
          <button
            type="button"
            onClick={closeConfirm}
            disabled={busy}
            className="h-12 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] transition border-r border-[var(--border-hairline)]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={busy}
            className={`h-12 text-sm font-semibold hover:bg-[var(--surface-subtle)] transition disabled:opacity-50 ${
              confirmState.danger ? 'text-[var(--tone-danger)]' : 'text-[var(--accent-text)]'
            }`}
          >
            {busy ? 'Working...' : confirmState.confirmLabel || 'Confirm'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0 || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[86px] left-1/2 -translate-x-1/2 lg:left-auto lg:translate-x-0 lg:bottom-6 lg:right-6 z-[130] flex flex-col gap-2 w-[calc(100%-1.5rem)] max-w-sm pointer-events-none safe-bottom"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto bg-[var(--surface-card)] rounded-xl px-3.5 py-2.5 flex items-center gap-2.5 border border-[var(--border-strong)] shadow-[var(--shadow-elevated)]"
        >
          {t.type === 'success' && <CheckCircle2 size={16} className="text-[var(--tone-success)] shrink-0" />}
          {t.type === 'error' && <AlertCircle size={16} className="text-[var(--tone-danger)] shrink-0" />}
          {t.type === 'info' && <Info size={16} className="text-[var(--accent-text)] shrink-0" />}
          <span className="text-[12.5px] font-medium text-[var(--text-primary)] flex-1 leading-snug">
            {t.message}
          </span>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            aria-label="Dismiss"
            className="ss-icon-btn w-7 h-7 flex items-center justify-center shrink-0"
          >
            <X size={13} />
          </button>
        </div>
      ))}
    </div>,
    document.body
  );
};
