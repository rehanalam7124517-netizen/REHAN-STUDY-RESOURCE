import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Cloud,
  KeyRound,
  Loader2,
  Mail,
  Phone,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

const COUNTRY_CODES = [
  { code: '+91', label: 'IN +91' },
  { code: '+1', label: 'US +1' },
  { code: '+44', label: 'UK +44' },
  { code: '+971', label: 'AE +971' },
  { code: '+977', label: 'NP +977' },
  { code: '+880', label: 'BD +880' },
];

export const AuthModal: React.FC = () => {
  const {
    authModalOpen,
    closeAuthModal,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    sendPhoneOtp,
    verifyPhoneOtp,
    resetPhoneOtpFlow,
    sendPasswordReset,
    toast,
  } = useApp();

  const [mode, setMode] = useState<'phone' | 'signin' | 'signup'>('phone');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Phone OTP state
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneDigits, setPhoneDigits] = useState('');
  const [phoneName, setPhoneName] = useState('');
  const [otpStep, setOtpStep] = useState<'enter' | 'verify'>('enter');
  const [sentPhoneLabel, setSentPhoneLabel] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = window.setTimeout(() => setResendCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [resendCooldown]);

  useEffect(() => {
    if (!authModalOpen) {
      resetPhoneOtpFlow();
      setOtpStep('enter');
      setOtpCode('');
      setErrorMsg(null);
      setInfoMsg(null);
      setResendCooldown(0);
    }
  }, [authModalOpen, resetPhoneOtpFlow]);

  if (!authModalOpen) return null;

  const switchMode = (next: 'phone' | 'signin' | 'signup') => {
    if (next !== mode) {
      if (mode === 'phone') {
        resetPhoneOtpFlow();
        setOtpStep('enter');
        setOtpCode('');
        setResendCooldown(0);
      }
      setMode(next);
      setErrorMsg(null);
      setInfoMsg(null);
    }
  };

  const handleClose = () => {
    resetPhoneOtpFlow();
    closeAuthModal();
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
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

  const handleSendOtp = async (e?: React.FormEvent, isResend = false) => {
    if (e) e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    const digits = phoneDigits.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) {
      setErrorMsg('Enter a valid mobile number (e.g. 9876543210).');
      return;
    }
    const fullNumber = `${countryCode}${digits}`;
    setBusy(true);
    const res = await sendPhoneOtp(fullNumber, 'ss-recaptcha-container', isResend);
    setBusy(false);
    if (!res.ok) {
      setErrorMsg(res.error || 'Could not send OTP.');
      return;
    }
    if (res.autoVerified) {
      return;
    }
    setSentPhoneLabel(res.normalizedPhone || fullNumber);
    setOtpStep('verify');
    setOtpCode('');
    setResendCooldown(30);
    setInfoMsg(`OTP sent to ${res.normalizedPhone || fullNumber}.`);
    toast('OTP sent! Check your SMS.', 'success');
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    const clean = otpCode.replace(/\D/g, '');
    if (clean.length !== 6) {
      setErrorMsg('Enter the 6-digit OTP code.');
      return;
    }
    setBusy(true);
    const res = await verifyPhoneOtp(clean, phoneName);
    setBusy(false);
    if (!res.ok) {
      setErrorMsg(res.error || 'Invalid OTP code.');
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
      className="fixed inset-0 z-[70] bg-slate-950/60 backdrop-blur-md flex items-center justify-center p-4"
      onClick={handleClose}
    >
      <div
        className="ss-card ss-modal-enter relative overflow-hidden w-full max-w-sm shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ss-top-ribbon h-[3.5px]" aria-hidden="true" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-14 -right-14 w-40 h-40 rounded-full blur-3xl opacity-25"
          style={{ background: 'radial-gradient(circle, #7C3AED 0%, transparent 70%)' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 -left-16 w-40 h-40 rounded-full blur-3xl opacity-20"
          style={{ background: 'radial-gradient(circle, #0D9488 0%, transparent 70%)' }}
        />

        <div className="relative z-10 p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src="./apple-touch-icon.png"
                alt="Rehan Study Point"
                className="w-11 h-11 rounded-2xl shrink-0 ring-2 ring-blue-500/25 shadow-md"
              />
              <div className="min-w-0">
                <h2 className="font-display text-[17.5px] font-bold tracking-tight leading-tight">
                  {mode === 'phone'
                    ? otpStep === 'verify'
                      ? 'Verify OTP'
                      : 'Phone Login'
                    : mode === 'signin'
                      ? 'Welcome Back'
                      : 'Create Account'}
                </h2>
                <p className="text-[11.5px] text-[var(--text-muted)] mt-0.5 leading-snug">
                  Rehan Study Point · Cloud Sync
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close sign in"
              className="ss-icon-btn w-8 h-8 flex items-center justify-center shrink-0"
            >
              <X size={16} />
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--surface-subtle)] text-[10.5px] font-medium text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <Cloud size={12} className="text-[#2563EB]" /> Sync
            </span>
            <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <Smartphone size={12} className="text-[#7C3AED]" /> Web &amp; APK
            </span>
            <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <ShieldCheck size={12} className="text-[#0D9488]" /> Private
            </span>
          </div>

          <button
            type="button"
            disabled={busy || googleBusy}
            onClick={() => void handleGoogleSignIn()}
            className="ss-btn-secondary w-full h-11 text-[13px] inline-flex items-center justify-center gap-2.5"
          >
            {googleBusy ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
                <path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.9l-3.88-3c-1.07.72-2.45 1.15-4.05 1.15-3.12 0-5.76-2.1-6.7-4.93H1.29v3.1A12 12 0 0 0 12 24z" />
                <path fill="#FBBC05" d="M5.3 14.32A7.2 7.2 0 0 1 4.92 12c0-.81.14-1.59.38-2.32v-3.1H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.42l4.01-3.1z" />
                <path fill="#EA4335" d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.58l4.01 3.1c.94-2.83 3.58-4.93 6.7-4.93z" />
              </svg>
            )}
            {googleBusy ? 'Connecting to Google...' : 'Continue with Google'}
          </button>

          <div className="relative flex items-center py-0.5">
            <div className="flex-1 border-t border-[var(--border-hairline)]" />
            <span className="px-2.5 text-[11px] font-medium text-[var(--text-muted)]">or</span>
            <div className="flex-1 border-t border-[var(--border-hairline)]" />
          </div>

          <div className="ss-segment grid grid-cols-3 gap-1">
            <button
              type="button"
              onClick={() => switchMode('phone')}
              className={`ss-segment-btn w-full h-8 text-[11.5px] font-semibold inline-flex items-center justify-center gap-1 ${
                mode === 'phone' ? 'ss-segment-btn-active' : 'text-[var(--text-muted)]'
              }`}
            >
              <Phone size={12} /> Phone
            </button>
            <button
              type="button"
              onClick={() => switchMode('signin')}
              className={`ss-segment-btn w-full h-8 text-[11.5px] font-semibold ${
                mode === 'signin' ? 'ss-segment-btn-active' : 'text-[var(--text-muted)]'
              }`}
            >
              Email
            </button>
            <button
              type="button"
              onClick={() => switchMode('signup')}
              className={`ss-segment-btn w-full h-8 text-[11.5px] font-semibold ${
                mode === 'signup' ? 'ss-segment-btn-active' : 'text-[var(--text-muted)]'
              }`}
            >
              Sign Up
            </button>
          </div>

          {mode === 'phone' ? (
            otpStep === 'enter' ? (
              <form onSubmit={(e) => void handleSendOtp(e, false)} className="space-y-2.5">
                <input
                  type="text"
                  value={phoneName}
                  onChange={(e) => setPhoneName(e.target.value)}
                  placeholder="Your name (optional, for new account)"
                  className="ss-input w-full h-10 px-3.5 text-sm"
                />
                <div className="flex items-center gap-2">
                  <select
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    aria-label="Country code"
                    className="ss-input h-10 px-2.5 text-xs font-semibold shrink-0 w-[86px]"
                  >
                    {COUNTRY_CODES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel-national"
                    value={phoneDigits}
                    onChange={(e) => setPhoneDigits(e.target.value.replace(/[^\d\s-]/g, '').slice(0, 16))}
                    placeholder="9876543210"
                    className="ss-input flex-1 min-w-0 h-10 px-3.5 text-sm tracking-wide tabular-nums"
                  />
                </div>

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
                  {busy ? <Loader2 size={15} className="animate-spin" /> : <Phone size={14} />}
                  {busy ? 'Sending OTP...' : 'Send OTP Code'}
                </button>
              </form>
            ) : (
              <form onSubmit={(e) => void handleVerifyOtp(e)} className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-xs">
                  <span className="font-semibold tabular-nums truncate text-[var(--text-primary)]">
                    {sentPhoneLabel}
                  </span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      resetPhoneOtpFlow();
                      setOtpStep('enter');
                      setOtpCode('');
                      setErrorMsg(null);
                      setInfoMsg(null);
                      setResendCooldown(0);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-text)] hover:underline shrink-0"
                  >
                    <ArrowLeft size={12} /> Change
                  </button>
                </div>

                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  autoFocus
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Enter 6-digit OTP"
                  className="ss-input w-full h-11 px-4 text-center text-base font-bold tracking-[0.42em] tabular-nums"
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
                  {busy ? <Loader2 size={15} className="animate-spin" /> : <KeyRound size={14} />}
                  {busy ? 'Verifying...' : 'Verify & Sign In'}
                </button>

                <button
                  type="button"
                  disabled={busy || resendCooldown > 0}
                  onClick={() => void handleSendOtp(undefined, true)}
                  className="w-full h-8 text-xs font-semibold text-[var(--accent-text)] rounded-lg hover:bg-[var(--accent-soft)] transition disabled:opacity-50"
                >
                  {resendCooldown > 0 ? `Resend OTP in ${resendCooldown}s` : 'Resend OTP'}
                </button>
              </form>
            )
          ) : (
            <form onSubmit={(e) => void handleEmailSubmit(e)} className="space-y-2.5">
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
          )}

          {/* Invisible reCAPTCHA anchor for Web/PWA Phone OTP */}
          <div id="ss-recaptcha-container" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
};
