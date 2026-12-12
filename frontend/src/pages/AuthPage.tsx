import { FormEvent, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Sparkles, Ticket } from 'lucide-react';
import { ApiClientError } from '../api/client';
import { EventPosterArt } from '../components/ui/EventPosterArt';
import { useToast } from '../components/ui/ToastProvider';
import { useAuth } from '../context/AuthContext';

const MARQUEE_ITEMS = [
  'MUMBAI · NMACC GRAND THEATRE',
  'BENGALURU · KTPO SUMMIT',
  'HYDERABAD · FLOODLIGHT ARENA',
  'PUNE · ACOUSTIC SESSIONS',
  'NEW DELHI · BHARAT MANDAPAM',
  'GOA · TWILIGHT CRITERIUM',
];

export function AuthPage() {
  const { isAuthenticated, login, register } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fanHovered, setFanHovered] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (mode === 'register' && name.trim().length < 2) {
      setErrorMessage('Name must be at least 2 characters.');
      return;
    }
    if (!email.includes('@')) {
      setErrorMessage('Enter a valid email address.');
      return;
    }
    if (mode === 'register' && password.trim().length < 8) {
      setErrorMessage('Password must be at least 8 non-space characters.');
      return;
    }
    if (mode === 'login' && !password) {
      setErrorMessage('Password is required.');
      return;
    }

    setIsSubmitting(true);
    try {
      const user =
        mode === 'login'
          ? await login(email, password)
          : await register(name, email, password);

      showToast({
        tone: 'success',
        title: mode === 'login' ? 'Signed in' : 'Account created',
        message: `Welcome to StageCraft, ${user.name}`,
      });
      navigate('/');
    } catch (err) {
      setErrorMessage(
        err instanceof ApiClientError
          ? err.message
          : 'Authentication request failed. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col linen-canvas text-pine overflow-x-hidden">
      {/* Kinetic Top Venue Marquee */}
      <div className="border-b border-pine/10 bg-pine text-linen py-2 overflow-hidden">
        <div className="animate-ticker font-mono text-[11px] tracking-[0.2em] uppercase">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <span key={idx} className="inline-flex items-center gap-4 px-4">
              <span>{item}</span>
              <span className="text-marigold">●</span>
            </span>
          ))}
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col lg:flex-row items-center justify-between gap-12 px-4 py-10 sm:px-8">
        {/* Left: Editorial Headline + Interactive Fanned Poster Stack */}
        <section className="w-full lg:w-[52%] space-y-8">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-pine text-marigold shadow-sm">
              <Ticket className="h-5 w-5" strokeWidth={2} />
            </span>
            <div>
              <span className="font-display text-2xl font-extrabold tracking-tight block leading-none">
                stagecraft
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted">
                CURATED LIVE TICKETING
              </span>
            </div>
          </div>

          <div className="space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-marigold/20 px-3.5 py-1 text-xs font-semibold text-pine">
              <Sparkles className="h-3.5 w-3.5 text-terracotta" />
              Real-time seat locking · Zero overselling
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold leading-[1.05] text-pine">
              Passes crafted for unforgettable nights out.
            </h1>
            <p className="text-base text-muted max-w-lg leading-relaxed">
              Discover concerts, theatre revivals, engineering summits, and
              floodlight finals—book numbered passes with instant inventory locks.
            </p>
          </div>

          {/* Interactive Fanned Poster Stack */}
          <div
            onMouseEnter={() => setFanHovered(true)}
            onMouseLeave={() => setFanHovered(false)}
            className="relative h-56 sm:h-64 w-full max-w-md pt-2 select-none"
          >
            {/* Card 3 (Back Right) */}
            <div
              style={{
                transform: fanHovered
                  ? 'translate(84px, 14px) rotate(10deg)'
                  : 'translate(38px, 10px) rotate(6deg)',
              }}
              className="absolute left-6 top-2 w-60 rounded-3xl bg-surface shadow-card overflow-hidden border border-pine/10 transition-transform duration-300"
            >
              <div className="h-24">
                <EventPosterArt eventCode="STG-CNF-312" category="conference" />
              </div>
              <div className="p-3.5">
                <p className="font-mono text-[9px] uppercase tracking-widest text-muted">
                  CONFERENCE
                </p>
                <p className="font-display text-sm font-bold truncate">
                  Systems & Scale Summit
                </p>
              </div>
            </div>

            {/* Card 2 (Back Left) */}
            <div
              style={{
                transform: fanHovered
                  ? 'translate(-24px, 18px) rotate(-10deg)'
                  : 'translate(-6px, 12px) rotate(-5deg)',
              }}
              className="absolute left-6 top-2 w-60 rounded-3xl bg-surface shadow-card overflow-hidden border border-pine/10 transition-transform duration-300"
            >
              <div className="h-24">
                <EventPosterArt eventCode="STG-THT-204" category="theatre" />
              </div>
              <div className="p-3.5">
                <p className="font-mono text-[9px] uppercase tracking-widest text-terracotta">
                  THEATRE · 6 LEFT
                </p>
                <p className="font-display text-sm font-bold truncate">
                  Tughlaq Stage Revival
                </p>
              </div>
            </div>

            {/* Card 1 (Front Center) */}
            <div
              style={{
                transform: fanHovered
                  ? 'translate(28px, -6px) rotate(0deg) scale(1.03)'
                  : 'translate(16px, 0px) rotate(0deg)',
              }}
              className="absolute left-6 top-2 w-64 rounded-3xl bg-surface shadow-card-hover overflow-hidden border border-pine/12 transition-transform duration-300 animate-float-slow"
            >
              <div className="h-28 relative">
                <EventPosterArt eventCode="STG-CON-101" category="concert" />
                <span className="absolute top-2.5 right-2.5 rounded-full bg-surface/95 px-2.5 py-0.5 font-mono text-[10px] font-bold text-pine">
                  ₹1,499
                </span>
              </div>
              <div className="p-4 flex items-center justify-between gap-2">
                <div>
                  <p className="font-mono text-[9px] uppercase tracking-widest text-muted">
                    STG-CON-101 · MUMBAI
                  </p>
                  <p className="font-display text-base font-bold">
                    Midnight Analog Live
                  </p>
                </div>
                <span className="rounded-xl bg-terracotta px-2.5 py-1.5 font-mono text-[10px] font-bold text-white">
                  PASS
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Right: Floating Sculpted Auth Card */}
        <main className="w-full max-w-md space-y-4">
          <div className="rounded-3xl border border-pine/10 bg-surface p-7 sm:p-8 shadow-card-hover space-y-6">
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="grid grid-cols-2 rounded-full bg-linen p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => {
                  setMode('login');
                  setErrorMessage(null);
                }}
                className={`rounded-full py-2 text-xs font-bold transition-all ${
                  mode === 'login'
                    ? 'bg-pine text-white shadow-xs'
                    : 'text-muted hover:text-pine'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => {
                  setMode('register');
                  setErrorMessage(null);
                }}
                className={`rounded-full py-2 text-xs font-bold transition-all ${
                  mode === 'register'
                    ? 'bg-pine text-white shadow-xs'
                    : 'text-muted hover:text-pine'
                }`}
              >
                Create Account
              </button>
            </div>

            <form
              onSubmit={(e) => void handleSubmit(e)}
              noValidate
              className="space-y-4"
            >
              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="block text-xs font-semibold text-pine mb-1.5"
                  >
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    placeholder="Ananya Verma"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-2xl border border-pine/15 bg-linen px-4 py-3 text-sm text-pine placeholder:text-muted/65 focus:border-terracotta focus:bg-surface focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-xs font-semibold text-pine mb-1.5"
                >
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-2xl border border-pine/15 bg-linen px-4 py-3 text-sm text-pine placeholder:text-muted/65 focus:border-terracotta focus:bg-surface focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-semibold text-pine mb-1.5"
                >
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  autoComplete={
                    mode === 'login' ? 'current-password' : 'new-password'
                  }
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-2xl border border-pine/15 bg-linen px-4 py-3 text-sm text-pine placeholder:text-muted/65 focus:border-terracotta focus:bg-surface focus:outline-none"
                />
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-2xl border border-crimson/30 bg-rose-50 px-4 py-2.5 text-xs font-medium text-crimson"
                >
                  {errorMessage}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-2xl bg-terracotta px-4 py-3.5 font-mono text-xs font-bold uppercase tracking-wider text-white shadow-sm hover:bg-terracotta-hover disabled:opacity-50 active:scale-[0.99] transition-all"
              >
                {isSubmitting
                  ? 'SIGNING IN...'
                  : mode === 'login'
                    ? 'ENTER STAGECRAFT'
                    : 'CREATE ACCOUNT'}
              </button>
            </form>
          </div>

        </main>
      </div>
    </div>
  );
}
