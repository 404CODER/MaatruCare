import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  ChevronDown,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  Menu,
  QrCode,
  X,
} from 'lucide-react';
import { useAuth } from '@/auth/AuthContext';
import { InstallAppButton } from '@/pwa/components/InstallAppButton';

interface PublicNavbarProps {
  /** Optional class override for page context */
  className?: string;
}

const NAV_LINKS = [
  { label: 'Home', hash: null, to: '/' },
  { label: 'Our Portals', hash: 'portals', to: '/#portals' },
  { label: 'Features', hash: 'features', to: '/#features' },
  { label: 'Safety', hash: 'safety', to: '/#safety' },
  { label: 'Mobile App', hash: null, to: '/qr' },
] as const;

export const PublicNavbar: React.FC<PublicNavbarProps> = ({ className = '' }) => {
  const { session, switchRole, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);

  // Close menus on route change
  useEffect(() => {
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
  }, [location.pathname, location.hash]);

  // Close dropdown/drawer on Escape or outside click
  useEffect(() => {
    if (!profileMenuOpen && !mobileMenuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setProfileMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };

    const handlePointerDown = (event: MouseEvent) => {
      if (
        profileMenuOpen &&
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [profileMenuOpen, mobileMenuOpen]);

  const handleHomeClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    setMobileMenuOpen(false);
    if (location.pathname === '/') {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (location.hash) {
        window.history.replaceState(null, '', '/');
      }
    }
  };

  const handleSectionLink = (
    event: React.MouseEvent<HTMLAnchorElement>,
    hash: string,
    to: string,
  ) => {
    setMobileMenuOpen(false);
    event.preventDefault();
    if (location.pathname === '/') {
      const target = document.getElementById(hash);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        window.history.replaceState(null, '', `/#${hash}`);
      }
    } else {
      navigate(to);
    }
  };

  const handleSignOut = async () => {
    setProfileMenuOpen(false);
    setMobileMenuOpen(false);
    navigate('/', { replace: true });
    await signOut();
  };

  const handleSwitchPortal = async () => {
    if (!session) return;
    const nextRole = session.role === 'asha' ? 'patient' : 'asha';
    setProfileMenuOpen(false);
    setMobileMenuOpen(false);
    await switchRole(nextRole);
    navigate(nextRole === 'asha' ? '/asha' : '/patient');
  };

  const portalPath = session?.role === 'asha' ? '/asha' : '/patient';
  const portalLabel = session?.role === 'asha' ? 'ASHA Saathi Portal' : "Women's Health Portal";
  const firstName = session?.name?.trim().split(/\s+/)[0] || 'Account';
  const initial = firstName.charAt(0).toUpperCase() || 'M';
  const isLoginPage = location.pathname === '/login';

  const isNavItemActive = (to: string, hash: string | null) => {
    if (hash) {
      return location.pathname === '/' && location.hash === `#${hash}`;
    }
    if (to === '/') {
      return location.pathname === '/' && !location.hash;
    }
    return location.pathname === to || (to === '/qr' && location.pathname === '/install');
  };

  return (
    <header
      className={`sticky top-0 z-30 mhc-glass-nav shadow-[0_1px_10px_rgba(31,26,24,0.06)] ${className}`}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3 lg:gap-8">
        {/* Zone 1: Brand Logo & Wordmark */}
        <Link
          to="/"
          onClick={handleHomeClick}
          className="inline-flex items-center gap-2.5 text-base sm:text-lg font-extrabold tracking-tight text-[var(--color-text-primary)] whitespace-nowrap shrink-0 group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)] rounded-[var(--radius-sm)]"
        >
          <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-[var(--radius-md)] bg-[var(--color-action-primary-bg)] group-hover:bg-[var(--color-action-primary-bg-hover)] text-[var(--color-text-inverse)] flex items-center justify-center shrink-0 transition-colors">
            <HeartHandshake className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
          </span>
          <span className="whitespace-nowrap">MaatruCare</span>
        </Link>

        {/* Zone 2: Desktop Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-5 lg:gap-7 text-sm font-semibold text-[var(--color-text-secondary)]"
        >
          {NAV_LINKS.map((item) => {
            const active = isNavItemActive(item.to, item.hash);
            const linkClass = `hover:text-[var(--color-text-brand)] hover:underline underline-offset-4 decoration-[var(--color-berry-300)] transition-colors whitespace-nowrap shrink-0 ${
              active ? 'text-[var(--color-text-brand)]' : ''
            }`;

            if (item.hash) {
              return (
                <a
                  key={item.label}
                  href={item.to}
                  onClick={(e) => handleSectionLink(e, item.hash, item.to)}
                  className={linkClass}
                >
                  {item.label}
                </a>
              );
            }

            if (item.to === '/') {
              return (
                <Link
                  key={item.label}
                  to="/"
                  onClick={handleHomeClick}
                  className={linkClass}
                >
                  {item.label}
                </Link>
              );
            }

            return (
              <Link key={item.label} to={item.to} className={linkClass}>
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Primary Auth Action (always visible on mobile & desktop) + mobile menu toggle */}
        <div className="flex items-center gap-2 shrink-0">
          {session ? (
            <div className="relative" ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={profileMenuOpen}
                aria-label={`Account menu for ${session.name}`}
                className="min-h-[40px] pl-1.5 pr-2.5 sm:pr-3 py-1 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] hover:bg-[var(--color-bg-surface-hover)] text-sm font-semibold text-[var(--color-text-primary)] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span className="w-7 h-7 rounded-full bg-[var(--color-berry-100)] text-[var(--color-text-brand)] text-xs font-bold flex items-center justify-center shrink-0">
                  {initial}
                </span>
                <span className="max-w-[92px] sm:max-w-[140px] truncate">{firstName}</span>
                <ChevronDown
                  className={`w-4 h-4 text-[var(--color-text-tertiary)] shrink-0 transition-transform duration-150 ${
                    profileMenuOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {profileMenuOpen && (
                <div
                  role="menu"
                  aria-label="Account options"
                  className="absolute right-0 mt-2 w-60 rounded-[var(--radius-lg)] bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] shadow-[var(--shadow-lg)] py-2 z-50"
                >
                  <div className="px-4 py-2.5 border-b border-[var(--color-border-subtle)]">
                    <p className="text-sm font-bold text-[var(--color-text-primary)] truncate">
                      {session.name}
                    </p>
                    <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                      {session.role === 'asha' ? 'ASHA worker' : 'Mother / Patient'} &middot; Signed in
                    </p>
                  </div>

                  <div className="py-1">
                    <Link
                      to={portalPath}
                      role="menuitem"
                      className="w-full min-h-[40px] px-4 py-2 text-sm font-semibold text-[var(--color-text-primary)] hover:bg-[var(--color-bg-brand-subtle)] hover:text-[var(--color-text-brand)] flex items-center gap-2.5 transition-colors"
                    >
                      <LayoutDashboard className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">Open {portalLabel}</span>
                    </Link>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => void handleSwitchPortal()}
                      className="w-full min-h-[40px] px-4 py-2 text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-surface-hover)] hover:text-[var(--color-text-primary)] flex items-center gap-2.5 text-left transition-colors cursor-pointer"
                    >
                      <ArrowLeftRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>
                        Switch to {session.role === 'asha' ? 'Patient' : 'ASHA'} portal
                      </span>
                    </button>

                    <Link
                      to="/qr"
                      role="menuitem"
                      className="w-full min-h-[40px] px-4 py-2 text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-surface-hover)] hover:text-[var(--color-text-primary)] flex items-center gap-2.5 transition-colors"
                    >
                      <QrCode className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Mobile App QR</span>
                    </Link>
                  </div>

                  <div className="pt-1 mt-1 border-t border-[var(--color-border-subtle)]">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => void handleSignOut()}
                      className="w-full min-h-[40px] px-4 py-2 text-sm font-semibold text-[var(--color-text-error)] hover:bg-[var(--color-status-error-bg)] flex items-center gap-2.5 text-left transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Link
              to={isLoginPage ? '/signup' : '/login'}
              className="mhc-btn-primary min-h-[40px] px-3.5 sm:px-5 py-2 text-xs sm:text-sm font-semibold inline-flex items-center justify-center whitespace-nowrap shrink-0"
            >
              {isLoginPage ? (
                <>
                  <span className="sm:hidden">Sign Up</span>
                  <span className="hidden sm:inline">Create Account</span>
                </>
              ) : (
                'Sign In'
              )}
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="public-mobile-nav"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden min-h-[40px] min-w-[40px] rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] hover:bg-[var(--color-bg-surface-hover)] text-[var(--color-text-primary)] inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Compact Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          id="public-mobile-nav"
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] px-4 py-3 shadow-[var(--shadow-md)]"
        >
          <div className="flex flex-col divide-y divide-[var(--color-border-subtle)]">
            <div className="pb-2 space-y-0.5">
              {NAV_LINKS.map((item) => {
                const active = isNavItemActive(item.to, item.hash);
                const itemClass = `min-h-[44px] px-2.5 rounded-[var(--radius-sm)] text-sm font-semibold hover:bg-[var(--color-bg-brand-subtle)] hover:text-[var(--color-text-brand)] flex items-center transition-colors ${
                  active
                    ? 'text-[var(--color-text-brand)] bg-[var(--color-bg-brand-subtle)]/60'
                    : 'text-[var(--color-text-primary)]'
                }`;

                if (item.hash) {
                  return (
                    <a
                      key={item.label}
                      href={item.to}
                      onClick={(e) => handleSectionLink(e, item.hash, item.to)}
                      className={itemClass}
                    >
                      {item.label}
                    </a>
                  );
                }

                if (item.to === '/') {
                  return (
                    <Link
                      key={item.label}
                      to="/"
                      onClick={handleHomeClick}
                      className={itemClass}
                    >
                      {item.label}
                    </Link>
                  );
                }

                return (
                  <Link
                    key={item.label}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={itemClass}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>

            <div className="pt-3 flex flex-col gap-2">
              {session ? (
                <>
                  <Link
                    to={portalPath}
                    onClick={() => setMobileMenuOpen(false)}
                    className="mhc-btn-primary w-full min-h-[44px] px-4 py-2.5 text-sm font-semibold inline-flex items-center justify-center gap-2"
                  >
                    <LayoutDashboard className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Open {portalLabel}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-[var(--radius-md)] border border-[var(--color-status-error-border)] bg-[var(--color-status-error-bg)] text-sm font-semibold text-[var(--color-status-error-text)] inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="min-h-[44px] px-3 py-2 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] text-sm font-semibold text-[var(--color-text-primary)] inline-flex items-center justify-center whitespace-nowrap"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/signup"
                    onClick={() => setMobileMenuOpen(false)}
                    className="mhc-btn-primary min-h-[44px] px-3 py-2 text-sm font-semibold inline-flex items-center justify-center whitespace-nowrap"
                  >
                    Get Started
                  </Link>
                </div>
              )}

              <div className="pt-1">
                <InstallAppButton variant="compact" />
              </div>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
};
