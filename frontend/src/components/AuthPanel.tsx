import { CalendarCheck2, Eye, EyeOff, ShieldCheck, Sparkles, Ticket } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';

interface AuthPanelProps {
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: (name: string, email: string, password: string) => Promise<void>;
}

export function AuthPanel({ onLogin, onRegister }: AuthPanelProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const headingId = useId();
  const passwordHintId = useId();

  const handleModeChange = (nextMode: 'login' | 'register') => {
    setMode(nextMode);
    setErrorMsg(null);
  };

  const fillDemoCredentials = (type: 'user' | 'admin') => {
    setMode('login');
    setErrorMsg(null);
    if (type === 'admin') {
      setEmail('admin@eventhub.local');
      setPassword('Admin@123');
    } else {
      setEmail('attendee@eventhub.local');
      setPassword('Attendee@123');
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await onLogin(email.trim(), password);
      } else {
        await onRegister(name.trim(), email.trim(), password);
      }
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Unable to authenticate. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:items-center lg:py-16">
      <section className="space-y-6 lg:col-span-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1.5 text-sm font-medium text-indigo-700">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          <span>Real-time seat availability & instant booking</span>
        </div>

        <h1 className="hero-heading font-extrabold tracking-tight text-slate-900">
          Reserve seats for unforgettable live events in seconds.
        </h1>

        <p className="max-w-xl text-base leading-relaxed text-slate-600">
          Explore concerts, conferences, stadium derbies, and intimate workshops. EventPulse locks
          your ticket price at checkout, guards against overselling, and supports instant
          self-service cancellations before curtain time.
        </p>

        <ul className="grid gap-4 sm:grid-cols-3">
          <li className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <Ticket className="mb-2 h-5 w-5 text-indigo-600" aria-hidden="true" />
            <p className="text-sm font-semibold text-slate-900">Atomic Reservations</p>
            <p className="mt-1 text-xs text-slate-600">Zero double-booking under high demand.</p>
          </li>
          <li className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <CalendarCheck2 className="mb-2 h-5 w-5 text-emerald-600" aria-hidden="true" />
            <p className="text-sm font-semibold text-slate-900">Flexible Cancels</p>
            <p className="mt-1 text-xs text-slate-600">Cancel anytime before the event begins.</p>
          </li>
          <li className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <ShieldCheck className="mb-2 h-5 w-5 text-amber-600" aria-hidden="true" />
            <p className="text-sm font-semibold text-slate-900">Role-Based Admin</p>
            <p className="mt-1 text-xs text-slate-600">Manage events and seat capacity effortlessly.</p>
          </li>
        </ul>
      </section>

      <section className="lg:col-span-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-lg sm:p-8">
          <div className="mb-6 flex rounded-xl bg-slate-100 p-1" role="group" aria-label="Authentication mode">
            <button
              type="button"
              onClick={() => handleModeChange('login')}
              aria-pressed={mode === 'login'}
              className={`min-h-11 flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('register')}
              aria-pressed={mode === 'register'}
              className={`min-h-11 flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Create Account
            </button>
          </div>

          <h2 id={headingId} className="text-xl font-bold text-slate-900">
            {mode === 'login' ? 'Sign in to your account' : 'Create your EventPulse account'}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {mode === 'login'
              ? 'Access upcoming events, book tickets, and manage reservations.'
              : 'Register once to start booking tickets across all upcoming events.'}
          </p>

          {errorMsg && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
            >
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} aria-labelledby={headingId} className="mt-6 space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="auth-name" className="block text-sm font-medium text-slate-800">
                  Full name <span aria-hidden="true" className="text-red-600">*</span>
                </label>
                <input
                  id="auth-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Harshad Ghadage"
                  className="field-input mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 shadow-xs placeholder:text-slate-400"
                />
                <p className="field-error-msg mt-1 text-xs font-medium text-red-600">
                  Please enter your full name (at least 2 characters).
                </p>
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-sm font-medium text-slate-800">
                Email address <span aria-hidden="true" className="text-red-600">*</span>
              </label>
              <input
                id="auth-email"
                name="email"
                type="email"
                autoComplete="username"
                spellCheck={false}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="field-input mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 shadow-xs placeholder:text-slate-400"
              />
              <p className="field-error-msg mt-1 text-xs font-medium text-red-600">
                Enter an email address in the format you@example.com.
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="auth-password" className="block text-sm font-medium text-slate-800">
                  Password <span aria-hidden="true" className="text-red-600">*</span>
                </label>
                <button
                  type="button"
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-indigo-700 hover:bg-indigo-50"
                >
                  {showPassword ? (
                    <>
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                      <span>Hide</span>
                    </>
                  ) : (
                    <>
                      <Eye className="h-4 w-4" aria-hidden="true" />
                      <span>Show</span>
                    </>
                  )}
                </button>
              </div>
              <p id={passwordHintId} className="mt-0.5 text-xs text-slate-500">
                Minimum 8 characters.
              </p>
              <input
                id="auth-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                required
                minLength={8}
                aria-describedby={passwordHintId}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="field-input mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 shadow-xs"
              />
              <p className="field-error-msg mt-1 text-xs font-medium text-red-600">
                Password must be at least 8 characters long.
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="min-h-12 w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting
                ? 'Authenticating...'
                : mode === 'login'
                  ? 'Sign in to account'
                  : 'Register & Continue'}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-200 pt-5">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Quick Demo Access
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => fillDemoCredentials('user')}
                className="min-h-11 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                Fill Demo Attendee
              </button>
              <button
                type="button"
                onClick={() => fillDemoCredentials('admin')}
                className="min-h-11 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
              >
                Fill Demo Admin
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
