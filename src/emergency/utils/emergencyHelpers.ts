import type {
  EmergencyCategory,
  EmergencyContact,
  EmergencyRelationship,
} from '../types';

export const INDIA_EMERGENCY_NUMBERS = {
  unifiedHelpline: '112',
  ambulance: '108',
} as const;

export const RELATIONSHIP_OPTIONS: EmergencyRelationship[] = [
  'Husband / Partner',
  'Mother / Father',
  'Family Member',
  'Friend',
  'Assigned ASHA Worker',
  'Healthcare Professional',
  'Other',
];

export const EMERGENCY_CATEGORY_OPTIONS: EmergencyCategory[] = [
  'heavy_bleeding',
  'severe_abdominal_pain',
  'headache_vision',
  'breathing_difficulty',
  'seizures_unconscious',
  'labor_water_broke',
  'general_emergency',
];

export function validateAndFormatPhone(raw: string): string | null {
  const cleaned = raw.replace(/[\s\-().]/g, '').trim();
  if (!cleaned) return null;

  // 10-digit Indian mobile number (starts 6-9)
  if (/^[6-9]\d{9}$/.test(cleaned)) {
    return `+91${cleaned}`;
  }
  // +91 or 91 prefixed 10-digit Indian mobile
  if (/^(\+?91)[6-9]\d{9}$/.test(cleaned)) {
    const digits = cleaned.replace(/^\+?91/, '');
    return `+91${digits}`;
  }
  // International E.164 format (+ followed by 7 to 15 digits)
  if (/^\+[1-9]\d{6,14}$/.test(cleaned)) {
    return cleaned;
  }
  // General / demo 10-to-15 digit phone number (e.g. 112233445566)
  if (/^\d{10,15}$/.test(cleaned)) {
    return cleaned;
  }
  return null;
}

export function validateOptionalEmail(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  return trimmed.length <= 160 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

export function toTelHref(phoneNumber: string): string {
  const sanitized = phoneNumber.replace(/[^\d+]/g, '');
  return `tel:${sanitized}`;
}

export function buildGoogleMapsLink(latitude: number, longitude: number): string {
  return `https://www.google.com/maps?q=${latitude.toFixed(6)},${longitude.toFixed(6)}`;
}

export function buildGoogleMapsSearchLink(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query.trim())}`;
}

export function isLowGpsAccuracy(accuracyMeters: number | null): boolean {
  return accuracyMeters !== null && accuracyMeters > 100;
}

export function formatEmergencyTimestamp(isoOrDate: string | Date): string {
  const dt = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(dt.getTime())) return String(isoOrDate);
  return dt.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export interface EmergencyAlertMessageParams {
  motherName: string | null;
  includeMotherName: boolean;
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  manualAddress?: string | null;
  manualLatitude?: number | null;
  manualLongitude?: number | null;
  timestampIso: string;
  emergencyCategoryLabel?: string | null;
  callbackPhone?: string | null;
  sessionId?: string | null;
}

export function buildEmergencyAlertMessage(params: EmergencyAlertMessageParams): string {
  const senderLabel =
    params.includeMotherName && params.motherName?.trim()
      ? params.motherName.trim()
      : 'a MaatruCare user';

  const hasGpsCoords =
    params.latitude !== null &&
    params.longitude !== null &&
    Number.isFinite(params.latitude) &&
    Number.isFinite(params.longitude);

  const hasManualCoords =
    params.manualLatitude !== null &&
    params.manualLatitude !== undefined &&
    params.manualLongitude !== null &&
    params.manualLongitude !== undefined &&
    Number.isFinite(params.manualLatitude) &&
    Number.isFinite(params.manualLongitude);

  const trimmedAddress = params.manualAddress?.trim() || '';

  const mapsLink = hasGpsCoords
    ? buildGoogleMapsLink(params.latitude!, params.longitude!)
    : hasManualCoords
      ? buildGoogleMapsLink(params.manualLatitude!, params.manualLongitude!)
      : trimmedAddress
        ? buildGoogleMapsSearchLink(trimmedAddress)
        : 'GPS location currently unavailable — please call immediately.';

  const coordsLine = hasGpsCoords
    ? `${params.latitude!.toFixed(6)}, ${params.longitude!.toFixed(6)}${
        params.accuracy !== null ? ` (reported device GPS accuracy ±${Math.round(params.accuracy)} m)` : ''
      }`
    : hasManualCoords
      ? `${params.manualLatitude!.toFixed(6)}, ${params.manualLongitude!.toFixed(6)} (user-entered coordinates)`
      : 'Device GPS unavailable';

  const formattedTime = formatEmergencyTimestamp(params.timestampIso);

  const lines: string[] = [
    'EMERGENCY ALERT — MaatruCare',
    '',
    `An emergency SOS has been activated by ${senderLabel}.`,
  ];

  if (params.emergencyCategoryLabel) {
    lines.push(`Emergency type: ${params.emergencyCategoryLabel}`);
  }

  lines.push(
    '',
    'Current location:',
    mapsLink,
  );

  if (trimmedAddress) {
    lines.push(`Address / landmark (user-entered): ${trimmedAddress}`);
  }

  lines.push(
    '',
    'Coordinates:',
    coordsLine,
    '',
    'Time:',
    formattedTime,
  );

  if (params.callbackPhone?.trim()) {
    lines.push(`Callback number: ${params.callbackPhone.trim()}`);
  }
  if (params.sessionId?.trim()) {
    lines.push(`Session ID: ${params.sessionId.trim()}`);
  }

  lines.push(
    '',
    'Please contact the person immediately and help them reach emergency medical assistance.',
    '',
    'This message is an emergency notification and does not mean that an ambulance has been dispatched.',
  );

  return lines.join('\n');
}

export function buildWhatsAppShareUrl(message: string, phoneNumber?: string | null): string {
  const encoded = encodeURIComponent(message);
  if (phoneNumber) {
    const digits = phoneNumber.replace(/\D/g, '');
    if (digits) {
      return `https://wa.me/${digits}?text=${encoded}`;
    }
  }
  return `https://api.whatsapp.com/send?text=${encoded}`;
}

export function buildSmsShareUrl(message: string, recipients: EmergencyContact[]): string {
  const numbers = recipients
    .map((c) => c.mobileNumber.replace(/[^\d+]/g, ''))
    .filter(Boolean);
  const encodedBody = encodeURIComponent(message);
  const target = numbers.join(',');
  // Use ?body= which works across iOS & Android modern browsers
  return target ? `sms:${target}?body=${encodedBody}` : `sms:?body=${encodedBody}`;
}

export function isWebShareSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
}
