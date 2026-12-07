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
      message: 'Enter a deployed public HTTPS URL (for example, https://maatrucare.example.com).',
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
      message: 'Invalid URL format. Include https:// followed by your public domain.',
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
        'Localhost addresses cannot be encoded in the QR code because mobile devices cannot open them.',
    };
  }

  if (isPrivateOrReservedIpv4(hostname) || (hostname.includes(':') && !hostname.includes('.'))) {
    return {
      valid: false,
      origin: parsed.origin,
      hostname,
      reason: 'private-network',
      message:
        'Private network IP addresses cannot be encoded in the public MaatruCare QR code.',
    };
  }

  if (isPrivateAiStudioPreviewHost(hostname)) {
    return {
      valid: false,
      origin: parsed.origin,
      hostname,
      reason: 'ai-studio-preview',
      message:
        'Private AI Studio preview URLs (ais-dev-* / ais-pre-*) are blocked from QR generation. Deploy MaatruCare to a public HTTPS URL first.',
    };
  }

  if (parsed.protocol !== 'https:') {
    return {
      valid: false,
      origin: parsed.origin,
      hostname,
      reason: 'not-https',
      message:
        'PWA installation and service workers require HTTPS. Use your deployed https:// domain.',
    };
  }

  if (!hostname.includes('.')) {
    return {
      valid: false,
      origin: parsed.origin,
      hostname,
      reason: 'invalid',
      message: 'A fully qualified public domain name is required (for example, https://maatrucare.app).',
    };
  }

  // Strip any username/password, path, query string, or hash so QR encodes ONLY the bare public origin
  return {
    valid: true,
    origin: `${parsed.protocol}//${parsed.host}`,
    hostname,
  };
}
