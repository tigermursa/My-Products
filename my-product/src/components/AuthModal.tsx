import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useDialogA11y } from './useDialogA11y';
import toast from 'react-hot-toast';
import {
  apiErrorMessage,
  fetchSecurityQuestion,
  login as apiLogin,
  register as apiRegister,
  resetPassword,
} from '../api/client';
import type { User } from '../types/auth';

type Mode = 'login' | 'register' | 'forgot';

interface Props {
  initialMode?: 'login' | 'register';
  onClose: () => void;
  onAuthed: (user: User) => void;
}

// A small fixed set keeps the reset flow simple: the same list is offered at
// sign-up and the stored question is shown back verbatim during recovery.
const SECURITY_QUESTIONS = [
  'What was the name of your first pet?',
  'What city were you born in?',
  'What was the make of your first car?',
  'What was the name of your primary school?',
  'What is your favourite book?',
];

const fieldClass =
  'w-full rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 outline-none transition focus:border-emerald-400/60 focus:bg-white/[0.05]';
const labelClass = 'mb-1.5 block text-xs font-medium text-white/60';
const labelBare = 'text-xs font-medium text-white/60';

export default function AuthModal({ initialMode = 'login', onClose, onAuthed }: Props) {
  const panelRef = useRef<HTMLDivElement>(null);
  useDialogA11y(panelRef);
  const [mode, setMode] = useState<Mode>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [securityQuestion, setSecurityQuestion] = useState(SECURITY_QUESTIONS[0]);
  const [securityAnswer, setSecurityAnswer] = useState('');
  // Password recovery is a two-step flow: look up the question, then reset.
  const [forgotStep, setForgotStep] = useState<'email' | 'reset'>('email');
  const [forgotQuestion, setForgotQuestion] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  const isRegister = mode === 'register';
  const isForgot = mode === 'forgot';

  const switchMode = useCallback((next: Mode) => {
    setMode(next);
    setError(null);
    setSubmitting(false);
    if (next === 'forgot') {
      setForgotStep('email');
      setForgotQuestion('');
      setSecurityAnswer('');
      setPassword('');
    }
  }, []);

  const handleForgot = async () => {
    if (!email.trim()) {
      setError('Enter your email address.');
      return;
    }

    if (forgotStep === 'email') {
      setSubmitting(true);
      try {
        const question = await fetchSecurityQuestion(email.trim());
        setForgotQuestion(question);
        setForgotStep('reset');
      } catch (err) {
        setError(apiErrorMessage(err, 'Could not find your account.'));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // forgotStep === 'reset'
    if (!securityAnswer.trim()) {
      setError('Answer your security question.');
      return;
    }
    if (password.length < 8 || !/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
      setError('New password must be 8+ characters with a letter and a number.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await resetPassword({
        email: email.trim(),
        answer: securityAnswer.trim(),
        password,
        remember,
      });
      toast.success('Password reset — you are signed in.');
      onAuthed(res.user);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not reset your password.'));
      setSubmitting(false);
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    if (isForgot) {
      await handleForgot();
      return;
    }

    if (isRegister && !name.trim()) {
      setError('Enter your name.');
      return;
    }
    if (!email.trim()) {
      setError('Enter your email address.');
      return;
    }
    if (isRegister && (password.length < 8 || !/[a-zA-Z]/.test(password) || !/\d/.test(password))) {
      setError('Password must be 8+ characters with at least one letter and one number.');
      return;
    }
    if (!isRegister && !password) {
      setError('Enter your password.');
      return;
    }
    if (isRegister && securityAnswer.trim().length < 2) {
      setError('Answer your security question.');
      return;
    }

    setSubmitting(true);
    try {
      const res = isRegister
        ? await apiRegister({
            name: name.trim(),
            email: email.trim(),
            password,
            securityQuestion,
            securityAnswer: securityAnswer.trim(),
            remember,
          })
        : await apiLogin(email.trim(), password, remember);
      toast.success(
        isRegister ? `Welcome, ${res.user.name.split(' ')[0]}!` : 'Signed in.',
      );
      onAuthed(res.user);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not sign you in.'));
      setSubmitting(false);
    }
  };

  const heading = isForgot
    ? 'Reset your password'
    : isRegister
      ? 'Create your vault'
      : 'Welcome back';
  const subheading = isForgot
    ? 'Answer your security question to set a new password.'
    : isRegister
      ? 'Sign up to start tracking your products and warranties.'
      : 'Log in to open your product vault.';

  const buttonLabel = isForgot
    ? forgotStep === 'email'
      ? submitting
        ? 'Finding account…'
        : 'Find my account'
      : submitting
        ? 'Resetting…'
        : 'Reset password'
    : isRegister
      ? submitting
        ? 'Creating account…'
        : 'Create account'
      : submitting
        ? 'Signing in…'
        : 'Log in';

  const emailLocked = isForgot && forgotStep === 'reset';
  const showRemember = !(isForgot && forgotStep === 'email');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="animate-fade-in absolute inset-0 bg-black/75 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={heading}
        className="animate-scale-in relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-white/10 bg-surface shadow-2xl shadow-black/50"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 grid h-8 w-8 place-items-center rounded-full text-white/50 transition hover:bg-white/10 hover:text-white"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>

        <div className="px-7 pt-7">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-500/15 text-emerald-300">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M20 7 12 3 4 7l8 4 8-4Z" />
                <path d="m4 7 8 4v10L4 17V7Z" />
                <path d="M20 7v10l-8 4" />
              </svg>
            </span>
            <h2 className="font-display text-lg font-bold text-white">{heading}</h2>
          </div>
          <p className="mt-2 text-sm text-white/50">{subheading}</p>
        </div>

        {!isForgot && (
          <div className="mx-7 mt-5 grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`rounded-lg py-2 text-sm font-medium transition ${
                !isRegister ? 'bg-white/10 text-white' : 'text-white/50 hover:text-white/80'
              }`}
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`rounded-lg py-2 text-sm font-medium transition ${
                isRegister ? 'bg-white/10 text-white' : 'text-white/50 hover:text-white/80'
              }`}
            >
              Sign up
            </button>
          </div>
        )}

        <form onSubmit={submit} className="space-y-4 px-7 pb-7 pt-5">
          {isRegister && (
            <div>
              <label htmlFor="auth-name" className={labelClass}>Name</label>
              <input
                id="auth-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Doe"
                className={fieldClass}
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className={labelClass}>Email</label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              disabled={emailLocked}
              className={`${fieldClass} ${emailLocked ? 'opacity-60' : ''}`}
            />
          </div>

          {!isForgot && (
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="auth-password" className={labelBare}>Password</label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-xs font-medium text-emerald-300 hover:text-emerald-200"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <input
                id="auth-password"
                type="password"
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isRegister ? '8+ characters, a letter and a number' : '••••••••'}
                className={fieldClass}
              />
            </div>
          )}

          {isRegister && (
            <>
              <div>
                <label htmlFor="auth-sq" className={labelClass}>Security question</label>
                <select
                  id="auth-sq"
                  value={securityQuestion}
                  onChange={(e) => setSecurityQuestion(e.target.value)}
                  className={fieldClass}
                >
                  {SECURITY_QUESTIONS.map((q) => (
                    <option key={q} value={q} className="bg-surface text-white">
                      {q}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-white/40">
                  Used to reset your password if you forget it.
                </p>
              </div>
              <div>
                <label htmlFor="auth-sa" className={labelClass}>Your answer</label>
                <input
                  id="auth-sa"
                  type="text"
                  autoComplete="off"
                  value={securityAnswer}
                  onChange={(e) => setSecurityAnswer(e.target.value)}
                  placeholder="Answer"
                  className={fieldClass}
                />
              </div>
            </>
          )}

          {isForgot && forgotStep === 'reset' && (
            <>
              <div>
                <span className={labelClass}>Security question</span>
                <p className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-sm text-white/80">
                  {forgotQuestion}
                </p>
              </div>
              <div>
                <label htmlFor="auth-answer" className={labelClass}>Your answer</label>
                <input
                  id="auth-answer"
                  type="text"
                  autoComplete="off"
                  value={securityAnswer}
                  onChange={(e) => setSecurityAnswer(e.target.value)}
                  placeholder="Answer"
                  className={fieldClass}
                />
              </div>
              <div>
                <label htmlFor="auth-newpw" className={labelClass}>New password</label>
                <input
                  id="auth-newpw"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="8+ characters, a letter and a number"
                  className={fieldClass}
                />
              </div>
            </>
          )}

          {showRemember && (
            <label className="flex cursor-pointer select-none items-center gap-2.5 text-sm text-white/70">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="peer sr-only"
              />
              <span className="grid h-5 w-5 place-items-center rounded-md border border-white/20 bg-white/[0.03] text-[#04120c] transition peer-checked:border-emerald-400 peer-checked:bg-emerald-500 peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-400/50">
                {remember && (
                  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m5 12 5 5L20 7" />
                  </svg>
                )}
              </span>
              Keep me signed in
            </label>
          )}

          {error && (
            <p className="rounded-lg border border-rose-400/25 bg-rose-400/10 px-3 py-2 text-sm text-rose-200">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-semibold text-[#04120c] transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {buttonLabel}
          </button>

          {isForgot ? (
            <p className="text-center text-xs text-white/45">
              Remembered it?{' '}
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="font-medium text-emerald-300 hover:text-emerald-200"
              >
                Back to log in
              </button>
            </p>
          ) : (
            <p className="text-center text-xs text-white/45">
              {isRegister ? 'Already have an account? ' : 'New here? '}
              <button
                type="button"
                onClick={() => switchMode(isRegister ? 'login' : 'register')}
                className="font-medium text-emerald-300 hover:text-emerald-200"
              >
                {isRegister ? 'Log in' : 'Create one'}
              </button>
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
