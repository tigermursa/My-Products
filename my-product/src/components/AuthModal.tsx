import { useCallback, useEffect, useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import {
  apiErrorMessage,
  login as apiLogin,
  register as apiRegister,
} from '../api/client';
import type { User } from '../types/auth';

type Mode = 'login' | 'register';

interface Props {
  initialMode?: Mode;
  onClose: () => void;
  onAuthed: (user: User) => void;
}

const fieldClass =
  'w-full rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 outline-none transition focus:border-emerald-400/60 focus:bg-white/[0.05]';
const labelClass = 'mb-1.5 block text-xs font-medium text-white/60';

export default function AuthModal({ initialMode = 'login', onClose, onAuthed }: Props) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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

  const switchMode = useCallback((next: Mode) => {
    setMode(next);
    setError(null);
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    if (isRegister && !name.trim()) {
      setError('Enter your name.');
      return;
    }
    if (!email.trim()) {
      setError('Enter your email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const res = isRegister
        ? await apiRegister(name.trim(), email.trim(), password)
        : await apiLogin(email.trim(), password);
      toast.success(
        isRegister ? `Welcome, ${res.user.name.split(' ')[0]}!` : 'Signed in.',
      );
      onAuthed(res.user);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not sign you in.'));
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="animate-fade-in absolute inset-0 bg-black/75 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isRegister ? 'Create your account' : 'Log in'}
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
            <h2 className="font-display text-lg font-bold text-white">
              {isRegister ? 'Create your vault' : 'Welcome back'}
            </h2>
          </div>
          <p className="mt-2 text-sm text-white/50">
            {isRegister
              ? 'Sign up to start tracking your products and warranties.'
              : 'Log in to open your product vault.'}
          </p>
        </div>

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
              className={fieldClass}
            />
          </div>
          <div>
            <label htmlFor="auth-password" className={labelClass}>Password</label>
            <input
              id="auth-password"
              type="password"
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isRegister ? 'At least 6 characters' : '••••••••'}
              className={fieldClass}
            />
          </div>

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
            {submitting
              ? isRegister
                ? 'Creating account…'
                : 'Signing in…'
              : isRegister
                ? 'Create account'
                : 'Log in'}
          </button>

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
        </form>
      </div>
    </div>
  );
}
