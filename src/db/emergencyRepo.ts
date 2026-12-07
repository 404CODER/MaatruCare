import crypto from 'node:crypto';
import {
  readFallbackDb,
  writeFallbackDb,
  type StoredEmergencyContactRecord,
  type StoredEmergencyLocationRecord,
  type StoredEmergencyNotificationRecord,
  type StoredEmergencySessionRecord,
} from './localFallback.ts';
import { getSupabaseClient, warnSupabaseFallbackOnce } from './supabase.ts';

interface SupabaseContactRow {
  id: string;
  user_id: string;
  contact_name: string;
  relationship: string;
  mobile_number: string;
  email: string | null;
  contact_category: string;
  is_primary: boolean;
  is_trusted: boolean;
  notify_on_sos: boolean;
  created_at: string;
  updated_at: string;
}

interface SupabaseSessionRow {
  id: string;
  user_id: string;
  status: 'active' | 'ended';
  emergency_category: string | null;
  activated_at: string;
  ended_at: string | null;
  location_sharing_enabled: boolean;
  created_at: string;
  updated_at: string;
}

interface SupabaseLocationRow {
  id: string;
  emergency_session_id: string;
  user_id: string;
  latitude: number;
  longitude: number;
  accuracy: number;
  captured_at: string;
  created_at: string;
}

interface SupabaseNotificationRow {
  id: string;
  emergency_session_id: string;
  user_id: string;
  contact_id: string | null;
  recipient_name: string | null;
  recipient_mobile: string | null;
  delivery_channel: string;
  notification_status: string;
  message_preview: string | null;
  sent_at: string | null;
  delivery_confirmed_at: string | null;
  created_at: string;
}

