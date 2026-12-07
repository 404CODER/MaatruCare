import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Globe,
  QrCode,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Link } from 'react-router-dom';
import {
  validatePublicHttpsUrl,
  type PublicUrlRejectReason,
} from '../utils/publicUrl';

interface ResolvedQrOrigin {
  ready: boolean;
  /** Validated public HTTPS origin (empty if current origin is localhost, HTTP, or private preview). */
  publicUrl: string;
  source: 'env' | 'window' | 'manual' | 'blocked';
  currentOrigin: string;
  rejectReason?: PublicUrlRejectReason;
  rejectMessage?: string;
}

const INITIAL_STATE: ResolvedQrOrigin = {
  ready: false,
  publicUrl: '',
  source: 'blocked',
  currentOrigin: '',
};

const CONFIGURED_PUBLIC_URL = (
  (import.meta.env.VITE_PUBLIC_APP_URL as string | undefined) ?? ''
).trim();

export const QrInstallCard: React.FC = () => {
  const [resolved, setResolved] = useState<ResolvedQrOrigin>(INITIAL_STATE);
  const [manualInput, setManualInput] = useState('');
  const [manualError, setManualError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const qrWrapperRef = useRef<HTMLDivElement | null>(null);

  const detectDefaultOrigin = (): ResolvedQrOrigin => {
    const currentOrigin = window.location.origin;

    // 1. Prefer explicitly configured VITE_PUBLIC_APP_URL if valid public HTTPS
    if (CONFIGURED_PUBLIC_URL) {
      const envCheck = validatePublicHttpsUrl(CONFIGURED_PUBLIC_URL);
      if (envCheck.valid) {
        return {
          ready: true,
          publicUrl: envCheck.origin,
          source: 'env',
          currentOrigin,
        };
      }
    }

    // 2. Otherwise use live window.location.origin ONLY if it is a public HTTPS deployment
    const windowCheck = validatePublicHttpsUrl(currentOrigin);
    if (windowCheck.valid) {
      return {
        ready: true,
        publicUrl: windowCheck.origin,
        source: 'window',
        currentOrigin,
      };
    }

    // 3. Block QR generation for localhost, private LAN IPs, HTTP, and private AI Studio previews
    return {
      ready: true,
      publicUrl: '',
      source: 'blocked',
      currentOrigin,
      rejectReason: windowCheck.reason,
      rejectMessage: windowCheck.message,
    };
  };

  useEffect(() => {
    setResolved(detectDefaultOrigin());
  }, []);

  const canRenderQr = resolved.ready && Boolean(resolved.publicUrl);

  const handleApplyManualUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validatePublicHttpsUrl(manualInput);
    if (!check.valid) {
      setManualError(check.message || 'Please enter a valid public HTTPS URL.');
      return;
    }
    setManualError(null);
    setResolved({
      ready: true,
      publicUrl: check.origin,
      source: 'manual',
      currentOrigin: window.location.origin,
    });
  };

  const handleResetManualUrl = () => {
    setManualInput('');
    setManualError(null);
    setResolved(detectDefaultOrigin());
  };

  const handleCopyLink = async () => {
    if (!resolved.publicUrl) return;
    setCopyFailed(false);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(resolved.publicUrl);
      } else {
        const tempInput = document.createElement('textarea');
        tempInput.value = resolved.publicUrl;
        tempInput.setAttribute('readonly', '');
        tempInput.style.position = 'fixed';
        tempInput.style.opacity = '0';
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand('copy');
        document.body.removeChild(tempInput);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
      setCopyFailed(true);
      window.setTimeout(() => setCopyFailed(false), 3000);
    }
  };

  const handleDownloadQr = () => {
    if (!canRenderQr || !qrWrapperRef.current) return;
    const svgEl = qrWrapperRef.current.querySelector('svg');
    if (!svgEl) return;

    try {
      const serializer = new XMLSerializer();
      const svgString = serializer.serializeToString(svgEl);
      const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const blobUrl = URL.createObjectURL(svgBlob);

      const qrImg = new Image();
      qrImg.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = 560;
          canvas.height = 680;
          const ctx = canvas.getContext('2d');
          if (!ctx) return;

          ctx.fillStyle = '#FAF7F5';
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          ctx.fillStyle = '#902C4E';
          ctx.fillRect(0, 0, canvas.width, 96);

          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 28px Mulish, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('MaatruCare', canvas.width / 2, 46);
          ctx.font = '600 16px Mulish, sans-serif';
          ctx.fillStyle = '#F6E1E8';
          ctx.fillText('Scan to Open & Install MaatruCare', canvas.width / 2, 74);

          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = '#E7E0DC';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(70, 130, 420, 420, 20);
          ctx.fill();
          ctx.stroke();

          ctx.drawImage(qrImg, 100, 160, 360, 360);

          ctx.fillStyle = '#1F1A18';
          ctx.font = 'bold 16px Mulish, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('Scan with your phone camera to open & install PWA', canvas.width / 2, 592);

          ctx.fillStyle = '#5E544F';
          ctx.font = '500 12px Mulish, sans-serif';
          const displayUrl =
            resolved.publicUrl.length > 62
              ? `${resolved.publicUrl.slice(0, 59)}...`
              : resolved.publicUrl;
          ctx.fillText(displayUrl, canvas.width / 2, 622);

          const link = document.createElement('a');
          link.href = canvas.toDataURL('image/png');
          link.download = 'maatrucare-pwa-qr.png';
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        } finally {
          URL.revokeObjectURL(blobUrl);
        }
      };
      qrImg.onerror = () => {
        URL.revokeObjectURL(blobUrl);
      };
      qrImg.src = blobUrl;
    } catch {
      // Ignore image export error if canvas is unavailable
    }
  };

  const blockedHeadline =
    resolved.rejectReason === 'ai-studio-preview'
      ? 'Private AI Studio preview URL blocked'
      : resolved.rejectReason === 'localhost'
        ? 'Localhost URL blocked'
        : resolved.rejectReason === 'private-network'
          ? 'Private network IP blocked'
          : 'Public HTTPS URL required';

  return (
    <section
      aria-labelledby="qr-access-heading"
      className="mhc-card p-6 sm:p-7 flex flex-col justify-between space-y-5 h-full"
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/pwa-192x192.png"
              alt="MaatruCare logo"
              className="w-12 h-12 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] shrink-0"
            />
            <div>
              <h2
                id="qr-access-heading"
                className="text-lg sm:text-xl font-bold text-[var(--color-text-primary)]"
              >
                Scan QR Code
              </h2>
              <p className="text-xs sm:text-sm text-[var(--color-text-secondary)]">
                Opens the public HTTPS MaatruCare PWA on mobile
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-sm)] bg-[var(--color-bg-brand-subtle)] border border-[var(--color-berry-200)] text-xs font-semibold text-[var(--color-text-brand)] shrink-0">
            <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
            <span>PWA QR</span>
          </span>
        </div>

        {!resolved.ready ? (
          <div className="flex flex-col items-center justify-center p-10 rounded-[var(--radius-lg)] bg-[var(--color-bg-surface-subtle)] border border-[var(--color-border-subtle)] min-h-[320px]">
            <p className="text-xs sm:text-sm font-medium text-[var(--color-text-secondary)]">
              Checking deployment URL...
            </p>
          </div>
        ) : !canRenderQr ? (
          <div className="space-y-4">
            <div className="nurture-alert-warning p-4 space-y-2.5" role="alert">
              <div className="flex items-start gap-2.5">
                <ShieldAlert
                  className="w-5 h-5 text-[var(--color-status-warning-icon)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="space-y-1.5 text-xs sm:text-sm">
                  <p className="font-bold text-[var(--color-status-warning-text)]">
                    {blockedHeadline} &mdash; QR code withheld
                  </p>
                  <p className="text-[var(--color-text-secondary)] leading-relaxed">
                    {resolved.rejectMessage}
                  </p>
                  <p className="text-[11px] text-[var(--color-text-tertiary)] break-all">
                    Detected origin: <span className="font-semibold">{resolved.currentOrigin}</span>
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 sm:p-5 rounded-[var(--radius-lg)] bg-[var(--color-bg-surface-subtle)] border border-[var(--color-border-subtle)] space-y-3">
              <div className="flex items-start gap-2">
                <Globe className="w-4 h-4 text-[var(--color-text-brand)] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1">
                  <p className="text-xs sm:text-sm font-bold text-[var(--color-text-primary)]">
                    How to generate your scannable public QR code
                  </p>
                  <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                    Open <span className="font-semibold text-[var(--color-text-primary)]">/qr</span> directly on your published public HTTPS domain (or set{' '}
                    <span className="font-semibold text-[var(--color-text-primary)]">VITE_PUBLIC_APP_URL</span> in your deployment environment). You can also enter your live published HTTPS domain below to preview its QR code:
                  </p>
                </div>
              </div>

              <form onSubmit={handleApplyManualUrl} className="space-y-2.5">
                <label htmlFor="public-https-url" className="sr-only">
                  Deployed public HTTPS URL
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    id="public-https-url"
                    type="url"
                    inputMode="url"
                    value={manualInput}
                    onChange={(e) => {
                      setManualInput(e.target.value);
                      if (manualError) setManualError(null);
                    }}
                    placeholder="https://your-maatrucare-domain.com"
                    className="mhc-input flex-1 min-h-[42px] px-3 py-2 text-xs sm:text-sm"
                  />
                  <button
                    type="submit"
                    className="mhc-btn-primary min-h-[42px] px-4 py-2 text-xs sm:text-sm whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Generate QR
                  </button>
                </div>
                {manualError && (
                  <p role="alert" className="text-xs font-medium text-[var(--color-status-error-text)]">
                    {manualError}
                  </p>
                )}
              </form>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center p-5 sm:p-6 rounded-[var(--radius-lg)] bg-[var(--color-bg-surface-subtle)] border border-[var(--color-border-subtle)] space-y-4">
            <div
              ref={qrWrapperRef}
              className="p-4 sm:p-5 rounded-[var(--radius-lg)] bg-[#FFFFFF] border-2 border-[var(--color-neutral-200)] shadow-[var(--shadow-sm)] flex items-center justify-center"
            >
              <QRCodeSVG
                value={resolved.publicUrl}
                size={256}
                level="H"
                bgColor="#FFFFFF"
                fgColor="#000000"
                marginSize={2}
                title={`QR code linking to MaatruCare at ${resolved.publicUrl}`}
                className="w-56 h-56 sm:w-64 sm:h-64 block"
              />
            </div>

            <div className="w-full text-center space-y-1.5">
              <div className="flex items-center justify-center gap-2 text-xs font-semibold text-[var(--color-text-secondary)]">
                <span>Deployed Public HTTPS URL</span>
                {resolved.source === 'manual' && (
                  <button
                    type="button"
                    onClick={handleResetManualUrl}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--color-text-brand)] hover:underline cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    <span>Clear</span>
                  </button>
                )}
              </div>
              <p
                data-testid="qr-website-url"
                className="text-xs sm:text-sm font-semibold text-[var(--color-text-primary)] break-all bg-[var(--color-bg-surface)] px-3.5 py-2.5 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)]"
              >
                {resolved.publicUrl}
              </p>
              <p className="text-[11px] text-[var(--color-text-tertiary)] inline-flex items-center justify-center gap-1 pt-0.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[var(--color-status-success-icon)] shrink-0" aria-hidden="true" />
                <span>Verified public HTTPS origin only &mdash; no login or personal data</span>
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="space-y-2.5 pt-2 border-t border-[var(--color-border-subtle)]">
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/"
            className="mhc-btn-primary flex-1 min-w-[165px] min-h-[46px] px-4 py-2.5 text-sm inline-flex items-center justify-center gap-2"
          >
            <span>Open MaatruCare</span>
            <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
          </Link>

          <button
            type="button"
            onClick={() => void handleCopyLink()}
            disabled={!canRenderQr}
            className="mhc-btn-secondary flex-1 min-w-[165px] min-h-[46px] px-4 py-2.5 text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-[var(--color-status-success-icon)]" aria-hidden="true" />
                <span>Link Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" aria-hidden="true" />
                <span>Copy Website Link</span>
              </>
            )}
          </button>
        </div>

        {copyFailed && (
          <p className="text-xs text-[var(--color-status-error-text)] text-center font-medium">
            Could not copy automatically. Please select and copy the URL shown above.
          </p>
        )}

        <button
          type="button"
          onClick={handleDownloadQr}
          disabled={!canRenderQr}
          className="mhc-btn-ghost w-full min-h-[40px] px-4 py-2 text-xs sm:text-sm border border-[var(--color-border-subtle)] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Download QR Image (PNG)</span>
        </button>
      </div>
    </section>
  );
};
