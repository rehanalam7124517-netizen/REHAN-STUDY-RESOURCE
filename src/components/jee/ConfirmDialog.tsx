import React, { useState } from 'react';
import { AlertTriangle, X, CheckCircle2, Info, AlertCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const ConfirmDialog: React.FC = () => {
  const { confirmState, closeConfirm } = useApp();
  const [busy, setBusy] = useState(false);

  if (!confirmState) return null;

  const handleConfirm = async () => {
    setBusy(true);
    try {
      await confirmState.onConfirm();
      closeConfirm();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="ss-card max-w-sm w-full overflow-hidden text-center shadow-2xl">
        <div className="p-6 space-y-2.5">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center mx-auto ${
              confirmState.danger
                ? 'bg-[var(--tone-danger-soft)] text-[var(--tone-danger)]'
                : 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
            }`}
          >
            <AlertTriangle size={20} />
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
    </div>
  );
};

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-16 left-1/2 -translate-x-1/2 md:left-auto md:translate-x-0 md:top-auto md:bottom-6 md:right-6 z-[60] flex flex-col gap-2 w-[calc(100%-2rem)] max-w-sm pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto ss-glass-strong rounded-xl px-4 py-3 flex items-center gap-2.5 shadow-xl border border-[var(--border-hairline)]"
        >
          {t.type === 'success' && <CheckCircle2 size={17} className="text-[var(--tone-success)] shrink-0" />}
          {t.type === 'error' && <AlertCircle size={17} className="text-[var(--tone-danger)] shrink-0" />}
          {t.type === 'info' && <Info size={17} className="text-[var(--accent-text)] shrink-0" />}
          <span className="text-xs font-semibold text-[var(--text-primary)] flex-1 leading-snug">
            {t.message}
          </span>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            aria-label="Dismiss"
            className="ss-icon-btn w-6 h-6 flex items-center justify-center shrink-0"
          >
            <X size={13} />
          </button>
        </div>
      ))}
    </div>
  );
};