function mapContact(row: SupabaseContactRow): StoredEmergencyContactRecord {
  return {
    id: row.id,
    userId: row.user_id,
    contactName: row.contact_name,
    relationship: row.relationship,
    mobileNumber: row.mobile_number,
    email: row.email ?? null,
    contactCategory: row.contact_category,
    isPrimary: Boolean(row.is_primary),
    isTrusted: Boolean(row.is_trusted),
    notifyOnSos: Boolean(row.notify_on_sos),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapSession(row: SupabaseSessionRow): StoredEmergencySessionRecord {
  return {
    id: row.id,
    userId: row.user_id,
    status: row.status === 'ended' ? 'ended' : 'active',
    emergencyCategory: row.emergency_category ?? null,
    activatedAt: row.activated_at,
    endedAt: row.ended_at ?? null,
    locationSharingEnabled: Boolean(row.location_sharing_enabled),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapLocation(row: SupabaseLocationRow): StoredEmergencyLocationRecord {
  return {
    id: row.id,
    emergencySessionId: row.emergency_session_id,
    userId: row.user_id,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    accuracy: Number(row.accuracy),
    capturedAt: row.captured_at,
    createdAt: row.created_at,
  };
}

function mapNotification(row: SupabaseNotificationRow): StoredEmergencyNotificationRecord {
  return {
    id: row.id,
    emergencySessionId: row.emergency_session_id,
    userId: row.user_id,
    contactId: row.contact_id ?? null,
    recipientName: row.recipient_name ?? null,
    recipientMobile: row.recipient_mobile ?? null,
    deliveryChannel: row.delivery_channel,
    notificationStatus: row.notification_status,
    messagePreview: row.message_preview ?? null,
    sentAt: row.sent_at ?? null,
    deliveryConfirmedAt: row.delivery_confirmed_at ?? null,
    createdAt: row.created_at,
  };
}

// ---------------------------------------------------------------------------
// Emergency Contacts (strictly scoped by authenticated ownerUid)
// ---------------------------------------------------------------------------

export async function listEmergencyContacts(
  ownerUid: string,
  accessToken?: string,
): Promise<StoredEmergencyContactRecord[]> {
  const fallback = () => {
    const db = readFallbackDb();
    return db.emergencyContacts
      .filter((c) => c.userId === ownerUid)
      .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || b.createdAt.localeCompare(a.createdAt));
  };

  const supabase = getSupabaseClient(accessToken);
  if (!supabase) return fallback();

  try {
    const { data, error } = await supabase
      .from('emergency_contacts')
      .select('*')
      .eq('user_id', ownerUid)
      .order('is_primary', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      warnSupabaseFallbackOnce('emergency_contacts', error);
      return fallback();
    }

    const remote = ((data ?? []) as SupabaseContactRow[]).map(mapContact);
    const local = fallback();
    if (local.length === 0) return remote;
    const merged = new Map<string, StoredEmergencyContactRecord>();
    for (const c of local) merged.set(c.id, c);
    for (const c of remote) merged.set(c.id, c);
    return Array.from(merged.values()).sort(
      (a, b) => Number(b.isPrimary) - Number(a.isPrimary) || b.createdAt.localeCompare(a.createdAt),
    );
  } catch (err) {
    warnSupabaseFallbackOnce('emergency_contacts', err);
    return fallback();
  }
}

export async function createEmergencyContact(input: {
  ownerUid: string;
  contactName: string;
  relationship: string;
  mobileNumber: string;
  email: string | null;
  contactCategory: string;
  isPrimary: boolean;
  isTrusted: boolean;
  notifyOnSos: boolean;
  accessToken?: string;
}): Promise<StoredEmergencyContactRecord> {
  const now = new Date().toISOString();
  const id = `ec_${crypto.randomUUID()}`;

  const fallback = () => {
    const db = readFallbackDb();
    if (input.isPrimary) {
      for (const c of db.emergencyContacts) {
        if (c.userId === input.ownerUid) c.isPrimary = false;
      }
    }
    const created: StoredEmergencyContactRecord = {
      id,
      userId: input.ownerUid,
      contactName: input.contactName,
      relationship: input.relationship,
      mobileNumber: input.mobileNumber,
      email: input.email,
      contactCategory: input.contactCategory,
      isPrimary: input.isPrimary,
      isTrusted: input.isTrusted,
      notifyOnSos: input.notifyOnSos,
      createdAt: now,
      updatedAt: now,
    };
    db.emergencyContacts.unshift(created);
    writeFallbackDb(db);
    return created;
  };

  const supabase = getSupabaseClient(input.accessToken);
  if (!supabase) return fallback();

  try {
    if (input.isPrimary) {
      await supabase
        .from('emergency_contacts')
        .update({ is_primary: false, updated_at: now })
        .eq('user_id', input.ownerUid);
    }

    const { data, error } = await supabase
      .from('emergency_contacts')
      .insert({
        id,
        user_id: input.ownerUid,
        contact_name: input.contactName,
        relationship: input.relationship,
        mobile_number: input.mobileNumber,
        email: input.email,
        contact_category: input.contactCategory,
        is_primary: input.isPrimary,
        is_trusted: input.isTrusted,
        notify_on_sos: input.notifyOnSos,
        created_at: now,
        updated_at: now,
      })
      .select('*')
      .single<SupabaseContactRow>();

    if (error || !data) {
      warnSupabaseFallbackOnce('emergency_contacts', error);
      return fallback();
    }

    return mapContact(data);
  } catch (err) {
    warnSupabaseFallbackOnce('emergency_contacts', err);
    return fallback();
  }
}

export async function updateEmergencyContact(input: {
  id: string;
  ownerUid: string;
  contactName?: string;
  relationship?: string;
  mobileNumber?: string;
  email?: string | null;
  contactCategory?: string;
  isPrimary?: boolean;
  isTrusted?: boolean;
  notifyOnSos?: boolean;
  accessToken?: string;
}): Promise<StoredEmergencyContactRecord | null> {
  const now = new Date().toISOString();

  const fallback = (): StoredEmergencyContactRecord | null => {
    const db = readFallbackDb();
    const target = db.emergencyContacts.find(
      (c) => c.id === input.id && c.userId === input.ownerUid,
    );
    if (!target) return null;

    if (input.isPrimary === true) {
      for (const c of db.emergencyContacts) {
        if (c.userId === input.ownerUid && c.id !== input.id) {
          c.isPrimary = false;
        }
      }
    }

    if (input.contactName !== undefined) target.contactName = input.contactName;
    if (input.relationship !== undefined) target.relationship = input.relationship;
    if (input.mobileNumber !== undefined) target.mobileNumber = input.mobileNumber;
    if (input.email !== undefined) target.email = input.email;
    if (input.contactCategory !== undefined) target.contactCategory = input.contactCategory;
    if (input.isPrimary !== undefined) target.isPrimary = input.isPrimary;
    if (input.isTrusted !== undefined) target.isTrusted = input.isTrusted;
    if (input.notifyOnSos !== undefined) target.notifyOnSos = input.notifyOnSos;
    target.updatedAt = now;
    writeFallbackDb(db);
    return target;
  };

  const supabase = getSupabaseClient(input.accessToken);
  if (!supabase) return fallback();

  try {
    if (input.isPrimary === true) {
      await supabase
        .from('emergency_contacts')
        .update({ is_primary: false, updated_at: now })
        .eq('user_id', input.ownerUid)
        .neq('id', input.id);
    }

    const patch: Record<string, unknown> = { updated_at: now };
    if (input.contactName !== undefined) patch.contact_name = input.contactName;
    if (input.relationship !== undefined) patch.relationship = input.relationship;
    if (input.mobileNumber !== undefined) patch.mobile_number = input.mobileNumber;
    if (input.email !== undefined) patch.email = input.email;
    if (input.contactCategory !== undefined) patch.contact_category = input.contactCategory;
    if (input.isPrimary !== undefined) patch.is_primary = input.isPrimary;
    if (input.isTrusted !== undefined) patch.is_trusted = input.isTrusted;
    if (input.notifyOnSos !== undefined) patch.notify_on_sos = input.notifyOnSos;

    const { data, error } = await supabase
      .from('emergency_contacts')
      .update(patch)
      .eq('id', input.id)
      .eq('user_id', input.ownerUid)
      .select('*')
      .maybeSingle<SupabaseContactRow>();

    if (error) {
      warnSupabaseFallbackOnce('emergency_contacts', error);
      return fallback();
    }

    if (!data) {
      return fallback();
    }

    return mapContact(data);
  } catch (err) {
    warnSupabaseFallbackOnce('emergency_contacts', err);
    return fallback();
  }
}

export async function deleteEmergencyContact(
  id: string,
  ownerUid: string,
  accessToken?: string,
): Promise<boolean> {
  const fallback = (): boolean => {
    const db = readFallbackDb();
    const before = db.emergencyContacts.length;
    db.emergencyContacts = db.emergencyContacts.filter(
      (c) => !(c.id === id && c.userId === ownerUid),
    );
    if (db.emergencyContacts.length === before) return false;
    writeFallbackDb(db);
    return true;
  };

  const supabase = getSupabaseClient(accessToken);
  if (!supabase) return fallback();

  try {
    const { data, error } = await supabase
      .from('emergency_contacts')
      .delete()
      .eq('id', id)
      .eq('user_id', ownerUid)
      .select('id')
      .maybeSingle<{ id: string }>();

    if (error) {
      warnSupabaseFallbackOnce('emergency_contacts', error);
      return fallback();
    }

    // Also clean up any fallback copy if present
    fallback();
    return Boolean(data);
  } catch (err) {
    warnSupabaseFallbackOnce('emergency_contacts', err);
    return fallback();
  }
}

// ---------------------------------------------------------------------------
// Emergency Sessions (strictly scoped by authenticated ownerUid)
// ---------------------------------------------------------------------------

export async function getActiveEmergencySession(
  ownerUid: string,
  accessToken?: string,
): Promise<StoredEmergencySessionRecord | null> {
  const fallback = () => {
    const db = readFallbackDb();
    return (
      db.emergencySessions
        .filter((s) => s.userId === ownerUid && s.status === 'active')
        .sort((a, b) => b.activatedAt.localeCompare(a.activatedAt))[0] ?? null
    );
  };

  const supabase = getSupabaseClient(accessToken);
  if (!supabase) return fallback();

  try {
    const { data, error } = await supabase
      .from('emergency_sessions')
      .select('*')
      .eq('user_id', ownerUid)
      .eq('status', 'active')
      .order('activated_at', { ascending: false })
      .limit(1)
      .maybeSingle<SupabaseSessionRow>();

    if (error) {
      warnSupabaseFallbackOnce('emergency_sessions', error);
      return fallback();
    }

    return data ? mapSession(data) : fallback();
  } catch (err) {
    warnSupabaseFallbackOnce('emergency_sessions', err);
    return fallback();
  }
}

export async function getEmergencySessionById(
  sessionId: string,
  ownerUid: string,
  accessToken?: string,
): Promise<StoredEmergencySessionRecord | null> {
  const fallback = () => {
    const db = readFallbackDb();
    return (
      db.emergencySessions.find((s) => s.id === sessionId && s.userId === ownerUid) ?? null
    );
  };

  const supabase = getSupabaseClient(accessToken);
  if (!supabase) return fallback();

  try {
    const { data, error } = await supabase
      .from('emergency_sessions')
      .select('*')
      .eq('id', sessionId)
      .eq('user_id', ownerUid)
      .maybeSingle<SupabaseSessionRow>();

    if (error) {
      warnSupabaseFallbackOnce('emergency_sessions', error);
      return fallback();
    }

    return data ? mapSession(data) : fallback();
  } catch (err) {
    warnSupabaseFallbackOnce('emergency_sessions', err);
    return fallback();
  }
}

export async function listEmergencySessions(
  ownerUid: string,
  limit = 20,
  accessToken?: string,
): Promise<StoredEmergencySessionRecord[]> {
  const safeLimit = Math.max(1, Math.min(50, limit));
  const fallback = () => {
    const db = readFallbackDb();
    return db.emergencySessions
      .filter((s) => s.userId === ownerUid)
      .sort((a, b) => b.activatedAt.localeCompare(a.activatedAt))
      .slice(0, safeLimit);
  };

  const supabase = getSupabaseClient(accessToken);
  if (!supabase) return fallback();

  try {
    const { data, error } = await supabase
      .from('emergency_sessions')
      .select('*')
      .eq('user_id', ownerUid)
      .order('activated_at', { ascending: false })
      .limit(safeLimit);

    if (error) {
      warnSupabaseFallbackOnce('emergency_sessions', error);
      return fallback();
    }

    const remote = ((data ?? []) as SupabaseSessionRow[]).map(mapSession);
    const local = fallback();
    if (local.length === 0) return remote;
    const merged = new Map<string, StoredEmergencySessionRecord>();
    for (const s of local) merged.set(s.id, s);
    for (const s of remote) merged.set(s.id, s);
    return Array.from(merged.values())
      .sort((a, b) => b.activatedAt.localeCompare(a.activatedAt))
      .slice(0, safeLimit);
  } catch (err) {
    warnSupabaseFallbackOnce('emergency_sessions', err);
    return fallback();
  }
}

export async function createEmergencySession(input: {
  id?: string;
  ownerUid: string;
  emergencyCategory: string | null;
  accessToken?: string;
}): Promise<StoredEmergencySessionRecord> {
  const now = new Date().toISOString();
  const id = input.id || `SOS-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

  const fallback = () => {
    const db = readFallbackDb();
    const created: StoredEmergencySessionRecord = {
      id,
      userId: input.ownerUid,
      status: 'active',
      emergencyCategory: input.emergencyCategory,
      activatedAt: now,
      endedAt: null,
      locationSharingEnabled: false,
      createdAt: now,
      updatedAt: now,
    };
    db.emergencySessions.unshift(created);
    writeFallbackDb(db);
    return created;
  };

  const supabase = getSupabaseClient(input.accessToken);
  if (!supabase) return fallback();

  try {
    const { data, error } = await supabase
      .from('emergency_sessions')
      .insert({
        id,
        user_id: input.ownerUid,
        status: 'active',
        emergency_category: input.emergencyCategory,
        activated_at: now,
        ended_at: null,
        location_sharing_enabled: false,
        created_at: now,
        updated_at: now,
      })
      .select('*')
      .single<SupabaseSessionRow>();

    if (error || !data) {
      warnSupabaseFallbackOnce('emergency_sessions', error);
      return fallback();
    }

    return mapSession(data);
  } catch (err) {
    warnSupabaseFallbackOnce('emergency_sessions', err);
    return fallback();
  }
}

export async function updateEmergencySession(input: {
  id: string;
  ownerUid: string;
  status?: 'active' | 'ended';
  emergencyCategory?: string | null;
  locationSharingEnabled?: boolean;
  accessToken?: string;
}): Promise<StoredEmergencySessionRecord | null> {
  const now = new Date().toISOString();
  const endedAt = input.status === 'ended' ? now : undefined;

  const fallback = (): StoredEmergencySessionRecord | null => {
    const db = readFallbackDb();
    const target = db.emergencySessions.find(
      (s) => s.id === input.id && s.userId === input.ownerUid,
    );
    if (!target) return null;
    if (input.status !== undefined) target.status = input.status;
    if (endedAt !== undefined) target.endedAt = endedAt;
    if (input.emergencyCategory !== undefined) target.emergencyCategory = input.emergencyCategory;
    if (input.locationSharingEnabled !== undefined) {
      target.locationSharingEnabled = input.locationSharingEnabled;
    }
    if (input.status === 'ended') {
      target.locationSharingEnabled = false;
    }
    target.updatedAt = now;
    writeFallbackDb(db);
    return target;
  };

  const supabase = getSupabaseClient(input.accessToken);
  if (!supabase) return fallback();

  try {
    const patch: Record<string, unknown> = { updated_at: now };
    if (input.status !== undefined) patch.status = input.status;
    if (endedAt !== undefined) patch.ended_at = endedAt;
    if (input.emergencyCategory !== undefined) patch.emergency_category = input.emergencyCategory;
    if (input.locationSharingEnabled !== undefined) {
      patch.location_sharing_enabled = input.locationSharingEnabled;
    }
    if (input.status === 'ended') {
      patch.location_sharing_enabled = false;
    }

    const { data, error } = await supabase
      .from('emergency_sessions')
      .update(patch)
      .eq('id', input.id)
      .eq('user_id', input.ownerUid)
      .select('*')
      .maybeSingle<SupabaseSessionRow>();

    if (error) {
      warnSupabaseFallbackOnce('emergency_sessions', error);
      return fallback();
    }

    return data ? mapSession(data) : fallback();
  } catch (err) {
    warnSupabaseFallbackOnce('emergency_sessions', err);
    return fallback();
  }
}

// ---------------------------------------------------------------------------
// Emergency Locations (owned via verified emergency_session)
// ---------------------------------------------------------------------------

export async function recordEmergencyLocation(input: {
  sessionId: string;
  ownerUid: string;
  latitude: number;
  longitude: number;
  accuracy: number;
  capturedAt: string;
  accessToken?: string;
}): Promise<StoredEmergencyLocationRecord | null> {
  const session = await getEmergencySessionById(input.sessionId, input.ownerUid, input.accessToken);
  if (!session || session.userId !== input.ownerUid) {
    return null;
  }

  const now = new Date().toISOString();
  const id = `loc_${crypto.randomUUID()}`;

  const fallback = () => {
    const db = readFallbackDb();
    const created: StoredEmergencyLocationRecord = {
      id,
      emergencySessionId: input.sessionId,
      userId: input.ownerUid,
      latitude: input.latitude,
      longitude: input.longitude,
      accuracy: input.accuracy,
      capturedAt: input.capturedAt,
      createdAt: now,
    };
    db.emergencyLocations.unshift(created);
    writeFallbackDb(db);
    return created;
  };

  const supabase = getSupabaseClient(input.accessToken);
  if (!supabase) return fallback();

  try {
    const { data, error } = await supabase
      .from('emergency_locations')
      .insert({
        id,
        emergency_session_id: input.sessionId,
        user_id: input.ownerUid,
        latitude: input.latitude,
        longitude: input.longitude,
        accuracy: input.accuracy,
        captured_at: input.capturedAt,
        created_at: now,
      })
      .select('*')
      .single<SupabaseLocationRow>();

    if (error || !data) {
      warnSupabaseFallbackOnce('emergency_locations', error);
      return fallback();
    }

    return mapLocation(data);
  } catch (err) {
    warnSupabaseFallbackOnce('emergency_locations', err);
    return fallback();
  }
}

export async function listEmergencyLocations(
  sessionId: string,
  ownerUid: string,
  limit = 25,
  accessToken?: string,
): Promise<StoredEmergencyLocationRecord[] | null> {
  const session = await getEmergencySessionById(sessionId, ownerUid, accessToken);
  if (!session || session.userId !== ownerUid) {
    return null;
  }

  const safeLimit = Math.max(1, Math.min(100, limit));
  const fallback = () => {
    const db = readFallbackDb();
    return db.emergencyLocations
      .filter((l) => l.emergencySessionId === sessionId && l.userId === ownerUid)
      .sort((a, b) => b.capturedAt.localeCompare(a.capturedAt))
      .slice(0, safeLimit);
  };

  const supabase = getSupabaseClient(accessToken);
  if (!supabase) return fallback();

  try {
    const { data, error } = await supabase
      .from('emergency_locations')
      .select('*')
      .eq('emergency_session_id', sessionId)
      .eq('user_id', ownerUid)
      .order('captured_at', { ascending: false })
      .limit(safeLimit);

    if (error) {
      warnSupabaseFallbackOnce('emergency_locations', error);
      return fallback();
    }

    const remote = ((data ?? []) as SupabaseLocationRow[]).map(mapLocation);
    const local = fallback();
    if (local.length === 0) return remote;
    const merged = new Map<string, StoredEmergencyLocationRecord>();
    for (const l of local) merged.set(l.id, l);
    for (const l of remote) merged.set(l.id, l);
    return Array.from(merged.values())
      .sort((a, b) => b.capturedAt.localeCompare(a.capturedAt))
      .slice(0, safeLimit);
  } catch (err) {
    warnSupabaseFallbackOnce('emergency_locations', err);
    return fallback();
  }
}

// ---------------------------------------------------------------------------
// Emergency Notifications (owned via verified emergency_session)
// ---------------------------------------------------------------------------

export async function recordEmergencyNotifications(input: {
  sessionId: string;
  ownerUid: string;
  entries: Array<{
    contactId: string | null;
    recipientName: string | null;
    recipientMobile: string | null;
    deliveryChannel: string;
    notificationStatus: string;
    messagePreview: string | null;
    sentAt?: string | null;
    deliveryConfirmedAt?: string | null;
  }>;
  accessToken?: string;
}): Promise<StoredEmergencyNotificationRecord[] | null> {
  const session = await getEmergencySessionById(input.sessionId, input.ownerUid, input.accessToken);
  if (!session || session.userId !== input.ownerUid) {
    return null;
  }

  const now = new Date().toISOString();
  const records: StoredEmergencyNotificationRecord[] = input.entries.map((entry) => ({
    id: `enot_${crypto.randomUUID()}`,
    emergencySessionId: input.sessionId,
    userId: input.ownerUid,
    contactId: entry.contactId,
    recipientName: entry.recipientName,
    recipientMobile: entry.recipientMobile,
    deliveryChannel: entry.deliveryChannel,
    notificationStatus: entry.notificationStatus,
    messagePreview: entry.messagePreview,
    sentAt: entry.sentAt ?? null,
    deliveryConfirmedAt: entry.deliveryConfirmedAt ?? null,
    createdAt: now,
  }));

  const fallback = () => {
    const db = readFallbackDb();
    db.emergencyNotifications.unshift(...records);
    writeFallbackDb(db);
    return records;
  };

  const supabase = getSupabaseClient(input.accessToken);
  if (!supabase) return fallback();

  try {
    const { data, error } = await supabase
      .from('emergency_notifications')
      .insert(
        records.map((r) => ({
          id: r.id,
          emergency_session_id: r.emergencySessionId,
          user_id: r.userId,
          contact_id: r.contactId,
          recipient_name: r.recipientName,
          recipient_mobile: r.recipientMobile,
          delivery_channel: r.deliveryChannel,
          notification_status: r.notificationStatus,
          message_preview: r.messagePreview,
          sent_at: r.sentAt,
          delivery_confirmed_at: r.deliveryConfirmedAt,
          created_at: r.createdAt,
        })),
      )
      .select('*');

    if (error || !data) {
      warnSupabaseFallbackOnce('emergency_notifications', error);
      return fallback();
    }

    return (data as SupabaseNotificationRow[]).map(mapNotification);
  } catch (err) {
    warnSupabaseFallbackOnce('emergency_notifications', err);
    return fallback();
  }
}

export async function listEmergencyNotifications(
  sessionId: string,
  ownerUid: string,
  accessToken?: string,
): Promise<StoredEmergencyNotificationRecord[] | null> {
  const session = await getEmergencySessionById(sessionId, ownerUid, accessToken);
  if (!session || session.userId !== ownerUid) {
    return null;
  }

  const fallback = () => {
    const db = readFallbackDb();
    return db.emergencyNotifications
      .filter((n) => n.emergencySessionId === sessionId && n.userId === ownerUid)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  };

  const supabase = getSupabaseClient(accessToken);
  if (!supabase) return fallback();

  try {
    const { data, error } = await supabase
      .from('emergency_notifications')
      .select('*')
      .eq('emergency_session_id', sessionId)
      .eq('user_id', ownerUid)
      .order('created_at', { ascending: false });

    if (error) {
      warnSupabaseFallbackOnce('emergency_notifications', error);
      return fallback();
    }

    const remote = ((data ?? []) as SupabaseNotificationRow[]).map(mapNotification);
    const local = fallback();
    if (local.length === 0) return remote;
    const merged = new Map<string, StoredEmergencyNotificationRecord>();
    for (const n of local) merged.set(n.id, n);
    for (const n of remote) merged.set(n.id, n);
    return Array.from(merged.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (err) {
    warnSupabaseFallbackOnce('emergency_notifications', err);
    return fallback();
  }
}
