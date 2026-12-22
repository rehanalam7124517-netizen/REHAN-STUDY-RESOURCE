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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
    >
      <div className="ss-glass-strong max-w-[340px] w-full rounded-[24px] border border-[var(--border-hairline)] shadow-2xl overflow-hidden text-center">
        <div className="p-6 space-y-2.5">
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center mx-auto ${
              confirmState.danger
                ? 'bg-[#FF3B30]/12 text-[#FF3B30]'
                : 'bg-[#0071E3]/12 text-[#0071E3]'
            }`}
          >
            <AlertTriangle size={22} />
          </div>
          <h3 className="text-[17px] font-bold tracking-tight text-[var(--text-primary)]">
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
            className="h-12 text-[15px] font-medium text-[#0071E3] dark:text-[#0A84FF] hover:bg-black/5 dark:hover:bg-white/5 transition border-r border-[var(--border-hairline)]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={busy}
            className={`h-12 text-[15px] font-semibold hover:bg-black/5 dark:hover:bg-white/5 transition disabled:opacity-50 ${
              confirmState.danger
                ? 'text-[#FF3B30]'
                : 'text-[#0071E3] dark:text-[#0A84FF]'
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
          className="pointer-events-auto ss-glass-strong rounded-full px-4 py-2.5 flex items-center gap-2.5 shadow-[0_10px_30px_rgba(0,0,0,0.14)] border border-[var(--border-hairline)]"
        >
          {t.type === 'success' && <CheckCircle2 size={17} className="text-[#34C759] shrink-0" />}
          {t.type === 'error' && <AlertCircle size={17} className="text-[#FF3B30] shrink-0" />}
          {t.type === 'info' && <Info size={17} className="text-[#0071E3] dark:text-[#0A84FF] shrink-0" />}
          <span className="text-[12.5px] font-semibold text-[var(--text-primary)] flex-1 leading-snug">
            {t.message}
          </span>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            aria-label="Dismiss"
            className="p-1 rounded-full text-[var(--text-muted)] hover:bg-[var(--surface-subtle)]"
          >
            <X size={13} />
          </button>
        </div>
      ))}
    </div>
  );
};
