import React from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Compass,
  Info,
  Share,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/auth/AuthContext';
import { usePwa } from './PwaContext';
import { InstallAppButton } from './components/InstallAppButton';
import { OfflineSyncStatusCard } from './components/OfflineSyncStatusCard';
import { QrInstallCard } from './components/QrInstallCard';

interface QrPageProps {
  showSyncStatus?: boolean;
}

export const QrPage: React.FC<QrPageProps> = ({ showSyncStatus = false }) => {
  const { session } = useAuth();
  const { platform, browser, isInstalled, isStandalone, installOutcome } = usePwa();

  const returnPath = session
    ? session.role === 'asha'
      ? '/asha'
      : '/patient'
    : '/login';
  const returnLabel = session
    ? session.role === 'asha'
      ? 'Back to ASHA Portal'
      : 'Back to Pregnancy Portal'
    : 'Sign in to MaatruCare';

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-bg-canvas)] text-[var(--color-text-primary)]">
      <a href="#qr-main" className="nurture-skip-link">
        Skip to main content
      </a>

      {/* Header */}
      <header className="mhc-glass-nav sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to={returnPath} className="flex items-center gap-3 group">
            <img
              src="/pwa-192x192.png"
              alt="MaatruCare logo"
              className="w-10 h-10 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] shrink-0"
            />
            <div>
              <span className="text-lg font-bold tracking-tight text-[var(--color-text-primary)] block leading-tight">
                MaatruCare
              </span>
              <span className="text-xs font-medium text-[var(--color-text-secondary)] block leading-tight">
                Maternal healthcare and support platform
              </span>
            </div>
          </Link>

          <Link
            to={returnPath}
            className="mhc-btn-secondary min-h-[40px] px-3.5 py-2 text-xs sm:text-sm inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{returnLabel}</span>
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main
        id="qr-main"
        className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6 mhc-fade-up"
      >
        {/* Hero Card */}
        <section className="mhc-hero p-6 sm:p-8 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex items-start gap-4 max-w-2xl">
              <img
                src="/pwa-192x192.png"
                alt="MaatruCare logo"
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-[var(--radius-lg)] border border-[var(--color-berry-200)] shadow-[var(--shadow-sm)] shrink-0"
              />
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.04em] text-[var(--color-text-brand)]">
                  <Smartphone className="w-4 h-4" aria-hidden="true" />
                  <span>Progressive Web App (PWA)</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-[-0.01em] text-[var(--color-text-primary)]">
                  Install MaatruCare on Your Mobile
                </h1>
                <p className="text-sm sm:text-base text-[var(--color-text-secondary)] leading-relaxed">
                  Scan the QR code to open MaatruCare in your mobile browser, then install it or add it to your home screen for a fast standalone experience &mdash; no APK or Play Store download required.
                </p>
              </div>
            </div>

            <div className="shrink-0">
              <InstallAppButton variant="primary" hideWhenInstalled />
            </div>
          </div>

          {isInstalled && (
            <div className="nurture-alert-success p-3.5 flex items-start gap-2.5 text-xs sm:text-sm" role="status">
              <CheckCircle2
                className="w-5 h-5 text-[var(--color-status-success-icon)] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <p className="font-bold text-[var(--color-status-success-text)]">
                  {isStandalone
                    ? 'Running as an installed app'
                    : 'Installation confirmed by browser'}
                </p>
                <p className="text-[var(--color-text-secondary)] mt-0.5">
                  {isStandalone
                    ? 'MaatruCare is currently launched in standalone mode from your home screen.'
                    : 'Your browser confirmed MaatruCare was added to your device home screen.'}
                </p>
              </div>
            </div>
          )}

          {installOutcome === 'accepted_pending' && !isInstalled && (
            <div className="nurture-alert-info p-3.5 flex items-start gap-2.5 text-xs sm:text-sm" role="status">
              <Clock
                className="w-4 h-4 text-[var(--color-status-info-icon)] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="text-[var(--color-text-secondary)]">
                Install prompt accepted. Waiting for your browser to confirm installation before marking MaatruCare as installed.
              </p>
            </div>
          )}

          <div className="nurture-alert-info p-3.5 flex items-start gap-2.5 text-xs sm:text-sm">
            <Info className="w-4 h-4 text-[var(--color-status-info-icon)] shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-[var(--color-text-secondary)]">
              Supported browsers (such as Android Chrome, Edge, and Brave) offer a direct <strong>Install App</strong> or <strong>Add to Home screen</strong> option. Once added, tapping the MaatruCare icon opens the installed standalone experience (or your browser&apos;s supported shortcut mode on Brave/iOS).
            </p>
          </div>
        </section>

        {/* QR Code + Step-by-Step Mobile PWA Instructions */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-6 flex flex-col">
            <QrInstallCard />
          </div>

          <div className="lg:col-span-6 flex flex-col gap-5">
            {/* Primary 7-Step Instructions */}
            <section
              aria-labelledby="mobile-steps-heading"
              className="mhc-card p-6 sm:p-7 space-y-4"
            >
              <div className="space-y-1">
                <h2
                  id="mobile-steps-heading"
                  className="text-lg sm:text-xl font-bold text-[var(--color-text-primary)]"
                >
                  Access &amp; Install MaatruCare on Mobile
                </h2>
                <p className="text-xs sm:text-sm text-[var(--color-text-secondary)]">
                  Follow these steps after scanning the public HTTPS QR code:
                </p>
              </div>

              <ol className="list-decimal pl-5 space-y-2.5 text-sm text-[var(--color-text-primary)] font-medium leading-relaxed">
                <li>Open your mobile camera or QR scanner.</li>
                <li>Scan the QR code displayed on the screen.</li>
                <li>Tap the website link that appears.</li>
                <li>MaatruCare opens in your mobile browser.</li>
                <li>
                  <span>Tap the <strong>Install MaatruCare App</strong> button when shown, or open your browser menu:</span>
                  <ul className="list-disc pl-5 mt-2 space-y-1.5 text-xs sm:text-sm font-normal text-[var(--color-text-secondary)]">
                    <li>
                      <strong className="font-semibold text-[var(--color-text-primary)]">
                        Android Chrome:
                      </strong>{' '}
                      Three-dot menu (&#8942;) &rarr; Install app or Add to Home screen.
                    </li>
                    <li>
                      <strong className="font-semibold text-[var(--color-text-primary)]">
                        Android Brave:
                      </strong>{' '}
                      Browser menu (&#8942;) &rarr; Install app or Add to Home screen (wording varies by Brave version).
                    </li>
                    <li>
                      <strong className="font-semibold text-[var(--color-text-primary)]">
                        iPhone / iPad Safari:
                      </strong>{' '}
                      Share button &rarr; Add to Home Screen.
                    </li>
                  </ul>
                </li>
                <li>Confirm installation when prompted by your browser.</li>
                <li>Tap the <strong>MaatruCare</strong> icon on your mobile home screen to launch anytime.</li>
              </ol>
            </section>

            {/* Dedicated Android (Chrome & Brave) & iPhone Quick Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
              <section
                aria-labelledby="android-guide-heading"
                className="mhc-card p-5 space-y-2.5 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3
                      id="android-guide-heading"
                      className="text-sm font-bold text-[var(--color-text-primary)] flex items-center gap-1.5"
                    >
                      <Compass className="w-4 h-4 text-[var(--color-text-brand)] shrink-0" aria-hidden="true" />
                      <span>Android (Chrome &amp; Brave)</span>
                    </h3>
                    {platform === 'android' && (
                      <span className="px-2 py-0.5 rounded-[var(--radius-xs)] bg-[var(--color-bg-accent)] text-[var(--color-text-on-accent)] text-[11px] font-bold shrink-0">
                        {browser === 'brave' ? 'Brave' : 'Android'}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                    Use the in-app <strong className="text-[var(--color-text-primary)]">Install MaatruCare App</strong> button when available, or open the browser menu (<strong className="text-[var(--color-text-primary)]">&#8942;</strong>) and choose{' '}
                    <strong className="text-[var(--color-text-primary)]">Install app</strong> /{' '}
                    <strong className="text-[var(--color-text-primary)]">Add to Home screen</strong>. Brave preserves both home-screen shortcuts and standalone PWA install support.
                  </p>
                </div>
                <p className="text-[11px] text-[var(--color-text-tertiary)] pt-2 border-t border-[var(--color-border-subtle)]">
                  Uses adaptive maskable icon support for clean circular/squircle shapes.
                </p>
              </section>

              <section
                aria-labelledby="iphone-guide-heading"
                className="mhc-card p-5 space-y-2.5 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3
                      id="iphone-guide-heading"
                      className="text-sm font-bold text-[var(--color-text-primary)] flex items-center gap-1.5"
                    >
                      <Share className="w-4 h-4 text-[var(--color-text-brand)] shrink-0" aria-hidden="true" />
                      <span>iPhone &amp; iPad (Safari)</span>
                    </h3>
                    {platform === 'ios' && (
                      <span className="px-2 py-0.5 rounded-[var(--radius-xs)] bg-[var(--color-bg-accent)] text-[var(--color-text-on-accent)] text-[11px] font-bold shrink-0">
                        This device
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                    iOS Safari does not display an automatic install banner. Tap the{' '}
                    <strong className="text-[var(--color-text-primary)]">Share</strong> button in Safari&apos;s toolbar, choose{' '}
                    <strong className="text-[var(--color-text-primary)]">Add to Home Screen</strong>, verify <strong className="text-[var(--color-text-primary)]">MaatruCare</strong>, and tap{' '}
                    <strong className="text-[var(--color-text-primary)]">Add</strong>.
                  </p>
                </div>
                <p className="text-[11px] text-[var(--color-text-tertiary)] pt-2 border-t border-[var(--color-border-subtle)]">
                  Configured with a 180&times;180 PNG Apple Touch Icon and standalone launch tags.
                </p>
              </section>
            </div>
          </div>
        </div>

        {showSyncStatus && <OfflineSyncStatusCard />}

        {/* Privacy & Offline Security Note */}
        <section className="mhc-card-flat p-5 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[var(--color-text-brand)] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-xs sm:text-sm text-[var(--color-text-secondary)]">
            <p className="font-bold text-[var(--color-text-primary)]">
              Safe HTTPS PWA &amp; ASHA offline support
            </p>
            <p className="mt-1">
              The QR code encodes only the public HTTPS MaatruCare origin &mdash; never localhost, private preview links, credentials, tokens, or personal data. Sensitive API and Supabase authentication requests always stay network-only while static assets and ASHA field drafts remain available offline.
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] py-4 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--color-text-secondary)]">
          <span>MaatruCare &middot; Maternal healthcare and support platform</span>
          <Link
            to={returnPath}
            className="font-semibold text-[var(--color-text-brand)] hover:underline"
          >
            {returnLabel}
          </Link>
        </div>
      </footer>
    </div>
  );
};
