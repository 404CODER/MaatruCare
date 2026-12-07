import {
  getSupabaseClient,
  warnSupabaseFallbackOnce,
} from './supabase.ts';
import {
  readFallbackDb,
  writeFallbackDb,
  type FallbackUserRow,
} from './localFallback.ts';

export interface UserRoleUpdateInput {
  displayName?: string | null;
  role?: 'patient' | 'asha';
  linkedPatientId?: string | null;
  ashaId?: string | null;
  workerId?: string | null;
  phone?: string | null;
}

export interface DbUser {
  id: number;
  uid: string;
  email: string;
  displayName: string | null;
  role: string;
  linkedPatientId: string | null;
  ashaId: string | null;
  workerId: string | null;
  phone: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SyncUserResult {
  user: DbUser;
  isNewUser: boolean;
}

interface SupabaseUserRow {
  id: number;
  uid: string;
  email: string;
  display_name: string | null;
  role: string;
  linked_patient_id: string | null;
  asha_id: string | null;
  worker_id: string | null;
  phone: string | null;
  created_at: string;
  updated_at: string;
}

function normalizeEmail(rawEmail: string): string {
  return rawEmail.trim().toLowerCase();
}

function isRealEmail(email: string): boolean {
  return email.includes('@') && !email.endsWith('@users.local');
}

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

function mapSupabaseUser(row: SupabaseUserRow): DbUser {
  return {
    id: Number(row.id),
    uid: row.uid,
    email: row.email,
    displayName: row.display_name ?? null,
    role: row.role || 'patient',
    linkedPatientId: row.linked_patient_id ?? 'pat-kavita',
    ashaId: row.asha_id ?? 'asha-sunita',
    workerId: row.worker_id ?? null,
    phone: row.phone ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function fallbackSyncUser(
  uid: string,
  email: string,
  displayName?: string | null,
  emailVerified = false,
): SyncUserResult {
  const db = readFallbackDb();
  const now = new Date().toISOString();
  const cleanEmail = normalizeEmail(email);
  const cleanName = displayName?.trim() || null;

  const existingByUid = db.users.find((u) => u.uid === uid);
  if (existingByUid) {
    existingByUid.email = cleanEmail;
    if (!existingByUid.displayName && cleanName) {
      existingByUid.displayName = cleanName;
    }
    existingByUid.updatedAt = now;
    writeFallbackDb(db);
    return { user: existingByUid, isNewUser: false };
  }

  // Deduplicate verified same-email accounts (e.g., email/password user signing in with Google)
  if (emailVerified && isRealEmail(cleanEmail)) {
    const existingByEmail = db.users.find(
      (u) => normalizeEmail(u.email) === cleanEmail,
    );
    if (existingByEmail) {
      existingByEmail.uid = uid;
      existingByEmail.email = cleanEmail;
      if (!existingByEmail.displayName && cleanName) {
        existingByEmail.displayName = cleanName;
      }
      existingByEmail.updatedAt = now;
      writeFallbackDb(db);
      return { user: existingByEmail, isNewUser: false };
    }
  }

  const created: FallbackUserRow = {
    id: db.nextUserId++,
    uid,
    email: cleanEmail,
    displayName: cleanName,
    role: 'patient',
    linkedPatientId: 'pat-kavita',
    ashaId: 'asha-sunita',
    workerId: null,
    phone: null,
    createdAt: now,
    updatedAt: now,
  };
  db.users.push(created);
  writeFallbackDb(db);
  return { user: created, isNewUser: true };
}

function fallbackUpdateUserProfile(uid: string, patch: UserRoleUpdateInput): DbUser | null {
  const db = readFallbackDb();
  const existing = db.users.find((u) => u.uid === uid);
  if (!existing) return null;

  if (patch.displayName !== undefined) existing.displayName = patch.displayName;
  if (patch.role === 'patient' || patch.role === 'asha') existing.role = patch.role;
  if (patch.linkedPatientId !== undefined) existing.linkedPatientId = patch.linkedPatientId;
  if (patch.ashaId !== undefined) existing.ashaId = patch.ashaId;
  if (patch.workerId !== undefined) existing.workerId = patch.workerId;
  if (patch.phone !== undefined) existing.phone = patch.phone;
  existing.updatedAt = new Date().toISOString();

  writeFallbackDb(db);
  return existing;
}

/**
 * Find or create the user's profile row using their authenticated Supabase Auth UUID.
 * Preserves existing display name & role for returning users, and relinks legacy rows
 * that share the exact same server-verified email to prevent duplicate profiles when an
 * existing email/password user signs in with Google.
 */
export async function syncAuthenticatedUser(
  uid: string,
  email: string,
  displayName?: string | null,
  accessToken?: string,
  options?: { emailVerified?: boolean },
): Promise<SyncUserResult> {
  const emailVerified = Boolean(options?.emailVerified);
  const cleanEmail = normalizeEmail(email);
  const cleanName = displayName?.trim() || null;

  const supabase = getSupabaseClient(accessToken);
  if (!supabase) {
    return fallbackSyncUser(uid, cleanEmail, cleanName, emailVerified);
  }

  try {
    const now = new Date().toISOString();

    // 1. Primary lookup by Supabase Auth UUID (covers normal sign-ins and auto-linked Google identities).
    const { data: existingByUid, error: uidLookupError } = await supabase
      .from('users')
      .select('*')
      .eq('uid', uid)
      .maybeSingle<SupabaseUserRow>();

    if (uidLookupError) {
      warnSupabaseFallbackOnce('users', uidLookupError);
      return fallbackSyncUser(uid, cleanEmail, cleanName, emailVerified);
    }

    if (existingByUid) {
      const needsEmailUpdate = existingByUid.email !== cleanEmail;
      const needsNameFill = !existingByUid.display_name?.trim() && Boolean(cleanName);
      if (needsEmailUpdate || needsNameFill) {
        const patch: Record<string, unknown> = {
          email: cleanEmail,
          updated_at: now,
        };
        if (needsNameFill && cleanName) {
          patch.display_name = cleanName;
        }
        const { data: updated, error: updateErr } = await supabase
          .from('users')
          .update(patch)
          .eq('uid', uid)
          .select('*')
          .maybeSingle<SupabaseUserRow>();
        if (!updateErr && updated) {
          return { user: mapSupabaseUser(updated), isNewUser: false };
        }
      }
      return { user: mapSupabaseUser(existingByUid), isNewUser: false };
    }

    // 2. If email is server-verified by Supabase Auth (e.g. Google OAuth or confirmed email),
    //    relink any existing profile row with the exact same lowercase email instead of duplicating it.
    if (emailVerified && isRealEmail(cleanEmail)) {
      const escapedEmail = escapeLikePattern(cleanEmail);
      const { data: candidates, error: emailLookupErr } = await supabase
        .from('users')
        .select('*')
        .ilike('email', escapedEmail)
        .order('id', { ascending: true })
        .limit(5);

      if (!emailLookupErr && Array.isArray(candidates) && candidates.length > 0) {
        const exactMatch = (candidates as SupabaseUserRow[]).find(
          (row) => normalizeEmail(row.email) === cleanEmail,
        );
        if (exactMatch) {
          const patch: Record<string, unknown> = {
            uid,
            email: cleanEmail,
            updated_at: now,
          };
          if (!exactMatch.display_name?.trim() && cleanName) {
            patch.display_name = cleanName;
          }
          const { data: relinked, error: relinkErr } = await supabase
            .from('users')
            .update(patch)
            .eq('id', exactMatch.id)
            .select('*')
            .maybeSingle<SupabaseUserRow>();

          if (!relinkErr && relinked) {
            return { user: mapSupabaseUser(relinked), isNewUser: false };
          }
        }
      }
    }

    // 3. Create new profile row anchored to the authenticated Supabase Auth UUID.
    //    Uses upsert(onConflict: 'uid') so concurrent first-login requests remain atomic and idempotent.
    const upsertPayload: Record<string, unknown> = {
      uid,
      email: cleanEmail,
      updated_at: now,
    };
    if (cleanName) {
      upsertPayload.display_name = cleanName;
    }

    const { data, error } = await supabase
      .from('users')
      .upsert(upsertPayload, { onConflict: 'uid' })
      .select('*')
      .single<SupabaseUserRow>();

    if (error || !data) {
      warnSupabaseFallbackOnce('users', error);
      return fallbackSyncUser(uid, cleanEmail, cleanName, emailVerified);
    }

    return { user: mapSupabaseUser(data), isNewUser: true };
  } catch (error) {
    warnSupabaseFallbackOnce('users', error);
    return fallbackSyncUser(uid, cleanEmail, cleanName, emailVerified);
  }
}

export async function getOrCreateUser(
  uid: string,
  email: string,
  displayName?: string | null,
  accessToken?: string,
  emailVerified = false,
): Promise<DbUser> {
  const { user } = await syncAuthenticatedUser(uid, email, displayName, accessToken, {
    emailVerified,
  });
  return user;
}

export async function updateUserProfile(
  uid: string,
  patch: UserRoleUpdateInput,
  accessToken?: string,
): Promise<DbUser | null> {
  const supabase = getSupabaseClient(accessToken);
  if (!supabase) {
    return fallbackUpdateUserProfile(uid, patch);
  }

  try {
    const updateSet: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (patch.displayName !== undefined) updateSet.display_name = patch.displayName;
    if (patch.role === 'patient' || patch.role === 'asha') updateSet.role = patch.role;
    if (patch.linkedPatientId !== undefined) updateSet.linked_patient_id = patch.linkedPatientId;
    if (patch.ashaId !== undefined) updateSet.asha_id = patch.ashaId;
    if (patch.workerId !== undefined) updateSet.worker_id = patch.workerId;
    if (patch.phone !== undefined) updateSet.phone = patch.phone;

    const { data, error } = await supabase
      .from('users')
      .update(updateSet)
      .eq('uid', uid)
      .select('*')
      .maybeSingle<SupabaseUserRow>();

    if (error) {
      warnSupabaseFallbackOnce('users', error);
      return fallbackUpdateUserProfile(uid, patch);
    }

    return data ? mapSupabaseUser(data) : fallbackUpdateUserProfile(uid, patch);
  } catch (error) {
    warnSupabaseFallbackOnce('users', error);
    return fallbackUpdateUserProfile(uid, patch);
  }
}
