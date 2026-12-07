import React from 'react';
import {
  CheckCircle2,
  Clock,
  Compass,
  Download,
  ExternalLink,
  Info,
  QrCode,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePwa } from '../PwaContext';

interface InstallAppButtonProps {
  variant?: 'primary' | 'secondary' | 'ghost' | 'compact';
  label?: string;
  className?: string;
  showQrLink?: boolean;
  /** Hide the install trigger automatically when already running as a confirmed installed PWA. */
  hideWhenInstalled?: boolean;
  /** Render only when the browser has fired `beforeinstallprompt` (useful for compact headers). */
  onlyWhenPromptAvailable?: boolean;
}

export const InstallAppButton: React.FC<InstallAppButtonProps> = ({
  variant = 'primary',
  label,
  className = '',
  showQrLink = false,
  hideWhenInstalled = false,
  onlyWhenPromptAvailable = false,
}) => {
  const {
    isInstalled,
    isInstallPromptAvailable,
    installOutcome,
    triggerInstall,
    openInstallModal,
  } = usePwa();

  if (hideWhenInstalled && isInstalled) {
    return null;
  }

  if (onlyWhenPromptAvailable && !isInstallPromptAvailable) {
    return null;
  }

  const isPendingConfirmation = installOutcome === 'accepted_pending' && !isInstalled;
  const isPrompting = installOutcome === 'prompting';

  const resolvedLabel = isInstalled
    ? 'Installed on Device'
    : isPendingConfirmation
      ? 'Confirming Install...'
      : label || (isInstallPromptAvailable ? 'Install MaatruCare App' : 'Install / Add to Home');

  const handleClick = async () => {
    if (isInstalled) {
      openInstallModal();
      return;
    }
    await triggerInstall();
  };

  const buttonClasses =
    variant === 'primary'
      ? 'mhc-btn-primary min-h-[44px] px-4 py-2.5 text-sm inline-flex items-center justify-center gap-2 cursor-pointer'
      : variant === 'secondary'
        ? 'mhc-btn-secondary min-h-[44px] px-4 py-2.5 text-sm inline-flex items-center justify-center gap-2 cursor-pointer'
        : variant === 'compact'
          ? 'min-h-[36px] px-3 py-1.5 rounded-[var(--radius-md)] border border-[var(--color-berry-200)] bg-[var(--color-bg-brand-subtle)] hover:bg-[var(--color-bg-brand-muted)] text-xs font-semibold text-[var(--color-text-brand)] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors'
          : 'mhc-btn-ghost min-h-[40px] px-3 py-2 text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer';

  const statusNote = isInstalled
    ? installOutcome === 'installed'
      ? 'Browser confirmed MaatruCare is installed on this device.'
      : null
    : isPendingConfirmation
      ? 'Install prompt accepted. Waiting for your browser to confirm completion...'
      : installOutcome === 'dismissed'
        ? 'Install prompt dismissed. You can install anytime from your browser menu or /qr.'
        : null;

  return (
    <div className="inline-flex flex-col items-start gap-1.5">
      <div className="inline-flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void handleClick()}
          disabled={isPrompting}
          className={`${buttonClasses} ${className}`.trim()}
        >
          {isInstalled ? (
            <CheckCircle2 className="w-4 h-4 text-[var(--color-status-success-icon)] shrink-0" aria-hidden="true" />
          ) : isPendingConfirmation ? (
            <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          <span>{resolvedLabel}</span>
        </button>

        {showQrLink && (
          <Link
            to="/qr"
            className="min-h-[44px] px-3.5 py-2 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] hover:bg-[var(--color-bg-surface-hover)] text-xs sm:text-sm font-semibold text-[var(--color-text-primary)] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <QrCode className="w-4 h-4 text-[var(--color-text-brand)] shrink-0" aria-hidden="true" />
            <span>Mobile QR &amp; Install</span>
          </Link>
        )}
      </div>

      {variant !== 'compact' && statusNote && (
        <p
          role="status"
          className={`text-xs font-medium ${
            isInstalled
              ? 'text-[var(--color-status-success-text)]'
              : 'text-[var(--color-text-secondary)]'
          }`}
        >
          {statusNote}
        </p>
      )}
    </div>
  );
};

export const InstallGuideModal: React.FC = () => {
  const {
    installModalOpen,
    closeInstallModal,
    isInstalled,
    isStandalone,
    isEmbeddedIframe,
    platform,
    browser,
    isInstallPromptAvailable,
    installOutcome,
    triggerInstall,
  } = usePwa();

  if (!installModalOpen) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-install-modal-title"
      className="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center p-4 bg-[var(--color-bg-overlay)]"
    >
      <div className="w-full max-w-lg rounded-[var(--radius-xl)] bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] shadow-[var(--shadow-xl)] p-5 sm:p-6 space-y-5 mhc-fade-up max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/pwa-192x192.png"
              alt="MaatruCare icon"
              className="w-11 h-11 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] shrink-0"
            />
            <div>
              <h2
                id="pwa-install-modal-title"
                className="text-lg font-bold text-[var(--color-text-primary)]"
              >
                {isInstalled
                  ? 'MaatruCare is Installed'
                  : 'Install MaatruCare on Your Device'}
              </h2>
              <p className="text-xs sm:text-sm text-[var(--color-text-secondary)]">
                {isStandalone
                  ? 'Running in standalone mode from your home screen.'
                  : 'Install directly from your browser — no APK or Play Store download required.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeInstallModal}
            aria-label="Close installation instructions"
            className="min-h-[38px] min-w-[38px] rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] flex items-center justify-center text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-surface-hover)] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4">
          {isInstalled && (
            <div className="nurture-alert-success p-3.5 flex items-start gap-2.5 text-xs sm:text-sm">
              <CheckCircle2
                className="w-4 h-4 text-[var(--color-status-success-icon)] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="text-[var(--color-status-success-text)] font-medium">
                {isStandalone
                  ? 'Browser confirmed: MaatruCare is currently running in its installed standalone experience.'
                  : 'Your browser confirmed MaatruCare was added to your home screen.'}
              </p>
            </div>
          )}

          {installOutcome === 'accepted_pending' && !isInstalled && (
            <div className="nurture-alert-info p-3.5 flex items-start gap-2.5 text-xs sm:text-sm">
              <Clock
                className="w-4 h-4 text-[var(--color-status-info-icon)] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="text-[var(--color-text-secondary)]">
                You accepted the browser install prompt. Waiting for the browser to confirm installation completed.
              </p>
            </div>
          )}

          {isEmbeddedIframe && !isInstalled && (
            <div className="nurture-alert-info p-3.5 flex items-start gap-2 text-xs">
              <Info
                className="w-4 h-4 text-[var(--color-status-info-icon)] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="text-[var(--color-text-secondary)]">
                Browsers disable direct PWA installation inside embedded preview frames. Open your deployed public HTTPS URL in a full browser tab to trigger the native install prompt.
              </p>
            </div>
          )}

          {isInstallPromptAvailable && !isInstalled && (
            <button
              type="button"
              onClick={() => void triggerInstall()}
              className="mhc-btn-primary w-full min-h-[46px] px-4 py-2.5 text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Install MaatruCare Now</span>
            </button>
          )}

          {platform === 'ios' ? (
            <div className="p-4 rounded-[var(--radius-lg)] bg-[var(--color-bg-brand-subtle)] border border-[var(--color-berry-200)] space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-bold text-[var(--color-text-brand)]">
                <Share className="w-4 h-4" aria-hidden="true" />
                <span>iPhone &amp; iPad (Safari)</span>
              </div>
              <ol className="list-decimal pl-5 space-y-1.5 text-xs sm:text-sm text-[var(--color-text-primary)] font-medium">
                <li>Open MaatruCare in Safari (iOS requires Safari for home-screen install).</li>
                <li>Tap the Share button at the bottom of the toolbar.</li>
                <li>Scroll and select &ldquo;Add to Home Screen&rdquo;.</li>
                <li>Confirm the name shows <strong>MaatruCare</strong> and tap <strong>Add</strong>.</li>
              </ol>
            </div>
          ) : (
            <div className="space-y-3">
              <div
                className={`p-4 rounded-[var(--radius-lg)] border space-y-2.5 ${
                  browser === 'brave'
                    ? 'bg-[var(--color-bg-brand-subtle)] border-[var(--color-berry-200)]'
                    : 'bg-[var(--color-bg-surface-subtle)] border-[var(--color-border-subtle)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-sm font-bold text-[var(--color-text-primary)]">
                  <span className="flex items-center gap-2">
                    <Compass className="w-4 h-4 text-[var(--color-text-brand)]" aria-hidden="true" />
                    <span>Android Brave</span>
                  </span>
                  {browser === 'brave' && (
                    <span className="px-2 py-0.5 rounded-[var(--radius-xs)] bg-[var(--color-bg-accent)] text-[var(--color-text-on-accent)] text-[11px] font-bold">
                      Detected
                    </span>
                  )}
                </div>
                <ol className="list-decimal pl-5 space-y-1.5 text-xs sm:text-sm text-[var(--color-text-secondary)]">
                  <li>Open MaatruCare in Brave over HTTPS.</li>
                  <li>Tap the Brave menu (<span className="font-semibold text-[var(--color-text-primary)]">&#8942;</span>).</li>
                  <li>
                    Select <span className="font-semibold text-[var(--color-text-primary)]">&ldquo;Install app&rdquo;</span> or{' '}
                    <span className="font-semibold text-[var(--color-text-primary)]">&ldquo;Add to Home screen&rdquo;</span> (wording varies by Brave version).
                  </li>
                  <li>Confirm to add the MaatruCare icon to your home screen.</li>
                </ol>
              </div>

              <div className="p-4 rounded-[var(--radius-lg)] bg-[var(--color-bg-surface-subtle)] border border-[var(--color-border-subtle)] space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-sm font-bold text-[var(--color-text-primary)]">
                  <span className="flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-[var(--color-text-brand)]" aria-hidden="true" />
                    <span>Android Chrome / Edge / Other Browsers</span>
                  </span>
                  {browser === 'chrome' && (
                    <span className="px-2 py-0.5 rounded-[var(--radius-xs)] bg-[var(--color-bg-accent)] text-[var(--color-text-on-accent)] text-[11px] font-bold">
                      Detected
                    </span>
                  )}
                </div>
                <ol className="list-decimal pl-5 space-y-1.5 text-xs sm:text-sm text-[var(--color-text-secondary)]">
                  <li>Open the browser&apos;s three-dot menu (<span className="font-semibold text-[var(--color-text-primary)]">&#8942;</span>).</li>
                  <li>
                    Tap <span className="font-semibold text-[var(--color-text-primary)]">&ldquo;Install app&rdquo;</span> or{' '}
                    <span className="font-semibold text-[var(--color-text-primary)]">&ldquo;Add to Home screen&rdquo;</span>.
                  </li>
                  <li>Confirm installation when prompted by your browser.</li>
                </ol>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--color-border-subtle)]">
          <Link
            to="/qr"
            onClick={closeInstallModal}
            className="mhc-btn-secondary min-h-[42px] px-4 py-2 text-xs sm:text-sm inline-flex items-center gap-1.5"
          >
            <QrCode className="w-4 h-4" aria-hidden="true" />
            <span>Open /qr page</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>

          <button
            type="button"
            onClick={closeInstallModal}
            className="mhc-btn-ghost min-h-[42px] px-4 py-2 text-xs sm:text-sm cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
