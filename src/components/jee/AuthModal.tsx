import React, { useState } from 'react';
import { Loader2, LogIn, Mail, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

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
  const [googleBusy, setGoogleBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  if (!authModalOpen) return null;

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

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setGoogleBusy(true);
    await signInWithGoogle();
    setGoogleBusy(false);
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-950/55 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={closeAuthModal}
    >
      <div
        className="ss-card w-full max-w-sm p-6 space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold tracking-tight">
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
            className="ss-icon-btn w-8 h-8 flex items-center justify-center shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        <div className="ss-segment grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setErrorMsg(null);
              setInfoMsg(null);
            }}
            className={`ss-segment-btn w-full h-8 text-xs font-semibold ${
              mode === 'signin' ? 'ss-segment-btn-active' : 'text-[var(--text-muted)]'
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
            className={`ss-segment-btn w-full h-8 text-xs font-semibold ${
              mode === 'signup' ? 'ss-segment-btn-active' : 'text-[var(--text-muted)]'
            }`}
          >
            Create Account
          </button>
        </div>

        <button
          type="button"
          disabled={busy || googleBusy}
          onClick={() => void handleGoogleSignIn()}
          className="ss-btn-secondary w-full h-10 text-xs inline-flex items-center justify-center gap-2"
        >
          {googleBusy ? <Loader2 size={15} className="animate-spin" /> : <LogIn size={15} />}
          {googleBusy ? 'Connecting to Google...' : 'Continue with Google'}
        </button>

        <div className="relative flex items-center py-0.5">
          <div className="flex-1 border-t border-[var(--border-hairline)]" />
          <span className="px-2.5 text-[11px] font-medium text-[var(--text-muted)]">or</span>
          <div className="flex-1 border-t border-[var(--border-hairline)]" />
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-2.5">
          {mode === 'signup' && (
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="ss-input w-full h-10 px-3.5 text-sm"
            />
          )}
          <input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email address"
            className="ss-input w-full h-10 px-3.5 text-sm"
          />
          <input
            type="password"
            autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={mode === 'signin' ? 'Password' : 'Password (min 6 characters)'}
            className="ss-input w-full h-10 px-3.5 text-sm"
          />

          {errorMsg && (
            <p className="text-xs text-[var(--tone-danger)] bg-[var(--tone-danger-soft)] rounded-xl px-3.5 py-2.5 leading-snug">
              {errorMsg}
            </p>
          )}
          {infoMsg && (
            <p className="text-xs text-[var(--tone-success)] bg-[var(--tone-success-soft)] rounded-xl px-3.5 py-2.5 leading-snug">
              {infoMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={busy || googleBusy}
            className="ss-btn-primary w-full h-10 text-xs inline-flex items-center justify-center gap-2"
          >
            {busy ? <Loader2 size={15} className="animate-spin" /> : <Mail size={15} />}
            {mode === 'signin' ? 'Sign In with Email' : 'Create Account'}
          </button>

          {mode === 'signin' && (
            <button
              type="button"
              disabled={busy || googleBusy}
              onClick={() => void handleForgotPassword()}
              className="w-full h-8 text-xs font-semibold text-[var(--accent-text)] rounded-lg hover:bg-[var(--accent-soft)] transition"
            >
              Forgot Password?
            </button>
          )}
        </form>
      </div>
    </div>
  );
};
