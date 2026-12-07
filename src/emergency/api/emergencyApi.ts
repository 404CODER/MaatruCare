import { getAuthHeaders } from '@/lib/authToken';
import type {
  EmergencyContact,
  EmergencyContactInput,
  EmergencyLocation,
  EmergencyNotification,
  EmergencySession,
  NotificationChannel,
  EmergencyNotificationStatus,
} from '../types';

export interface ActiveEmergencySnapshot {
  session: EmergencySession | null;
  locations: EmergencyLocation[];
  notifications: EmergencyNotification[];
}

export interface SmsProviderStatus {
  automatedSmsConfigured: boolean;
  providerNote: string;
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  const text = await res.text();
  let data: unknown = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text };
    }
  }
  if (!res.ok) {
    const msg =
      typeof (data as { error?: unknown })?.error === 'string'
        ? (data as { error: string }).error
        : `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return data as T;
}

export async function fetchEmergencySmsStatus(): Promise<SmsProviderStatus> {
  const res = await fetch('/api/emergency/sms-status', {
    headers: await getAuthHeaders(),
  });
  return parseJsonOrThrow<SmsProviderStatus>(res);
}

export async function fetchEmergencyContacts(): Promise<EmergencyContact[]> {
  const res = await fetch('/api/emergency/contacts', {
    headers: await getAuthHeaders(),
  });
  return parseJsonOrThrow<EmergencyContact[]>(res);
}

export async function createEmergencyContactApi(
  input: EmergencyContactInput,
): Promise<EmergencyContact> {
  const res = await fetch('/api/emergency/contacts', {
    method: 'POST',
    headers: await getAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(input),
  });
  return parseJsonOrThrow<EmergencyContact>(res);
}

export async function updateEmergencyContactApi(
  id: string,
  patch: Partial<EmergencyContactInput>,
): Promise<EmergencyContact> {
  const res = await fetch(`/api/emergency/contacts/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: await getAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(patch),
  });
  return parseJsonOrThrow<EmergencyContact>(res);
}

export async function deleteEmergencyContactApi(id: string): Promise<void> {
  const res = await fetch(`/api/emergency/contacts/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: await getAuthHeaders(),
  });
  await parseJsonOrThrow<{ deleted: boolean }>(res);
}

export async function fetchActiveEmergencySession(): Promise<ActiveEmergencySnapshot> {
  const res = await fetch('/api/emergency/sessions/active', {
    headers: await getAuthHeaders(),
  });
  return parseJsonOrThrow<ActiveEmergencySnapshot>(res);
}

export async function createEmergencySessionApi(
  emergencyCategory: string | null,
): Promise<EmergencySession> {
  const res = await fetch('/api/emergency/sessions', {
    method: 'POST',
    headers: await getAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ emergencyCategory }),
  });
  return parseJsonOrThrow<EmergencySession>(res);
}

export async function updateEmergencySessionApi(
  id: string,
  patch: {
    status?: 'active' | 'ended';
    emergencyCategory?: string | null;
    locationSharingEnabled?: boolean;
  },
): Promise<EmergencySession> {
  const res = await fetch(`/api/emergency/sessions/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: await getAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(patch),
  });
  return parseJsonOrThrow<EmergencySession>(res);
}

export async function recordEmergencyLocationApi(
  sessionId: string,
  payload: {
    latitude: number;
    longitude: number;
    accuracy: number;
    capturedAt: string;
  },
): Promise<EmergencyLocation> {
  const res = await fetch(
    `/api/emergency/sessions/${encodeURIComponent(sessionId)}/locations`,
    {
      method: 'POST',
      headers: await getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    },
  );
  return parseJsonOrThrow<EmergencyLocation>(res);
}

export async function recordEmergencyNotificationsApi(
  sessionId: string,
  entries: Array<{
    contactId: string | null;
    recipientName: string | null;
    recipientMobile: string | null;
    deliveryChannel: NotificationChannel;
    notificationStatus: EmergencyNotificationStatus;
    messagePreview: string | null;
  }>,
): Promise<EmergencyNotification[]> {
  const res = await fetch(
    `/api/emergency/sessions/${encodeURIComponent(sessionId)}/notifications`,
    {
      method: 'POST',
      headers: await getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ entries }),
    },
  );
  return parseJsonOrThrow<EmergencyNotification[]>(res);
}
