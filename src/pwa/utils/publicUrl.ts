export const CANONICAL_PUBLIC_APP_URL =
  'https://maatrucare-429519540900.asia-south1.run.app';

export const CANONICAL_PUBLIC_QR_URL = `${CANONICAL_PUBLIC_APP_URL}/qr`;

export type PublicUrlRejectReason =
  | 'empty'
  | 'invalid'
  | 'not-https'
  | 'localhost'
  | 'private-network'
  | 'ai-studio-preview';

export interface PublicUrlValidationResult {
  valid: boolean;
  origin: string;
  hostname: string;
  reason?: PublicUrlRejectReason;
  message?: string;
}

export type AutomaticQrTargetResult =
  | {
      allowed: true;
      publicUrl: string;
      source: 'env' | 'window';
      currentOrigin: string;
      canonicalUrl: string;
      canonicalQrUrl: string;
    }
  | {
      allowed: false;
      publicUrl: '';
      source: 'blocked';
      currentOrigin: string;
      reason: PublicUrlRejectReason;
      message: string;
      canonicalUrl: string;
      canonicalQrUrl: string;
    };

function isPrivateOrReservedIpv4(hostname: string): boolean {
  const parts = hostname.split('.');
  if (parts.length !== 4 || !parts.every((p) => /^\d+$/.test(p))) {
    return false;
  }
  const octets = parts.map(Number);
  if (octets.some((n) => n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = octets;
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  return false;
}

function isLocalHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  return (
    lower === 'localhost' ||
    lower.endsWith('.localhost') ||
    lower === '127.0.0.1' ||
    lower === '0.0.0.0' ||
    lower === '::1' ||
    lower === '[::1]' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  );
}

function isPrivateAiStudioPreviewHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  return (
    /^ais-(dev|pre)-/i.test(lower) ||
    lower.endsWith('.scf.usercontent.goog') ||
    lower === 'aistudio.google.com'
  );
}

/**
 * Validates that a candidate URL is a public, deployed HTTPS website origin.
 * Strictly rejects localhost, private LAN IPs, non-HTTPS URLs, and private
 * AI Studio preview origins (ais-dev-* / ais-pre-*).
 * Always normalizes to the bare `origin` (no credentials, path, query, or hash).
 */
export function validatePublicHttpsUrl(rawInput: string): PublicUrlValidationResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      valid: false,
      origin: '',
      hostname: '',
      reason: 'empty',
      message: 'A deployed public HTTPS URL is required to generate the MaatruCare QR code.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      origin: '',
      hostname: '',
      reason: 'invalid',
      message: 'Invalid website URL format. A public https:// origin is required.',
    };
  }

  const hostname = parsed.hostname.toLowerCase();

  if (isLocalHostname(hostname)) {
    return {
      valid: false,
      origin: parsed.origin,
      hostname,
      reason: 'localhost',
      message:
        'Localhost addresses cannot be used for a public QR code because mobile phones cannot open them.',
    };
  }

  if (isPrivateOrReservedIpv4(hostname) || (hostname.includes(':') && !hostname.includes('.'))) {
    return {
      valid: false,
      origin: parsed.origin,
      hostname,
      reason: 'private-network',
      message:
        'Private network IP addresses cannot be used for the public MaatruCare QR code.',
    };
  }

  if (isPrivateAiStudioPreviewHost(hostname)) {
    return {
      valid: false,
      origin: parsed.origin,
      hostname,
      reason: 'ai-studio-preview',
      message:
        'This private preview URL cannot be used for a public QR code. Open the deployed MaatruCare website to view and download the automatic QR code.',
    };
  }

  if (parsed.protocol !== 'https:') {
    return {
      valid: false,
      origin: parsed.origin,
      hostname,
      reason: 'not-https',
      message:
        'Mobile PWA installation and service workers require HTTPS. Open the deployed https:// MaatruCare site instead.',
    };
  }

  if (!hostname.includes('.')) {
    return {
      valid: false,
      origin: parsed.origin,
      hostname,
      reason: 'invalid',
      message: 'A fully qualified public domain name is required for the QR code.',
    };
  }

  // Strip any username/password, path, query string, or hash so QR encodes ONLY the bare public homepage origin
  return {
    valid: true,
    origin: `${parsed.protocol}//${parsed.host}`,
    hostname,
  };
}

/**
 * Resolves the automatic QR target purely from the active browser origin and optional
 * build-time VITE_PUBLIC_APP_URL — never requiring manual user input.
 *
 * - Inside private previews (ais-dev-*, ais-pre-*), localhost, private LAN IPs, or HTTP:
 *   withholds QR rendering and directs the user to the deployed public MaatruCare site.
 * - On the deployed public HTTPS website:
 *   automatically emits the bare public homepage origin (stripping paths like /auth/callback or /qr).
 */
export function resolveAutomaticQrTarget(params: {
  currentOrigin: string;
  configuredPublicUrl?: string;
}): AutomaticQrTargetResult {
  const currentOrigin = params.currentOrigin.trim();
  const configuredRaw = (params.configuredPublicUrl ?? '').trim();
  const envCheck = configuredRaw ? validatePublicHttpsUrl(configuredRaw) : null;
  const canonicalUrl = envCheck?.valid ? envCheck.origin : CANONICAL_PUBLIC_APP_URL;
  const canonicalQrUrl = `${canonicalUrl}/qr`;

  const windowCheck = validatePublicHttpsUrl(currentOrigin);
  if (!windowCheck.valid) {
    return {
      allowed: false,
      publicUrl: '',
      source: 'blocked',
      currentOrigin,
      reason: windowCheck.reason ?? 'invalid',
      message:
        windowCheck.message ??
        'This environment URL cannot be used for a public QR code. Open the deployed MaatruCare website instead.',
      canonicalUrl,
      canonicalQrUrl,
    };
  }

  if (envCheck?.valid) {
    return {
      allowed: true,
      publicUrl: envCheck.origin,
      source: 'env',
      currentOrigin,
      canonicalUrl: envCheck.origin,
      canonicalQrUrl: `${envCheck.origin}/qr`,
    };
  }

  return {
    allowed: true,
    publicUrl: windowCheck.origin,
    source: 'window',
    currentOrigin,
    canonicalUrl: windowCheck.origin,
    canonicalQrUrl: `${windowCheck.origin}/qr`,
  };
}
