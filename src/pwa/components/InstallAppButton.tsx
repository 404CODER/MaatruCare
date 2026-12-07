import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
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
}

export const InstallAppButton: React.FC<InstallAppButtonProps> = ({
  variant = 'primary',
  label,
  className = '',
  showQrLink = false,
}) => {
  const {
    isInstalled,
    isInstallPromptAvailable,
    installOutcome,
    triggerInstall,
  } = usePwa();
  const [feedback, setFeedback] = useState<string | null>(null);

  const resolvedLabel = isInstalled
    ? 'MaatruCare is already added'
    : label || 'Install MaatruCare App';

  const handleClick = async () => {
    setFeedback(null);
    const result = await triggerInstall();
    if (result === 'accepted') {
      setFeedback('Shortcut added to your Home Screen.');
    } else if (result === 'dismissed') {
      setFeedback('Prompt dismissed. You can add MaatruCare anytime from your browser menu or /install.');
    }
  };

  const buttonClasses =
    variant === 'primary'
      ? 'mhc-btn-primary min-h-[44px] px-4 py-2.5 text-sm inline-flex items-center justify-center gap-2 cursor-pointer'
      : variant === 'secondary'
        ? 'mhc-btn-secondary min-h-[44px] px-4 py-2.5 text-sm inline-flex items-center justify-center gap-2 cursor-pointer'
        : variant === 'compact'
          ? 'min-h-[36px] px-3 py-1.5 rounded-[var(--radius-md)] border border-[var(--color-berry-200)] bg-[var(--color-bg-brand-subtle)] hover:bg-[var(--color-bg-brand-muted)] text-xs font-semibold text-[var(--color-text-brand)] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors'
          : 'mhc-btn-ghost min-h-[40px] px-3 py-2 text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer';

  return (
    <div className="inline-flex flex-col items-start gap-1.5">
      <div className="inline-flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void handleClick()}
          className={`${buttonClasses} ${className}`.trim()}
        >
          {isInstalled ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          <span>{resolvedLabel}</span>
        </button>

        {showQrLink && (
          <Link
            to="/install"
            className="min-h-[44px] px-3.5 py-2 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] hover:bg-[var(--color-bg-surface-hover)] text-xs sm:text-sm font-semibold text-[var(--color-text-primary)] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <QrCode className="w-4 h-4 text-[var(--color-text-brand)] shrink-0" aria-hidden="true" />
            <span>QR &amp; Home Screen setup</span>
          </Link>
        )}
      </div>

      {(feedback || (installOutcome === 'dismissed' && isInstallPromptAvailable === false)) && !isInstalled && feedback && (
        <p className="text-xs font-medium text-[var(--color-text-secondary)]">
          {feedback}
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
    platform,
    isInstallPromptAvailable,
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
              alt="MaatruCare logo"
              className="w-11 h-11 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] shrink-0"
            />
            <div>
              <h2
                id="pwa-install-modal-title"
                className="text-lg font-bold text-[var(--color-text-primary)]"
              >
                {isInstalled ? 'MaatruCare is open from Home Screen' : 'Install MaatruCare on Your Phone'}
              </h2>
              <p className="text-xs sm:text-sm text-[var(--color-text-secondary)]">
                Add the MaatruCare website shortcut to your phone&apos;s Home Screen so it opens directly in your mobile browser.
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
          {isInstallPromptAvailable && (
            <button
              type="button"
              onClick={() => void triggerInstall()}
              className="mhc-btn-primary w-full min-h-[46px] px-4 py-2.5 text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Add MaatruCare Shortcut</span>
            </button>
          )}

          {platform === 'ios' ? (
            <div className="p-4 rounded-[var(--radius-lg)] bg-[var(--color-bg-brand-subtle)] border border-[var(--color-berry-200)] space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-bold text-[var(--color-text-brand)]">
                <Share className="w-4 h-4" aria-hidden="true" />
                <span>iPhone &amp; iPad (Safari)</span>
              </div>
              <ol className="list-decimal pl-5 space-y-1.5 text-xs sm:text-sm text-[var(--color-text-primary)] font-medium">
                <li>Scan the QR code on /install or open MaatruCare in Safari.</li>
                <li>Tap Share.</li>
                <li>Select &ldquo;Add to Home Screen&rdquo;.</li>
                <li>Confirm.</li>
              </ol>
            </div>
          ) : (
            <div className="p-4 rounded-[var(--radius-lg)] bg-[var(--color-bg-surface-subtle)] border border-[var(--color-border-subtle)] space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-bold text-[var(--color-text-primary)]">
                <Smartphone className="w-4 h-4 text-[var(--color-text-brand)]" aria-hidden="true" />
                <span>Android (Brave, Chrome, &amp; Other Browsers)</span>
              </div>
              <ol className="list-decimal pl-5 space-y-1.5 text-xs sm:text-sm text-[var(--color-text-secondary)]">
                <li>Open MaatruCare in Brave or Chrome.</li>
                <li>Open the browser&apos;s three-dot menu (<span className="font-semibold text-[var(--color-text-primary)]">&#8942;</span>).</li>
                <li>Select <span className="font-semibold text-[var(--color-text-primary)]">&ldquo;Add to Home Screen&rdquo;</span> or <span className="font-semibold text-[var(--color-text-primary)]">&ldquo;Install App&rdquo;</span>.</li>
                <li>Confirm the action. Tapping the Home Screen icon opens MaatruCare directly in your browser.</li>
              </ol>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--color-border-subtle)]">
          <Link
            to="/install"
            onClick={closeInstallModal}
            className="mhc-btn-secondary min-h-[42px] px-4 py-2 text-xs sm:text-sm inline-flex items-center gap-1.5"
          >
            <QrCode className="w-4 h-4" aria-hidden="true" />
            <span>Open /install QR page</span>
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
