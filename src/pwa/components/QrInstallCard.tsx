import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  ExternalLink,
  Info,
  QrCode,
  ShieldAlert,
} from 'lucide-react';
import QRCode from 'qrcode';
import { Link } from 'react-router-dom';

export const QrInstallCard: React.FC = () => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [qrError, setQrError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const { websiteUrl, isHttpsDeployment, isLocalOrigin, isPreviewOrigin } = useMemo(() => {
    if (typeof window === 'undefined') {
      return {
        websiteUrl: '',
        isHttpsDeployment: false,
        isLocalOrigin: false,
        isPreviewOrigin: false,
      };
    }
    const { protocol, hostname, origin } = window.location;
    const isLocal =
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === '[::1]';
    const isPreview = /^ais-dev-/i.test(hostname);
    return {
      websiteUrl: `${origin}/`,
      isHttpsDeployment: protocol === 'https:' && !isLocal,
      isLocalOrigin: isLocal,
      isPreviewOrigin: isPreview,
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (!websiteUrl || !isHttpsDeployment) {
      setQrDataUrl('');
      return;
    }

    QRCode.toDataURL(websiteUrl, {
      errorCorrectionLevel: 'H',
      width: 360,
      margin: 2,
      color: {
        dark: '#1F1A18',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) {
          setQrDataUrl(url);
          setQrError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setQrError(err instanceof Error ? err.message : 'Could not generate QR code.');
        }
      });

    return () => {
      active = false;
    };
  }, [websiteUrl, isHttpsDeployment]);

  const handleCopyLink = async () => {
    if (!websiteUrl) return;
    try {
      await navigator.clipboard.writeText(websiteUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadQr = async () => {
    if (!qrDataUrl || !isHttpsDeployment) return;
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
      ctx.fillText('Scan to Open MaatruCare on Your Phone', canvas.width / 2, 74);

      const qrImg = new Image();
      qrImg.onload = () => {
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
        ctx.fillText('Scan with your phone camera, then Add to Home Screen', canvas.width / 2, 592);

        ctx.fillStyle = '#5E544F';
        ctx.font = '500 12px Mulish, sans-serif';
        const displayUrl =
          websiteUrl.length > 62 ? `${websiteUrl.slice(0, 59)}...` : websiteUrl;
        ctx.fillText(displayUrl, canvas.width / 2, 622);

        const link = document.createElement('a');
        link.href = canvas.toDataURL('image/png');
        link.download = 'maatrucare-website-qr.png';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      };
      qrImg.src = qrDataUrl;
    } catch {
      const link = document.createElement('a');
      link.href = qrDataUrl;
      link.download = 'maatrucare-website-qr.png';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  return (
    <section
      aria-labelledby="qr-install-heading"
      className="mhc-card p-6 sm:p-7 flex flex-col justify-between space-y-5"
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
                id="qr-install-heading"
                className="text-lg sm:text-xl font-bold text-[var(--color-text-primary)]"
              >
                Scan QR Code
              </h2>
              <p className="text-xs sm:text-sm text-[var(--color-text-secondary)]">
                Opens MaatruCare directly in your mobile browser
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-sm)] bg-[var(--color-bg-brand-subtle)] border border-[var(--color-berry-200)] text-xs font-semibold text-[var(--color-text-brand)]">
            <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
            <span>MaatruCare</span>
          </span>
        </div>

        {!isHttpsDeployment ? (
          <div className="nurture-alert-warning p-4 space-y-2" role="alert">
            <div className="flex items-start gap-2.5">
              <ShieldAlert
                className="w-5 h-5 text-[var(--color-status-warning-icon)] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-1 text-xs sm:text-sm">
                <p className="font-bold text-[var(--color-status-warning-text)]">
                  Deployed HTTPS website URL required for QR code
                </p>
                <p className="text-[var(--color-text-secondary)]">
                  {isLocalOrigin
                    ? 'You are viewing MaatruCare on localhost. Open this page on your deployed HTTPS MaatruCare website URL so the QR code contains the actual production website link.'
                    : 'MaatruCare is not currently served over HTTPS. Open this page on your deployed HTTPS website URL to generate the scannable QR code.'}
                </p>
              </div>
            </div>
          </div>
        ) : qrError ? (
          <div className="nurture-alert-error p-4 text-sm flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-[var(--color-status-error-icon)] shrink-0" aria-hidden="true" />
            <span>{qrError}</span>
          </div>
        ) : (
          <div className="flex flex-col items-center p-5 rounded-[var(--radius-lg)] bg-[var(--color-bg-surface-subtle)] border border-[var(--color-border-subtle)] space-y-4">
            {isPreviewOrigin && (
              <div className="nurture-alert-info w-full p-3 flex items-start gap-2 text-xs">
                <Info className="w-4 h-4 text-[var(--color-status-info-icon)] shrink-0 mt-0.5" aria-hidden="true" />
                <p className="text-[var(--color-text-secondary)]">
                  You are currently viewing a development preview origin. For public distribution, open <span className="font-semibold text-[var(--color-text-primary)]">/install</span> on your published production HTTPS domain so the QR reflects your live website URL.
                </p>
              </div>
            )}

            <div className="relative p-3.5 rounded-[var(--radius-lg)] bg-[var(--color-neutral-0)] border border-[var(--color-border-subtle)] shadow-[var(--shadow-sm)]">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`QR code linking to MaatruCare website at ${websiteUrl}`}
                  className="w-60 h-60 sm:w-72 sm:h-72 block"
                />
              ) : (
                <div className="w-60 h-60 sm:w-72 sm:h-72 flex items-center justify-center text-xs text-[var(--color-text-secondary)]">
                  Generating QR code...
                </div>
              )}
            </div>

            <div className="w-full text-center space-y-1.5">
              <p className="text-xs font-semibold text-[var(--color-text-secondary)]">
                MaatruCare Website URL
              </p>
              <p className="text-xs sm:text-sm font-mono font-semibold text-[var(--color-text-primary)] break-all bg-[var(--color-bg-surface)] px-3.5 py-2 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)]">
                {websiteUrl}
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="space-y-2.5 pt-2 border-t border-[var(--color-border-subtle)]">
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/"
            className="mhc-btn-primary flex-1 min-w-[170px] min-h-[46px] px-4 py-2.5 text-sm inline-flex items-center justify-center gap-2"
          >
            <span>Open MaatruCare</span>
            <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
          </Link>

          <button
            type="button"
            onClick={() => void handleCopyLink()}
            disabled={!websiteUrl}
            className="mhc-btn-secondary flex-1 min-w-[170px] min-h-[46px] px-4 py-2.5 text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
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

        <button
          type="button"
          onClick={() => void handleDownloadQr()}
          disabled={!qrDataUrl || !isHttpsDeployment}
          className="mhc-btn-ghost w-full min-h-[40px] px-4 py-2 text-xs sm:text-sm border border-[var(--color-border-subtle)] inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Download QR Image</span>
        </button>
      </div>
    </section>
  );
};
