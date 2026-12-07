import React from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Compass,
  Info,
  Share,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/auth/AuthContext';
import { usePwa } from './PwaContext';
import { OfflineSyncStatusCard } from './components/OfflineSyncStatusCard';
import { QrInstallCard } from './components/QrInstallCard';

export const InstallPage: React.FC = () => {
  const { session } = useAuth();
  const { platform, isInstalled } = usePwa();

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
      <a href="#install-main" className="nurture-skip-link">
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
                Mobile Home Screen Setup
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
      <main id="install-main" className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6 mhc-fade-up">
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
                  <span>Browser Home Screen Shortcut</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-[-0.01em] text-[var(--color-text-primary)]">
                  Install MaatruCare on Your Phone
                </h1>
                <p className="text-sm sm:text-base text-[var(--color-text-secondary)] leading-relaxed">
                  Scan the QR code to access MaatruCare directly from your Home Screen.
                </p>
              </div>
            </div>

            <Link
              to="/"
              className="mhc-btn-primary min-h-[46px] px-5 py-2.5 text-sm inline-flex items-center justify-center gap-2 shrink-0"
            >
              <span>Open MaatruCare</span>
            </Link>
          </div>

          {isInstalled && (
            <div className="nurture-alert-success p-4 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[var(--color-status-success-icon)] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-xs sm:text-sm">
                <p className="font-bold text-[var(--color-status-success-text)]">
                  Launched from Home Screen
                </p>
                <p className="text-[var(--color-text-secondary)] mt-0.5">
                  MaatruCare is currently running from your saved Home Screen icon.
                </p>
              </div>
            </div>
          )}

          <div className="nurture-alert-info p-3.5 flex items-start gap-2.5 text-xs sm:text-sm">
            <Info className="w-4 h-4 text-[var(--color-status-info-icon)] shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-[var(--color-text-secondary)]">
              Scanning the QR code opens MaatruCare in your mobile browser (such as Brave, Chrome, or Safari). Follow the steps on this page to add the MaatruCare shortcut to your phone&apos;s Home Screen &mdash; no APK download or Play Store installation is required.
            </p>
          </div>
        </section>

        {/* QR Code + Separate Android & iPhone Instructions */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-6 flex flex-col">
            <QrInstallCard />
          </div>

          <div className="lg:col-span-6 space-y-6">
            {/* Android (Brave & Chrome) Instructions */}
            <section
              aria-labelledby="android-install-heading"
              className="mhc-card p-6 space-y-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <h2
                  id="android-install-heading"
                  className="text-base sm:text-lg font-bold text-[var(--color-text-primary)] flex items-center gap-2"
                >
                  <Smartphone className="w-5 h-5 text-[var(--color-text-brand)]" aria-hidden="true" />
                  <span>Android Instructions (Brave, Chrome &amp; Other Browsers)</span>
                </h2>
                {platform === 'android' && (
                  <span className="px-2.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--color-bg-accent)] text-[var(--color-text-on-accent)] text-xs font-bold shrink-0">
                    Detected device
                  </span>
                )}
              </div>

              <ol className="list-decimal pl-5 space-y-2 text-xs sm:text-sm text-[var(--color-text-primary)] font-medium">
                <li>Open MaatruCare in Brave or Chrome.</li>
                <li>Open the browser&apos;s three-dot menu (<span className="font-bold">&#8942;</span>).</li>
                <li>
                  Select <span className="font-bold">&ldquo;Add to Home Screen&rdquo;</span> or{' '}
                  <span className="font-bold">&ldquo;Install App&rdquo;</span>, depending on browser support.
                </li>
                <li>Confirm the action (<span className="font-bold">Add</span>).</li>
                <li>The <span className="font-bold">MaatruCare</span> icon appears on your phone&apos;s Home Screen.</li>
                <li>
                  Tapping the icon opens the MaatruCare website directly through your browser (such as Brave).
                </li>
              </ol>

              <div className="p-3.5 rounded-[var(--radius-md)] bg-[var(--color-bg-brand-subtle)] border border-[var(--color-berry-200)] text-xs text-[var(--color-text-secondary)] space-y-1">
                <p className="font-bold text-[var(--color-text-brand)] flex items-center gap-1.5">
                  <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Brave Browser Tip</span>
                </p>
                <p>
                  In Brave for Android, open the three-dot menu (<span className="font-semibold text-[var(--color-text-primary)]">&#8942;</span>) at the bottom-right or top-right, tap <span className="font-semibold text-[var(--color-text-primary)]">Add to Home screen</span>, verify the name reads <span className="font-semibold text-[var(--color-text-primary)]">MaatruCare</span>, and tap <span className="font-semibold text-[var(--color-text-primary)]">Add</span>. Tapping the icon later launches MaatruCare right inside Brave. Your default browser choice is always respected.
                </p>
              </div>
            </section>

            {/* iPhone (Safari) Instructions */}
            <section
              aria-labelledby="ios-install-heading"
              className="mhc-card p-6 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h2
                  id="ios-install-heading"
                  className="text-base sm:text-lg font-bold text-[var(--color-text-primary)] flex items-center gap-2"
                >
                  <Share className="w-5 h-5 text-[var(--color-text-brand)]" aria-hidden="true" />
                  <span>iPhone Instructions (Safari)</span>
                </h2>
                {platform === 'ios' && (
                  <span className="px-2.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--color-bg-accent)] text-[var(--color-text-on-accent)] text-xs font-bold shrink-0">
                    Detected device
                  </span>
                )}
              </div>

              <ol className="list-decimal pl-5 space-y-2 text-xs sm:text-sm font-medium text-[var(--color-text-primary)]">
                <li>Scan the QR code.</li>
                <li>Open MaatruCare in Safari.</li>
                <li>Tap Share.</li>
                <li>Select &ldquo;Add to Home Screen&rdquo;.</li>
                <li>Confirm.</li>
              </ol>
            </section>
          </div>
        </div>

        {/* Connectivity & Sync Status */}
        <OfflineSyncStatusCard />

        {/* Browser Shortcut & Security Note */}
        <section className="mhc-card-flat p-5 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[var(--color-text-brand)] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-xs sm:text-sm text-[var(--color-text-secondary)]">
            <p className="font-bold text-[var(--color-text-primary)]">
              Secure browser shortcut &amp; data protection
            </p>
            <p className="mt-1">
              MaatruCare opens directly in your mobile browser with full HTTPS encryption, Supabase authentication, Mother Portal login, ASHA Portal access, and Emergency SOS. No third-party APK or app store download is ever used.
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] py-4 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--color-text-secondary)]">
          <span>MaatruCare · Maternal &amp; ASHA Healthcare Companion</span>
          <div className="flex items-center gap-3">
            <Link to={returnPath} className="font-semibold text-[var(--color-text-brand)] hover:underline">
              {returnLabel}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
