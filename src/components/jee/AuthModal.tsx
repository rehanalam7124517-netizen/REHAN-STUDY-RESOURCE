import React, { useState } from 'react';
import { ExternalLink, Loader2, LogIn, Mail, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { isNativeCapacitorApp } from '../../services/appUpdater';

const WEB_APP_URL = 'https://rehanalam7124517-netizen.github.io/REHAN-STUDY-RESOURCE/';

export const AuthModal: React.FC = () => {
  const {
    authModalOpen,
    closeAuthModal,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    sendPasswordReset,
    toast,
  } = useApp();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  if (!authModalOpen) return null;

  const isNativeApk = isNativeCapacitorApp();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim() || !password) {
      setErrorMsg('Enter both email and password.');
      return;
    }
    setBusy(true);
    const res =
      mode === 'signin'
        ? await signInWithEmail(email, password)
        : await signUpWithEmail(name, email, password);
    setBusy(false);
    if (!res.ok) {
      setErrorMsg(res.error || 'Could not sign in.');
    }
  };

  const handleForgotPassword = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy(true);
    const res = await sendPasswordReset(email);
    setBusy(false);
    if (res.ok) {
      setInfoMsg('Password reset link sent to your email.');
      toast('Password reset link sent.', 'success');
    } else {
      setErrorMsg(res.error || 'Could not send reset email.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/45 backdrop-blur-md flex items-center justify-center p-4"
      onClick={closeAuthModal}
    >
      <div
        className="ss-card w-full max-w-sm p-5 space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-[17px] font-bold tracking-tight">
              {mode === 'signin' ? 'Sign in to StudySync' : 'Create Account'}
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Sync lectures, notes, PDFs &amp; progress across devices.
            </p>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="Close sign in"
            className="w-8 h-8 rounded-full bg-[var(--surface-subtle)] flex items-center justify-center text-[var(--text-muted)] shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        {/* Equal-width segmented mode switcher */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)]">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setErrorMsg(null);
              setInfoMsg(null);
            }}
            className={`w-full h-8 rounded-full text-xs font-semibold transition ${
              mode === 'signin'
                ? 'bg-[var(--surface-card)] text-[#0071E3] dark:text-[#0A84FF] shadow-sm'
                : 'text-[var(--text-muted)]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setErrorMsg(null);
              setInfoMsg(null);
            }}
            className={`w-full h-8 rounded-full text-xs font-semibold transition ${
              mode === 'signup'
                ? 'bg-[var(--surface-card)] text-[#0071E3] dark:text-[#0A84FF] shadow-sm'
                : 'text-[var(--text-muted)]'
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-2.5">
          {mode === 'signup' && (
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="ss-input w-full h-9 px-4 text-xs"
            />
          )}
          <input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email address"
            className="ss-input w-full h-9 px-4 text-xs"
          />
          <input
            type="password"
            autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={mode === 'signin' ? 'Password' : 'Password (min 6 characters)'}
            className="ss-input w-full h-9 px-4 text-xs"
          />

          {errorMsg && (
            <p className="text-[11.5px] text-[#FF3B30] bg-[#FF3B30]/10 rounded-2xl px-3 py-2 leading-snug">
              {errorMsg}
            </p>
          )}
          {infoMsg && (
            <p className="text-[11.5px] text-[#248A3D] dark:text-[#30D158] bg-[#34C759]/12 rounded-2xl px-3 py-2 leading-snug">
              {infoMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="ss-btn-primary w-full h-9 text-xs inline-flex items-center justify-center gap-1.5"
          >
            {busy ? <Loader2 size={14} className="animate-spin" /> : <Mail size={14} />}
            {mode === 'signin' ? 'Sign In with Email' : 'Create Account'}
          </button>

          {mode === 'signin' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleForgotPassword()}
              className="w-full h-8 text-[11.5px] font-semibold text-[#0071E3] dark:text-[#0A84FF] rounded-full hover:bg-[#0071E3]/8 transition"
            >
              Forgot Password?
            </button>
          )}
        </form>

        <div className="relative flex items-center py-0.5">
          <div className="flex-1 border-t border-[var(--border-hairline)]" />
          <span className="px-2.5 text-[10.5px] font-medium uppercase text-[var(--text-muted)]">or</span>
          <div className="flex-1 border-t border-[var(--border-hairline)]" />
        </div>

        {isNativeApk ? (
          <div className="space-y-2.5 text-center">
            <p className="text-[11.5px] text-[var(--text-muted)] leading-relaxed bg-[var(--surface-subtle)] rounded-2xl p-3">
              Google popup sign-in is blocked inside Android APKs. Sign in with <strong>Email &amp; Password</strong> above directly in this app, or use Google login in Chrome.
            </p>
            <a
              href={WEB_APP_URL}
              target="_blank"
              rel="noreferrer"
              className="ss-btn-secondary w-full h-9 text-xs inline-flex items-center justify-center gap-1.5"
            >
              Open Web App in Chrome <ExternalLink size={13} />
            </a>
          </div>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={() => void signInWithGoogle()}
            className="ss-btn-secondary w-full h-9 text-xs inline-flex items-center justify-center gap-1.5"
          >
            <LogIn size={14} /> Continue with Google
          </button>
        )}
      </div>
    </div>
  );
};
