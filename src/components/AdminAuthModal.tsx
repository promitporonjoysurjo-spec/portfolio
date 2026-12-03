import { useEffect, useState } from 'react';
import { KeyRound, Lock, ShieldCheck, X } from 'lucide-react';

interface AdminAuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (token: string) => void;
}

export function AdminAuthModal({ open, onClose, onAuthenticated }: AdminAuthModalProps) {
  const [authStatus, setAuthStatus] = useState<'loading' | 'setup-required' | 'login-required'>('loading');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setPassword('');
    setConfirmPassword('');
    setAuthStatus('loading');

    fetch('/api/auth/status')
      .then((res) => res.json())
      .then((data) => {
        if (data.configured) {
          setAuthStatus('login-required');
        } else {
          setAuthStatus('setup-required');
        }
      })
      .catch(() => {
        setError('Unable to reach authentication service.');
        setAuthStatus('login-required');
      });
  }, [open]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (authStatus === 'setup-required') {
      if (password.trim().length < 8) {
        setError('Please choose a password with at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const endpoint = authStatus === 'setup-required' ? '/api/auth/setup' : '/api/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload.error || 'Authentication failed.');
      }
      onAuthenticated(payload.token);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-md p-4">
      <div className="glass-panel-solid w-full max-w-md p-7 relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close admin login"
          className="absolute top-4 right-4 w-9 h-9 rounded-lg flex items-center justify-center border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="w-11 h-11 rounded-xl bg-sky-500/15 flex items-center justify-center text-sky-600 dark:text-sky-400 mb-4">
          {authStatus === 'setup-required' ? <ShieldCheck className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
        </div>

        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          {authStatus === 'setup-required' ? 'Claim Admin Access' : 'Admin Studio Sign In'}
        </h2>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
          {authStatus === 'setup-required'
            ? 'Set your private administrator password to protect your portfolio management dashboard.'
            : 'Enter your administrator password to manage content, uploads, feedback, and site design.'}
        </p>

        {authStatus === 'loading' ? (
          <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
            Checking access configuration...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {authStatus === 'setup-required' ? 'Create Admin Password (min 8 characters)' : 'Admin Password'}
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>

            {authStatus === 'setup-required' && (
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Confirm Admin Password
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            )}

            {error && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>}

            <button
              type="submit"
              disabled={submitting}
              style={{ backgroundColor: 'var(--accent-color)' }}
              className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
            >
              {submitting
                ? 'Verifying...'
                : authStatus === 'setup-required'
                  ? 'Set Password & Enter Studio'
                  : 'Sign In to Admin Studio'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
