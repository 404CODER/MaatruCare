import React from 'react';
import {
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
import { PublicNavbar } from '@/shared/components/PublicNavbar';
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
      ? 'Open ASHA Portal'
      : 'Open Pregnancy Portal'
    : 'Sign In to MaatruCare';

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-bg-canvas)] text-[var(--color-text-primary)] overflow-x-clip">
      <a href="#qr-main" className="nurture-skip-link">
        Skip to main content
      </a>

      <PublicNavbar />

      <main
        id="qr-main"
        className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-7 sm:py-10 space-y-6 mhc-fade-up"
      >
        {/* Intro Band */}
        <section className="mhc-hero p-5 sm:p-8 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-2 max-w-2xl">
              <p className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[var(--color-text-brand)]">
                <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Progressive Web App &middot; Android &amp; iOS</span>
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-[-0.015em] text-[var(--color-text-primary)] text-balance">
                Install MaatruCare on Your Mobile
              </h1>
              <p className="text-sm sm:text-base text-[var(--color-text-secondary)] leading-relaxed">
                Scan the QR code to open MaatruCare in your phone browser, then tap <strong>Install App</strong> or <strong>Add to Home Screen</strong> for quick standalone access &mdash; no APK or app store download needed.
              </p>
            </div>

            <div className="shrink-0">
              <InstallAppButton variant="primary" hideWhenInstalled />
            </div>
          </div>

          {isInstalled && (
            <div
              className="nurture-alert-success p-3.5 flex items-start gap-2.5 text-xs sm:text-sm"
              role="status"
            >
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
            <div
              className="nurture-alert-info p-3.5 flex items-start gap-2.5 text-xs sm:text-sm"
              role="status"
            >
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
            <Info
              className="w-4 h-4 text-[var(--color-status-info-icon)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="text-[var(--color-text-secondary)]">
              Supported browsers (Android Chrome, Edge, and Brave) provide a direct <strong>Install App</strong> or <strong>Add to Home screen</strong> option. Brave home-screen shortcuts and iOS Safari Add to Home Screen remain fully supported.
            </p>
          </div>
        </section>

        {/* QR Code + Step-by-Step Mobile PWA Instructions */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-6 flex flex-col min-w-0">
            <QrInstallCard />
          </div>

          <div className="lg:col-span-6 flex flex-col gap-5 min-w-0">
            <section
              aria-labelledby="mobile-steps-heading"
              className="mhc-card p-5 sm:p-7 space-y-4"
            >
              <div className="space-y-1">
                <h2
                  id="mobile-steps-heading"
                  className="text-lg sm:text-xl font-bold text-[var(--color-text-primary)]"
                >
                  How to Install on Your Phone
                </h2>
                <p className="text-xs sm:text-sm text-[var(--color-text-secondary)]">
                  Scan QR &rarr; Open MaatruCare &rarr; Install / Add to Home Screen:
                </p>
              </div>

              <ol className="list-decimal pl-5 space-y-2.5 text-sm text-[var(--color-text-primary)] font-medium leading-relaxed">
                <li>Open your mobile camera or QR scanner app.</li>
                <li>Point it at the MaatruCare QR code and tap the public HTTPS link.</li>
                <li>MaatruCare opens directly in your mobile browser.</li>
                <li>
                  <span>
                    Tap <strong>Install MaatruCare App</strong> when prompted, or use your browser menu:
                  </span>
                  <ul className="list-disc pl-5 mt-2 space-y-1.5 text-xs sm:text-sm font-normal text-[var(--color-text-secondary)]">
                    <li>
                      <strong className="font-semibold text-[var(--color-text-primary)]">
                        Android Chrome:
                      </strong>{' '}
                      Menu (&#8942;) &rarr; Install app or Add to Home screen.
                    </li>
                    <li>
                      <strong className="font-semibold text-[var(--color-text-primary)]">
                        Android Brave:
                      </strong>{' '}
                      Menu (&#8942;) &rarr; Install app or Add to Home screen (wording varies by version).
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
                <li>Tap the <strong>MaatruCare</strong> icon on your home screen anytime.</li>
              </ol>
            </section>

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
                      <Compass
                        className="w-4 h-4 text-[var(--color-text-brand)] shrink-0"
                        aria-hidden="true"
                      />
                      <span>Android (Chrome &amp; Brave)</span>
                    </h3>
                    {platform === 'android' && (
                      <span className="text-[11px] font-bold text-[var(--color-text-brand)] shrink-0">
                        {browser === 'brave' ? 'Brave' : 'This device'}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                    Use the <strong className="text-[var(--color-text-primary)]">Install MaatruCare App</strong> button when available, or open the browser menu (<strong className="text-[var(--color-text-primary)]">&#8942;</strong>) and pick{' '}
                    <strong className="text-[var(--color-text-primary)]">Install app</strong> /{' '}
                    <strong className="text-[var(--color-text-primary)]">Add to Home screen</strong>.
                  </p>
                </div>
                <p className="text-[11px] text-[var(--color-text-tertiary)] pt-2 border-t border-[var(--color-border-subtle)]">
                  Adaptive maskable 192&times;192 and 512&times;512 icons included.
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
                      <Share
                        className="w-4 h-4 text-[var(--color-text-brand)] shrink-0"
                        aria-hidden="true"
                      />
                      <span>iPhone &amp; iPad (Safari)</span>
                    </h3>
                    {platform === 'ios' && (
                      <span className="text-[11px] font-bold text-[var(--color-text-brand)] shrink-0">
                        This device
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                    Tap the <strong className="text-[var(--color-text-primary)]">Share</strong> button in Safari&apos;s toolbar, select{' '}
                    <strong className="text-[var(--color-text-primary)]">Add to Home Screen</strong>, verify <strong className="text-[var(--color-text-primary)]">MaatruCare</strong>, and tap{' '}
                    <strong className="text-[var(--color-text-primary)]">Add</strong>.
                  </p>
                </div>
                <p className="text-[11px] text-[var(--color-text-tertiary)] pt-2 border-t border-[var(--color-border-subtle)]">
                  Configured with a 180&times;180 PNG Apple Touch Icon.
                </p>
              </section>
            </div>
          </div>
        </div>

        {showSyncStatus && <OfflineSyncStatusCard />}

        {/* Privacy & Offline Security Note */}
        <section className="mhc-card-flat p-5 flex items-start gap-3">
          <ShieldCheck
            className="w-5 h-5 text-[var(--color-text-brand)] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="text-xs sm:text-sm text-[var(--color-text-secondary)]">
            <p className="font-bold text-[var(--color-text-primary)]">
              Safe HTTPS PWA &amp; ASHA offline support
            </p>
            <p className="mt-1 leading-relaxed">
              The QR code encodes only the bare public HTTPS MaatruCare homepage &mdash; never localhost, private preview links, credentials, or personal data. Authentication and API requests stay network-only while static assets and ASHA field drafts remain accessible offline.
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] py-5 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--color-text-secondary)]">
          <span>MaatruCare &middot; Connected Care for Every Mother</span>
          <div className="flex items-center gap-4">
            <Link to="/" className="hover:text-[var(--color-text-brand)] transition-colors">
              Home
            </Link>
            <Link
              to={returnPath}
              className="font-semibold text-[var(--color-text-brand)] hover:underline"
            >
              {returnLabel}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
