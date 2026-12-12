import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Compass, LogOut, ShieldCheck, Ticket, Wallet } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function Masthead() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  const initials =
    user?.name
      .split(' ')
      .map((part) => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() ?? 'SC';

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all whitespace-nowrap ${
      isActive
        ? 'bg-pine text-white shadow-sm'
        : 'text-muted hover:bg-sand hover:text-pine'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-pine/10 bg-linen/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-5">
          <Link to="/" className="group flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-pine text-marigold shadow-sm transition-transform group-hover:rotate-6">
              <Ticket className="h-4 w-4" strokeWidth={2} />
            </span>
            <div className="leading-none">
              <span className="font-display text-lg font-extrabold tracking-tight text-pine block">
                stagecraft
              </span>
              <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-muted">
                LIVE PASSES
              </span>
            </div>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-1 rounded-full bg-surface p-1 shadow-xs border border-pine/10"
          >
            <NavLink to="/" end className={navLinkClass}>
              <Compass className="h-3.5 w-3.5" strokeWidth={1.8} />
              Discover
            </NavLink>
            <NavLink to="/bookings" className={navLinkClass}>
              <Wallet className="h-3.5 w-3.5" strokeWidth={1.8} />
              My Passes
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin" className={navLinkClass}>
                <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.8} />
                Admin Console
              </NavLink>
            )}
          </nav>
        </div>

        {user && (
          <div className="flex items-center gap-2.5">
            <div className="hidden md:flex items-center gap-2.5 rounded-full border border-pine/10 bg-surface pl-1.5 pr-3 py-1 shadow-xs">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-marigold/25 font-mono text-[10px] font-bold text-pine">
                {initials}
              </span>
              <span className="text-xs font-semibold text-pine whitespace-nowrap">
                {user.name}
              </span>
              {user.role === 'ADMIN' && (
                <span className="rounded-full bg-pine px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-marigold">
                  ADMIN
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full border border-pine/15 bg-surface px-3.5 py-1.5 text-xs font-semibold text-pine hover:border-crimson/40 hover:text-crimson transition-colors whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.8} />
              Sign Out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
