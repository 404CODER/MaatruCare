import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeftRight,
  Baby,
  Bell,
  CalendarCheck2,
  ChevronDown,
  Download,
  HeartHandshake,
  Home,
  Lock,
  LogOut,
  Menu,
  MessageCircleHeart,
  QrCode,
  RefreshCw,
  ShieldAlert,
  ShoppingBag,
  SmilePlus,
  Stethoscope,
  TrendingUp,
  Unlock,
  UserCog,
  Utensils,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/auth/AuthContext';
import { usePwa } from '@/pwa/PwaContext';
import { InstallAppButton } from '@/pwa/components/InstallAppButton';
import { OfflineSyncStatusCard } from '@/pwa/components/OfflineSyncStatusCard';
import { useUnifiedStore } from '@/shared/store/UnifiedStoreContext';
import { UI_COPY } from '@/pregnancy-portal/general/data/i18n';
import { PregnancyChatbot } from '@/shared/components/PregnancyChatbot';
import type { AppLanguage } from '@/shared/types/unified';

export interface AppShellAshaControls {
  isAuthorizedUnlocked: boolean;
  onTogglePrivacyLock: () => void;
  unreadNotifCount: number;
  onOpenNotifications: () => void;
  pendingDraftCount: number;
  onOpenSyncDrawer: () => void;
  onToggleMobileDrawer: () => void;
  ashaLang: 'en' | 'kn';
  onToggleAshaLang: () => void;
}

interface AppShellProps {
  children: React.ReactNode;
  ashaControls?: AppShellAshaControls;
}

