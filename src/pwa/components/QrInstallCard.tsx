import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Link } from 'react-router-dom';
import {
  CANONICAL_PUBLIC_APP_URL,
  resolveAutomaticQrTarget,
  type AutomaticQrTargetResult,
} from '../utils/publicUrl';

const CONFIGURED_PUBLIC_URL = (
  (import.meta.env.VITE_PUBLIC_APP_URL as string | undefined) ?? ''
).trim();

export const QrInstallCard: React.FC = () => {
  const [resolved, setResolved] = useState<AutomaticQrTargetResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const qrWrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setResolved(
      resolveAutomaticQrTarget({
        currentOrigin: window.location.origin,
        configuredPublicUrl: CONFIGURED_PUBLIC_URL,
      }),
    );
  }, []);

  const canRenderQr = Boolean(resolved && resolved.allowed && resolved.publicUrl);

  const handleCopyLink = async () => {
    if (!resolved || !resolved.allowed || !resolved.publicUrl) return;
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
    if (!resolved || !resolved.allowed || !qrWrapperRef.current) return;
    const svgEl = qrWrapperRef.current.querySelector('svg');
    if (!svgEl) return;

    const qrUrl = resolved.publicUrl;

    try {
      const serializer = new XMLSerializer();
      const svgString = serializer.serializeToString(svgEl);
      const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const blobUrl = URL.createObjectURL(svgBlob);

      const qrImg = new Image();
      qrImg.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = 600;
          canvas.height = 720;
          const ctx = canvas.getContext('2d');
          if (!ctx) return;

          ctx.fillStyle = '#FAF7F5';
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          ctx.fillStyle = '#902C4E';
          ctx.fillRect(0, 0, canvas.width, 104);

          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 30px Mulish, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('MaatruCare', canvas.width / 2, 48);
          ctx.font = '600 16px Mulish, sans-serif';
          ctx.fillStyle = '#F6E1E8';
          ctx.fillText('Connected Care for Every Mother', canvas.width / 2, 78);

          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = '#E7E0DC';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(80, 140, 440, 440, 20);
          ctx.fill();
          ctx.stroke();

          ctx.drawImage(qrImg, 110, 170, 380, 380);

          ctx.fillStyle = '#1F1A18';
          ctx.font = 'bold 16px Mulish, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(
            'Scan QR  →  Open MaatruCare  →  Install / Add to Home Screen',
            canvas.width / 2,
            622,
          );

          ctx.fillStyle = '#5E544F';
          ctx.font = '500 12px Mulish, sans-serif';
          const displayUrl = qrUrl.length > 66 ? `${qrUrl.slice(0, 63)}...` : qrUrl;
          ctx.fillText(displayUrl, canvas.width / 2, 654);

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

  const blockedState =
    resolved && resolved.allowed === false ? resolved : null;

  const blockedHeadline = blockedState
    ? blockedState.reason === 'ai-studio-preview'
      ? 'Preview URL cannot be used for a public QR'
      : blockedState.reason === 'localhost'
        ? 'Localhost URL cannot be used for a public QR'
        : blockedState.reason === 'private-network'
          ? 'Private network IP cannot be used for a public QR'
          : 'Public HTTPS deployment required'
    : 'Public HTTPS deployment required';

  const deployedQrUrl = resolved?.canonicalQrUrl ?? `${CANONICAL_PUBLIC_APP_URL}/qr`;
  const deployedHomeUrl = resolved?.canonicalUrl ?? CANONICAL_PUBLIC_APP_URL;

  return (
    <section
      aria-labelledby="qr-access-heading"
      className="mhc-card p-5 sm:p-7 flex flex-col justify-between space-y-5 h-full"
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <img
            src="/pwa-192x192.png"
            alt="MaatruCare icon"
            className="w-11 h-11 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] shrink-0"
          />
          <div className="min-w-0">
            <h2
              id="qr-access-heading"
              className="text-lg sm:text-xl font-bold text-[var(--color-text-primary)] leading-tight"
            >
              Mobile QR Code
            </h2>
            <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] mt-0.5">
              Generated automatically for the public HTTPS MaatruCare site
            </p>
          </div>
        </div>

        {!resolved ? (
          <div className="flex flex-col items-center justify-center p-10 rounded-[var(--radius-lg)] bg-[var(--color-bg-surface-subtle)] border border-[var(--color-border-subtle)] min-h-[300px]">
            <p className="text-sm font-medium text-[var(--color-text-secondary)]">
              Detecting deployment URL…
            </p>
          </div>
        ) : blockedState ? (
          <div className="space-y-4">
            <div className="nurture-alert-warning p-4 sm:p-5 space-y-2.5" role="alert">
              <div className="flex items-start gap-2.5">
                <ShieldAlert
                  className="w-5 h-5 text-[var(--color-status-warning-icon)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="space-y-1.5 text-xs sm:text-sm min-w-0">
                  <p className="font-bold text-[var(--color-status-warning-text)]">
                    {blockedHeadline}
                  </p>
                  <p className="text-[var(--color-text-secondary)] leading-relaxed">
                    {blockedState.message}
                  </p>
                  <p className="text-xs text-[var(--color-text-tertiary)] break-all pt-0.5">
                    Current preview origin:{' '}
                    <span className="font-semibold text-[var(--color-text-secondary)]">
                      {blockedState.currentOrigin}
                    </span>
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 sm:p-5 rounded-[var(--radius-lg)] bg-[var(--color-bg-surface-subtle)] border border-[var(--color-border-subtle)] space-y-3">
              <p className="text-sm font-bold text-[var(--color-text-primary)]">
                Open the deployed public MaatruCare website
              </p>
              <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] leading-relaxed">
                On the live public website, the scannable QR code appears automatically with a PNG download option. No manual URL entry is required.
              </p>
              <p className="text-xs font-semibold text-[var(--color-text-primary)] break-all bg-[var(--color-bg-surface)] px-3 py-2 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)]">
                {deployedHomeUrl}
              </p>
              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <a
                  href={deployedQrUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mhc-btn-primary flex-1 min-h-[46px] px-4 py-2.5 text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <span>Open Live QR Page</span>
                  <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                </a>
                <a
                  href={deployedHomeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mhc-btn-secondary flex-1 min-h-[46px] px-4 py-2.5 text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <span>Open MaatruCare</span>
                  <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                </a>
              </div>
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
                className="w-52 h-52 sm:w-64 sm:h-64 block"
              />
            </div>

            <p className="text-xs sm:text-sm font-bold text-center text-[var(--color-text-primary)]">
              Scan QR &rarr; Open MaatruCare &rarr; Install / Add to Home Screen
            </p>

            <div className="w-full text-center space-y-1.5">
              <p className="text-xs font-semibold text-[var(--color-text-secondary)]">
                Public HTTPS Website URL
              </p>
              <p
                data-testid="qr-website-url"
                className="text-xs sm:text-sm font-semibold text-[var(--color-text-primary)] break-all bg-[var(--color-bg-surface)] px-3.5 py-2.5 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)]"
              >
                {resolved.publicUrl}
              </p>
              <p className="text-[11px] text-[var(--color-text-tertiary)] inline-flex items-center justify-center gap-1 pt-0.5">
                <ShieldCheck
                  className="w-3.5 h-3.5 text-[var(--color-status-success-icon)] shrink-0"
                  aria-hidden="true"
                />
                <span>Verified public homepage origin only &mdash; no login tokens or personal data</span>
              </p>
            </div>
          </div>
        )}
      </div>

      {canRenderQr && (
        <div className="space-y-2.5 pt-3 border-t border-[var(--color-border-subtle)]">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleDownloadQr}
              className="mhc-btn-primary w-full min-h-[46px] px-4 py-2.5 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Download QR (PNG)</span>
            </button>

            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="mhc-btn-secondary w-full min-h-[46px] px-4 py-2.5 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check
                    className="w-4 h-4 text-[var(--color-status-success-icon)] shrink-0"
                    aria-hidden="true"
                  />
                  <span>Link Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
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

          <Link
            to="/"
            className="mhc-btn-ghost w-full min-h-[42px] px-4 py-2 text-xs sm:text-sm font-semibold border border-[var(--color-border-subtle)] inline-flex items-center justify-center gap-2"
          >
            <span>Open MaatruCare Home</span>
            <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      )}
    </section>
  );
};