export const AppShell: React.FC<AppShellProps> = ({ children, ashaControls }) => {
  const { session, switchRole, signOut } = useAuth();
  const { isInstalled, triggerInstall } = usePwa();
  const { state, isOnline, setPatientLang } = useUnifiedStore();
  const navigate = useNavigate();
  const location = useLocation();

  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const moreMenuRef = useRef<HTMLDivElement | null>(null);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);

  // Close menus automatically on route change
  useEffect(() => {
    setMoreMenuOpen(false);
    setProfileMenuOpen(false);
    setMobileNavOpen(false);
  }, [location.pathname, location.search]);

  // Close open dropdowns/drawers on Escape or outside click
  useEffect(() => {
    if (!moreMenuOpen && !profileMenuOpen && !mobileNavOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMoreMenuOpen(false);
        setProfileMenuOpen(false);
        setMobileNavOpen(false);
      }
    };

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (moreMenuOpen && moreMenuRef.current && !moreMenuRef.current.contains(target)) {
        setMoreMenuOpen(false);
      }
      if (profileMenuOpen && profileMenuRef.current && !profileMenuRef.current.contains(target)) {
        setProfileMenuOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [moreMenuOpen, profileMenuOpen, mobileNavOpen]);

  if (!session) {
    return <>{children}</>;
  }

  const isAsha = session.role === 'asha';
  const lang = state.patientLang;
  const isPatientHome =
    !isAsha && (location.pathname === '/patient' || location.pathname === '/patient/');

  const displayName = session.name?.trim() || 'Account';
  const firstName = displayName.split(/\s+/)[0] || 'Account';
  const initial = firstName.charAt(0).toUpperCase() || 'M';

  // Primary 7 single-line patient navigation links for desktop bar
  const patientPrimaryNav = [
    {
      to: '/patient',
      label: UI_COPY.nav.home[lang],
      icon: Home,
      match: (p: string) => p === '/patient' || p === '/patient/',
    },
    {
      to: '/patient/checkin',
      label: UI_COPY.nav.checkin[lang],
      icon: SmilePlus,
      match: (p: string) => p.startsWith('/patient/checkin'),
    },
    {
      to: '/patient/nutrition',
      label: UI_COPY.nav.nutrition[lang],
      icon: Utensils,
      match: (p: string) =>
        p.startsWith('/patient/nutrition') ||
        p.startsWith('/patient/food-summary') ||
        p.startsWith('/patient/stage-nutrition') ||
        p.startsWith('/patient/meal-planning'),
    },
    {
      to: '/patient/baby-tracker',
      label: 'Baby Tracker',
      icon: Baby,
      match: (p: string) => p.startsWith('/patient/baby-tracker'),
    },
    {
      to: '/patient/wellness',
      label: 'Wellness',
      icon: Activity,
      match: (p: string) => p.startsWith('/patient/wellness'),
    },
    {
      to: '/patient/appointments',
      label: 'Appointments',
      icon: CalendarCheck2,
      match: (p: string) =>
        p.startsWith('/patient/appointments') ||
        p.startsWith('/patient/care') ||
        p.startsWith('/patient/asha'),
    },
    {
      to: '/patient/community',
      label: 'Community',
      icon: MessageCircleHeart,
      match: (p: string) => p.startsWith('/patient/community'),
    },
  ];

  // Secondary links tucked cleanly under "More" on desktop
  const patientMoreNav = [
    {
      to: '/patient/shopping',
      label: 'Shopping',
      description: 'Maternal essentials store',
      icon: ShoppingBag,
      match: (p: string) => p.startsWith('/patient/shopping'),
    },
    {
      to: '/patient/progress',
      label: UI_COPY.nav.progress[lang],
      description: 'Check-in & nutrition history',
      icon: TrendingUp,
      match: (p: string) => p.startsWith('/patient/progress'),
    },
    {
      to: '/patient/emergency',
      label: 'Emergency SOS',
      description: 'Trusted contacts & helplines',
      icon: ShieldAlert,
      match: (p: string) => p.startsWith('/patient/emergency'),
    },
    {
      to: '/qr',
      label: 'Mobile App QR',
      description: 'Install on Android or iPhone',
      icon: QrCode,
      match: (p: string) => p === '/qr' || p === '/install',
    },
  ];

  const isMoreActive = patientMoreNav.some((item) => item.match(location.pathname));

  const ashaTopNavItems = [
    { to: '/asha', label: 'Home', match: (p: string) => p === '/asha' || p === '/asha/' },
    {
      to: '/asha/patients',
      label: 'Patients',
      match: (p: string) => p.startsWith('/asha/patients'),
    },
    { to: '/asha/calendar', label: 'Calendar', match: (p: string) => p.startsWith('/asha/calendar') },
    { to: '/asha/benefits', label: 'Benefits', match: (p: string) => p.startsWith('/asha/benefits') },
    { to: '/asha/escalations', label: 'Escalations', match: (p: string) => p.startsWith('/asha/escalations') },
    { to: '/asha/reports', label: 'Reports', match: (p: string) => p.startsWith('/asha/reports') },
  ];

  const handleSwitchPortal = async () => {
    setProfileMenuOpen(false);
    setMobileNavOpen(false);
    const nextRole = isAsha ? 'patient' : 'asha';
    await switchRole(nextRole);
    navigate(nextRole === 'asha' ? '/asha' : '/patient');
  };

  const handleSignOut = async () => {
    setProfileMenuOpen(false);
    setMobileNavOpen(false);
    setMoreMenuOpen(false);
    navigate('/', { replace: true });
    await signOut();
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-bg-canvas)] text-[var(--color-text-primary)] overflow-x-clip">
      <a href="#main-content" className="nurture-skip-link">
        Skip to main content
      </a>

      {/* Sticky Top Navigation Bar */}
      <header className="sticky top-0 z-40 mhc-glass-nav shadow-[0_1px_10px_rgba(31,26,24,0.06)]">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-3">
          {/* Zone 1: Brand + Portal Label */}
          <div className="flex items-center gap-2 shrink-0 min-w-0">
            {isAsha && ashaControls && (
              <button
                type="button"
                onClick={ashaControls.onToggleMobileDrawer}
                aria-label="Open ASHA navigation menu"
                className="lg:hidden min-h-[40px] min-w-[40px] rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] flex items-center justify-center text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-surface-hover)] hover:text-[var(--color-text-primary)] transition-colors cursor-pointer shrink-0"
              >
                <Menu className="w-5 h-5" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate(isAsha ? '/asha' : '/patient')}
              className="flex items-center gap-2.5 text-left cursor-pointer group shrink-0 rounded-[var(--radius-sm)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]"
            >
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-[var(--radius-md)] bg-[var(--color-action-primary-bg)] group-hover:bg-[var(--color-action-primary-bg-hover)] text-[var(--color-text-inverse)] flex items-center justify-center shrink-0 transition-colors">
                {isAsha ? (
                  <Stethoscope className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
                ) : (
                  <HeartHandshake className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0">
                <span className="text-[15px] sm:text-base font-extrabold tracking-tight text-[var(--color-text-primary)] block leading-tight whitespace-nowrap">
                  MaatruCare
                </span>
                <span className="text-[11px] font-semibold text-[var(--color-text-secondary)] block leading-tight whitespace-nowrap">
                  {isAsha ? 'ASHA Portal' : 'Pregnancy Portal'}
                </span>
              </div>
            </button>
          </div>

          {/* Zone 2: Desktop Primary Navigation */}
          {isAsha ? (
            <nav
              aria-label="ASHA Primary Navigation"
              className="hidden xl:flex items-center gap-4 min-w-0"
            >
              {ashaTopNavItems.map((item) => {
                const active = item.match(location.pathname);
                return (
                  <button
                    key={item.to}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => navigate(item.to)}
                    className={`py-2 text-sm font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                      active
                        ? 'border-[var(--color-border-brand)] text-[var(--color-text-brand)] font-bold'
                        : 'border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:border-[var(--color-neutral-300)]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
          ) : (
            <nav
              aria-label="Pregnancy Portal Navigation"
              className="hidden lg:flex items-center gap-3 xl:gap-4.5 min-w-0"
            >
              {patientPrimaryNav.map((item) => {
                const active = item.match(location.pathname);
                return (
                  <button
                    key={item.to}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => navigate(item.to)}
                    className={`py-2 text-[13px] xl:text-sm font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                      active
                        ? 'border-[var(--color-border-brand)] text-[var(--color-text-brand)] font-bold'
                        : 'border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:border-[var(--color-neutral-300)]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}

              {/* "More" dropdown (Shopping, Progress, Emergency SOS, Mobile QR) */}
              <div className="relative shrink-0" ref={moreMenuRef}>
                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen((prev) => !prev);
                    setProfileMenuOpen(false);
                  }}
                  aria-haspopup="menu"
                  aria-expanded={moreMenuOpen}
                  className={`py-2 text-[13px] xl:text-sm font-semibold whitespace-nowrap inline-flex items-center gap-1 border-b-2 transition-colors cursor-pointer ${
                    isMoreActive || moreMenuOpen
                      ? 'border-[var(--color-border-brand)] text-[var(--color-text-brand)] font-bold'
                      : 'border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:border-[var(--color-neutral-300)]'
                  }`}
                >
                  <span>More</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-150 ${
                      moreMenuOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {moreMenuOpen && (
                  <div
                    role="menu"
                    aria-label="More portal sections"
                    className="absolute right-0 mt-2.5 w-60 rounded-[var(--radius-lg)] bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] shadow-[var(--shadow-lg)] py-1.5 z-50"
                  >
                    {patientMoreNav.map((item) => {
                      const Icon = item.icon;
                      const active = item.match(location.pathname);
                      return (
                        <button
                          key={item.to}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMoreMenuOpen(false);
                            navigate(item.to);
                          }}
                          className={`w-full min-h-[44px] px-3.5 py-2 text-left flex items-center gap-3 transition-colors cursor-pointer ${
                            active
                              ? 'bg-[var(--color-bg-brand-subtle)] text-[var(--color-text-brand)]'
                              : 'text-[var(--color-text-primary)] hover:bg-[var(--color-bg-surface-hover)]'
                          }`}
                        >
                          <Icon
                            className={`w-4 h-4 shrink-0 ${
                              active ? 'text-[var(--color-text-brand)]' : 'text-[var(--color-text-secondary)]'
                            }`}
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <span className="text-sm font-semibold block leading-tight truncate">
                              {item.label}
                            </span>
                            <span className="text-[11px] text-[var(--color-text-tertiary)] block leading-tight mt-0.5 truncate">
                              {item.description}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </nav>
          )}

          {/* Zone 3: Right Utility & Account Controls */}
          <div className="flex items-center gap-2 shrink-0">
            {isAsha && ashaControls ? (
              <>
                <span
                  className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${
                    isOnline
                      ? 'bg-[var(--color-status-success-bg)] text-[var(--color-status-success-text)] border-[var(--color-status-success-border)]'
                      : 'bg-[var(--color-status-warning-bg)] text-[var(--color-status-warning-text)] border-[var(--color-status-warning-border)]'
                  }`}
                >
                  {isOnline ? (
                    <Wifi className="w-3.5 h-3.5 text-[var(--color-status-success-icon)]" aria-hidden="true" />
                  ) : (
                    <WifiOff className="w-3.5 h-3.5 text-[var(--color-status-warning-icon)]" aria-hidden="true" />
                  )}
                  <span>{isOnline ? 'Online' : 'Offline'}</span>
                </span>

                <button
                  type="button"
                  onClick={ashaControls.onOpenSyncDrawer}
                  className="min-h-[38px] px-2.5 py-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] hover:bg-[var(--color-bg-surface-hover)] text-xs font-semibold text-[var(--color-text-primary)] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                  title="Offline sync queue"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-[var(--color-text-brand)]" aria-hidden="true" />
                  <span className="hidden sm:inline">Sync</span>
                  {ashaControls.pendingDraftCount > 0 && (
                    <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[var(--color-action-primary-bg)] text-[var(--color-text-inverse)] text-[11px] font-bold inline-flex items-center justify-center tabular-nums">
                      {ashaControls.pendingDraftCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={ashaControls.onTogglePrivacyLock}
                  className={`min-h-[38px] px-2.5 py-1.5 rounded-[var(--radius-md)] border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                    ashaControls.isAuthorizedUnlocked
                      ? 'bg-[var(--color-bg-brand-muted)] border-[var(--color-berry-200)] text-[var(--color-text-brand)] hover:bg-[var(--color-berry-200)]/60'
                      : 'bg-[var(--color-bg-surface)] border-[var(--color-border-subtle)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-surface-hover)] hover:text-[var(--color-text-primary)]'
                  }`}
                  title={ashaControls.isAuthorizedUnlocked ? 'Lock patient PII' : 'Unlock patient PII (PIN 1234)'}
                >
                  {ashaControls.isAuthorizedUnlocked ? (
                    <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span className="hidden md:inline">
                    {ashaControls.isAuthorizedUnlocked ? 'Unlocked' : 'Privacy lock'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={ashaControls.onOpenNotifications}
                  className="relative min-h-[38px] min-w-[38px] px-2 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] hover:bg-[var(--color-bg-surface-hover)] flex items-center justify-center text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors cursor-pointer"
                  aria-label={`Open notifications${ashaControls.unreadNotifCount > 0 ? `, ${ashaControls.unreadNotifCount} unread` : ''}`}
                >
                  <Bell className="w-4 h-4" aria-hidden="true" />
                  {ashaControls.unreadNotifCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[var(--color-action-primary-bg)] text-[var(--color-text-inverse)] text-[11px] font-bold flex items-center justify-center tabular-nums">
                      {ashaControls.unreadNotifCount > 99 ? '99+' : ashaControls.unreadNotifCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={ashaControls.onToggleAshaLang}
                  className="min-h-[38px] px-2.5 py-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] hover:bg-[var(--color-bg-brand-subtle)] hover:border-[var(--color-berry-200)] text-xs font-semibold text-[var(--color-text-brand)] whitespace-nowrap transition-colors cursor-pointer"
                >
                  {ashaControls.ashaLang === 'en' ? 'EN / ಕನ್ನಡ' : 'ಕನ್ನಡ / EN'}
                </button>

                <button
                  type="button"
                  onClick={() => void handleSwitchPortal()}
                  className="mhc-btn-ghost min-h-[38px] px-2.5 py-1.5 text-xs sm:text-sm inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  title="Switch to Pregnancy portal"
                >
                  <ArrowLeftRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">Pregnancy</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="min-h-[38px] px-2.5 py-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] hover:bg-[var(--color-status-error-bg)] hover:border-[var(--color-status-error-border)] text-xs sm:text-sm font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-status-error-text)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="hidden md:inline">Sign Out</span>
                </button>
              </>
            ) : (
              <>
                {/* Desktop Language Selector */}
                <select
                  aria-label="Language selector"
                  value={lang}
                  onChange={(e) => setPatientLang(e.target.value as AppLanguage)}
                  className="hidden sm:block min-h-[38px] px-2.5 py-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] hover:border-[var(--color-border-default)] text-xs font-semibold text-[var(--color-text-primary)] cursor-pointer focus:border-[var(--color-focus-ring)] shrink-0"
                >
                  <option value="en">EN</option>
                  <option value="hi">हिन्दी</option>
                  <option value="kn">ಕನ್ನಡ</option>
                </select>

                {/* Native Install App trigger (only when browser fires beforeinstallprompt) */}
                <div className="hidden xl:flex shrink-0">
                  <InstallAppButton
                    variant="compact"
                    label="Install"
                    hideWhenInstalled
                    onlyWhenPromptAvailable
                  />
                </div>

                {/* Profile & Portal Menu */}
                <div className="relative shrink-0" ref={profileMenuRef}>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen((prev) => !prev);
                      setMoreMenuOpen(false);
                      setMobileNavOpen(false);
                    }}
                    aria-haspopup="menu"
                    aria-expanded={profileMenuOpen}
                    aria-label={`Profile menu for ${displayName}`}
                    className="min-h-[38px] sm:min-h-[40px] pl-1.5 pr-2 sm:pr-2.5 py-1 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] hover:bg-[var(--color-bg-surface-hover)] text-xs sm:text-sm font-semibold text-[var(--color-text-primary)] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span className="w-7 h-7 rounded-full bg-[var(--color-berry-100)] text-[var(--color-text-brand)] text-xs font-bold flex items-center justify-center shrink-0">
                      {initial}
                    </span>
                    <span className="hidden sm:inline max-w-[84px] xl:max-w-[96px] truncate">
                      {firstName}
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-[var(--color-text-tertiary)] shrink-0 transition-transform duration-150 ${
                        profileMenuOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  {profileMenuOpen && (
                    <div
                      role="menu"
                      aria-label="Account and portal options"
                      className="absolute right-0 mt-2 w-64 rounded-[var(--radius-lg)] bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] shadow-[var(--shadow-lg)] py-2 z-50"
                    >
                      <div className="px-4 py-2.5 border-b border-[var(--color-border-subtle)]">
                        <p className="text-sm font-bold text-[var(--color-text-primary)] truncate">
                          {displayName}
                        </p>
                        <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                          Mother / Patient &middot; Pregnancy Portal
                        </p>
                      </div>

                      <div className="py-1">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            navigate('/patient/profile');
                          }}
                          className="w-full min-h-[42px] px-4 py-2 text-sm font-semibold text-[var(--color-text-primary)] hover:bg-[var(--color-bg-brand-subtle)] hover:text-[var(--color-text-brand)] flex items-center gap-2.5 text-left transition-colors cursor-pointer"
                        >
                          <UserCog className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>{UI_COPY.editProfile[lang]}</span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => void handleSwitchPortal()}
                          className="w-full min-h-[42px] px-4 py-2 text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-surface-hover)] hover:text-[var(--color-text-primary)] flex items-center gap-2.5 text-left transition-colors cursor-pointer"
                        >
                          <ArrowLeftRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Switch to ASHA Portal</span>
                        </button>

                        {!isInstalled && (
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setProfileMenuOpen(false);
                              void triggerInstall();
                            }}
                            className="w-full min-h-[42px] px-4 py-2 text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-surface-hover)] hover:text-[var(--color-text-primary)] flex items-center gap-2.5 text-left transition-colors cursor-pointer"
                          >
                            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Install MaatruCare App</span>
                          </button>
                        )}

                        <Link
                          to="/qr"
                          role="menuitem"
                          onClick={() => setProfileMenuOpen(false)}
                          className="w-full min-h-[42px] px-4 py-2 text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-surface-hover)] hover:text-[var(--color-text-primary)] flex items-center gap-2.5 transition-colors"
                        >
                          <QrCode className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Mobile App QR</span>
                        </Link>
                      </div>

                      <div className="sm:hidden px-4 py-2 border-t border-[var(--color-border-subtle)] flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[var(--color-text-secondary)]">
                          Language
                        </span>
                        <select
                          aria-label="Mobile language selector"
                          value={lang}
                          onChange={(e) => setPatientLang(e.target.value as AppLanguage)}
                          className="min-h-[34px] px-2 py-1 rounded-[var(--radius-sm)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface-subtle)] text-xs font-semibold text-[var(--color-text-primary)]"
                        >
                          <option value="en">EN</option>
                          <option value="hi">हिन्दी</option>
                          <option value="kn">ಕನ್ನಡ</option>
                        </select>
                      </div>

                      <div className="pt-1.5 mt-1 border-t border-[var(--color-border-subtle)]">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => void handleSignOut()}
                          className="w-full min-h-[42px] px-4 py-2 text-sm font-semibold text-[var(--color-text-error)] hover:bg-[var(--color-status-error-bg)] flex items-center gap-2.5 text-left transition-colors cursor-pointer"
                        >
                          <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Explicit Desktop Sign Out separated by subtle vertical divider to prevent accidental taps */}
                <span
                  aria-hidden="true"
                  className="hidden xl:inline-block h-5 w-px bg-[var(--color-border-subtle)] mx-0.5 shrink-0"
                />
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="hidden xl:inline-flex min-h-[38px] px-3 py-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] hover:bg-[var(--color-status-error-bg)] hover:border-[var(--color-status-error-border)] text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-status-error-text)] items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>

                {/* Mobile & Tablet Menu Toggle */}
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen((prev) => !prev);
                    setProfileMenuOpen(false);
                  }}
                  aria-expanded={mobileNavOpen}
                  aria-controls="patient-mobile-drawer"
                  aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
                  className="lg:hidden min-h-[40px] min-w-[40px] rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] hover:bg-[var(--color-bg-surface-hover)] text-[var(--color-text-primary)] inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  {mobileNavOpen ? (
                    <X className="w-5 h-5" aria-hidden="true" />
                  ) : (
                    <Menu className="w-5 h-5" aria-hidden="true" />
                  )}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Patient Mobile / Tablet Drawer (< lg) */}
        {!isAsha && mobileNavOpen && (
          <nav
            id="patient-mobile-drawer"
            aria-label="Pregnancy Portal Mobile Menu"
            className="lg:hidden border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] px-4 py-3 shadow-[var(--shadow-lg)] max-h-[calc(100dvh-4rem)] overflow-y-auto"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
              {[
                ...patientPrimaryNav,
                {
                  to: '/patient/shopping',
                  label: 'Shopping',
                  icon: ShoppingBag,
                  match: (p: string) => p.startsWith('/patient/shopping'),
                },
                {
                  to: '/patient/progress',
                  label: UI_COPY.nav.progress[lang],
                  icon: TrendingUp,
                  match: (p: string) => p.startsWith('/patient/progress'),
                },
                {
                  to: '/patient/emergency',
                  label: 'Emergency SOS',
                  icon: ShieldAlert,
                  match: (p: string) => p.startsWith('/patient/emergency'),
                },
              ].map((item) => {
                const Icon = item.icon;
                const active = item.match(location.pathname);
                return (
                  <button
                    key={item.to}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => {
                      setMobileNavOpen(false);
                      navigate(item.to);
                    }}
                    className={`min-h-[44px] px-3 py-2 rounded-[var(--radius-md)] text-sm font-semibold flex items-center gap-3 text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--color-bg-brand-subtle)] text-[var(--color-text-brand)]'
                        : 'text-[var(--color-text-primary)] hover:bg-[var(--color-bg-surface-hover)]'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-[var(--color-text-brand)]' : 'text-[var(--color-text-secondary)]'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-3 pt-3 border-t border-[var(--color-border-subtle)] flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  navigate('/patient/profile');
                }}
                className="min-h-[40px] px-3 py-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface-subtle)] text-xs font-semibold text-[var(--color-text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <UserCog className="w-3.5 h-3.5 text-[var(--color-text-brand)]" aria-hidden="true" />
                <span>{UI_COPY.editProfile[lang]}</span>
              </button>

              <button
                type="button"
                onClick={() => void handleSwitchPortal()}
                className="min-h-[40px] px-3 py-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface-subtle)] text-xs font-semibold text-[var(--color-text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5 text-[var(--color-text-brand)]" aria-hidden="true" />
                <span>ASHA Portal</span>
              </button>

              <Link
                to="/qr"
                onClick={() => setMobileNavOpen(false)}
                className="min-h-[40px] px-3 py-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface-subtle)] text-xs font-semibold text-[var(--color-text-primary)] inline-flex items-center gap-1.5"
              >
                <QrCode className="w-3.5 h-3.5 text-[var(--color-text-brand)]" aria-hidden="true" />
                <span>Mobile QR</span>
              </Link>
            </div>
          </nav>
        )}
      </header>

      {/* Main Content */}
      <div id="main-content" className="flex-1 flex flex-col">
        {children}
      </div>

      {/* Quiet Global Portal Footer (avoids overlapping Care Chat launcher on the right) */}
      <footer className="border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] px-4 sm:px-6 pt-4 pb-24 md:pb-5 mt-6">
        <div className="max-w-7xl mx-auto space-y-3 md:pr-36">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--color-text-secondary)]">
              <span className="font-bold text-[var(--color-text-primary)]">MaatruCare</span>
              <span aria-hidden="true">&middot;</span>
              <span>{isAsha ? 'ASHA Saathi Portal' : 'Pregnancy Portal'}</span>
              <span aria-hidden="true" className="hidden sm:inline">&middot;</span>
              <span className="hidden sm:inline text-[var(--color-text-tertiary)]">
                Informational support &mdash; always consult your doctor for clinical care
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                to="/qr"
                className="min-h-[34px] px-2.5 py-1 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] hover:bg-[var(--color-bg-surface-hover)] text-xs font-semibold text-[var(--color-text-primary)] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
              >
                <QrCode className="w-3.5 h-3.5 text-[var(--color-text-brand)]" aria-hidden="true" />
                <span>Mobile App QR</span>
              </Link>
            </div>
          </div>

          {!isPatientHome && <OfflineSyncStatusCard compact />}
        </div>
      </footer>

      {/* Non-intrusive offline connectivity notice (hidden while online) */}
      {!isOnline && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[76px] md:bottom-5 left-3 sm:left-5 z-30 inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-status-warning-border)] bg-[var(--color-status-warning-bg)] px-3 py-2 text-xs font-semibold text-[var(--color-status-warning-text)] shadow-[var(--shadow-md)] max-w-[calc(100vw-5.5rem)]"
        >
          <WifiOff className="w-3.5 h-3.5 text-[var(--color-status-warning-icon)] shrink-0" aria-hidden="true" />
          <span className="truncate">Offline mode &mdash; local drafts active</span>
        </div>
      )}

      {/* Persistent Bottom-Right Pregnancy Care Chatbot */}
      <PregnancyChatbot />
    </div>
  );
};
