import fs from 'node:fs';
import path from 'node:path';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { readFallbackDb, writeFallbackDb } from './localFallback.ts';

interface SupabaseConfigFile {
  projectId?: string;
  url?: string;
  publishableKey?: string;
}

interface ResolvedSupabaseConfig {
  projectId: string | null;
  url: string | null;
  apiKey: string | null;
  keyKind: 'service_role' | 'publishable' | 'missing';
}

function loadSupabaseConfigFile(): SupabaseConfigFile {
  try {
    const configPath = path.resolve(process.cwd(), 'supabase-config.json');
    if (fs.existsSync(configPath)) {
      const raw = fs.readFileSync(configPath, 'utf8');
      return JSON.parse(raw) as SupabaseConfigFile;
    }
  } catch {
    // ignore invalid or missing config file
  }
  return {};
}

function normalizeSupabaseUrl(raw?: string | null): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed.replace(/\/+$/, '');
  }
  if (/^[a-z0-9-]+$/i.test(trimmed)) {
    return `https://${trimmed}.supabase.co`;
  }
  return `https://${trimmed.replace(/^\/+|\/+$/g, '')}`;
}

export function resolveSupabaseConfig(): ResolvedSupabaseConfig {
  const fileCfg = loadSupabaseConfigFile();
  const envUrl = normalizeSupabaseUrl(process.env.SUPABASE_URL);
  const fileUrl = normalizeSupabaseUrl(fileCfg.url || fileCfg.projectId);
  const url = envUrl || fileUrl;

  const envServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const envGenericKey = process.env.SUPABASE_KEY?.trim();
  const envPublishableKey =
    process.env.SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.SUPABASE_ANON_KEY?.trim();

  let apiKey: string | null = null;
  let keyKind: ResolvedSupabaseConfig['keyKind'] = 'missing';

  if (envServiceKey) {
    apiKey = envServiceKey;
    keyKind = 'service_role';
  } else if (envGenericKey) {
    apiKey = envGenericKey;
    keyKind = envGenericKey.startsWith('sb_publishable_') ? 'publishable' : 'service_role';
  } else if (envPublishableKey) {
    apiKey = envPublishableKey;
    keyKind = 'publishable';
  } else if (fileCfg.publishableKey?.trim()) {
    apiKey = fileCfg.publishableKey.trim();
    keyKind = 'publishable';
  }

  let projectId = fileCfg.projectId?.trim() || null;
  if (!projectId && url) {
    try {
      const host = new URL(url).hostname;
      projectId = host.split('.')[0] || null;
    } catch {
      projectId = null;
    }
  }

  return { projectId, url, apiKey, keyKind };
}

export function getSupabasePublicStoragePrefix(bucketName: string): string | null {
  const cfg = resolveSupabaseConfig();
  if (!cfg.url) return null;
  const safeBucket = bucketName.replace(/^\/+|\/+$/g, '');
  return `${cfg.url}/storage/v1/object/public/${safeBucket}/`;
}

export function isSupabasePublicStorageUrl(rawUrl: string, bucketName: string): boolean {
  const prefix = getSupabasePublicStoragePrefix(bucketName);
  if (!prefix) return false;
  const trimmed = rawUrl.trim();
  if (
    trimmed.includes('..') ||
    trimmed.includes('\\') ||
    /%2e%2e/i.test(trimmed) ||
    /%5c/i.test(trimmed)
  ) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return false;
    const expected = new URL(prefix);
    if (parsed.origin !== expected.origin) return false;
    if (!parsed.pathname.startsWith(expected.pathname)) return false;
    const decodedPath = decodeURIComponent(parsed.pathname);
    if (decodedPath.includes('..') || decodedPath.includes('\\')) return false;
    const relative = parsed.pathname.slice(expected.pathname.length);
    return relative.length > 0 && !relative.startsWith('/');
  } catch {
    return false;
  }
}

export function logSupabaseStartupDiagnostics(): void {
  const cfg = resolveSupabaseConfig();

  if (!cfg.url || !cfg.apiKey) {
    console.error(
      '[Supabase] Configuration error: URL or publishable key is missing. Set SUPABASE_URL/SUPABASE_PUBLISHABLE_KEY (and VITE_SUPABASE_URL/VITE_SUPABASE_PUBLISHABLE_KEY) or configure supabase-config.json.',
    );
    return;
  }

  console.log(
    `[Supabase] Connected configuration: project=${cfg.projectId ?? 'unknown'}, url=${cfg.url}, keyKind=${cfg.keyKind} (${
      cfg.keyKind === 'publishable'
        ? 'zero-service-role mode: enforcing RLS with authenticated user JWTs'
        : 'server elevated key mode'
    }).`,
  );
}

declare global {
  var _supabaseClient: SupabaseClient | undefined;
}

export function getSupabaseClient(accessToken?: string): SupabaseClient | null {
  const cfg = resolveSupabaseConfig();
  if (!cfg.url || !cfg.apiKey) {
    return null;
  }

  if (cfg.keyKind === 'publishable' && accessToken) {
    return createClient(cfg.url, cfg.apiKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      global: {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    });
  }

  if (global._supabaseClient) {
    return global._supabaseClient;
  }

  global._supabaseClient = createClient(cfg.url, cfg.apiKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  return global._supabaseClient;
}

const loggedWarnings = new Set<string>();

export function classifySupabaseError(error: unknown): {
  code: string;
  message: string;
  rlsBlocked: boolean;
  tableMissing: boolean;
} {
  const errObj = error as { code?: string; message?: string } | null;
  const code = String(errObj?.code ?? 'unknown');
  const message = String(
    errObj?.message ?? (error instanceof Error ? error.message : 'Supabase write failed'),
  );
  const lower = message.toLowerCase();
  const rlsBlocked =
    code === '42501' ||
    lower.includes('row-level security') ||
    lower.includes('permission denied');
  const tableMissing =
    code === 'PGRST205' ||
    code === '42P01' ||
    lower.includes('could not find the table') ||
    lower.includes('schema cache');

  return { code, message, rlsBlocked, tableMissing };
}

export function isSupabaseSchemaMissingOrBlocked(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const classified = classifySupabaseError(error);
  return (
    classified.rlsBlocked ||
    classified.tableMissing ||
    classified.code === 'PGRST204' ||
    classified.code === '42703'
  );
}

export function warnSupabaseFallbackOnce(scope: string, error: unknown): void {
  const { code, message, rlsBlocked } = classifySupabaseError(error);
  const key = `${scope}:${code}`;
  if (loggedWarnings.has(key)) return;
  loggedWarnings.add(key);

  if (rlsBlocked) {
    console.warn(
      `[Supabase] Row-Level Security (RLS) blocked writes on "${scope}" (${code}: ${message}). ` +
        `Run the RLS policy SQL in supabase/schema.sql (or add SUPABASE_SERVICE_ROLE_KEY in Secrets). Buffered locally until unlocked.`,
    );
    return;
  }

  console.warn(
    `[Supabase] Falling back to local store for "${scope}" (${code}: ${message}).`,
  );
}

export function warnMissingTableOnce(tableName: string, error: unknown): void {
  warnSupabaseFallbackOnce(tableName, error);
}

const REQUIRED_TABLES = [
  'users',
  'portal_states',
  'pregnancy_profiles',
  'ultrasound_reports',
  'appointments',
  'form_submissions',
] as const;

export async function flushLocalFallbackToSupabase(
  accessToken?: string,
  scopeUid?: string,
): Promise<{
  syncedUsers: number;
  syncedStates: number;
  syncedProfiles: number;
  syncedReports: number;
  syncedAppointments: number;
  syncedForms: number;
  rlsBlocked: boolean;
}> {
  const result = {
    syncedUsers: 0,
    syncedStates: 0,
    syncedProfiles: 0,
    syncedReports: 0,
    syncedAppointments: 0,
    syncedForms: 0,
    rlsBlocked: false,
  };

  const cfg = resolveSupabaseConfig();
  const client = getSupabaseClient(accessToken);
  if (!client) return result;

  const onlyUid = cfg.keyKind === 'publishable' && scopeUid ? scopeUid : null;
  const fb = readFallbackDb();
  const hasAny =
    fb.users.length > 0 ||
    fb.portalStates.length > 0 ||
    fb.pregnancyProfiles.length > 0 ||
    fb.ultrasoundReports.length > 0 ||
    fb.appointments.length > 0 ||
    fb.formSubmissions.length > 0;

  if (!hasAny) return result;

  const uidToRemoteUserId = new Map<string, number>();
  const localIdToRemoteUserId = new Map<number, number>();
  const flushedUserUids = new Set<string>();
  const flushedStateOwners = new Set<string>();
  const flushedProfileKeys = new Set<string>();
  const flushedReportIds = new Set<string>();
  const flushedAppointmentIds = new Set<string>();
  const flushedFormIds = new Set<string>();

  for (const u of fb.users) {
    if (onlyUid && u.uid !== onlyUid) continue;
    const { data, error } = await client
      .from('users')
      .upsert(
        {
          uid: u.uid,
          email: u.email,
          display_name: u.displayName,
          role: u.role,
          linked_patient_id: u.linkedPatientId,
          asha_id: u.ashaId,
          worker_id: u.workerId,
          phone: u.phone,
          updated_at: u.updatedAt,
        },
        { onConflict: 'uid' },
      )
      .select('id, uid')
      .single<{ id: number; uid: string }>();

    if (error) {
      if (classifySupabaseError(error).rlsBlocked) {
        result.rlsBlocked = true;
      }
      warnSupabaseFallbackOnce('users', error);
      continue;
    }

    uidToRemoteUserId.set(data.uid, Number(data.id));
    localIdToRemoteUserId.set(u.id, Number(data.id));
    flushedUserUids.add(u.uid);
    result.syncedUsers++;
  }

  for (const s of fb.portalStates) {
    if (onlyUid && s.ownerUid !== onlyUid) continue;
    let remoteUserId =
      uidToRemoteUserId.get(s.ownerUid) ?? localIdToRemoteUserId.get(s.userId);
    if (!remoteUserId) {
      const { data: userRow } = await client
        .from('users')
        .select('id')
        .eq('uid', s.ownerUid)
        .maybeSingle<{ id: number }>();
      if (userRow?.id) {
        remoteUserId = Number(userRow.id);
      }
    }
    if (!remoteUserId) continue;

    const { error } = await client.from('portal_states').upsert(
      {
        user_id: remoteUserId,
        owner_uid: s.ownerUid,
        state_json: s.stateJson,
        updated_at: s.updatedAt,
      },
      { onConflict: 'owner_uid' },
    );
    if (error) {
      if (classifySupabaseError(error).rlsBlocked) result.rlsBlocked = true;
      warnSupabaseFallbackOnce('portal_states', error);
      continue;
    }
    flushedStateOwners.add(s.ownerUid);
    result.syncedStates++;
  }

  for (const p of fb.pregnancyProfiles) {
    if (onlyUid && p.ownerUid !== onlyUid) continue;
    let remoteUserId =
      uidToRemoteUserId.get(p.ownerUid) ?? localIdToRemoteUserId.get(p.userId);
    if (!remoteUserId) {
      const { data: userRow } = await client
        .from('users')
        .select('id')
        .eq('uid', p.ownerUid)
        .maybeSingle<{ id: number }>();
      if (userRow?.id) {
        remoteUserId = Number(userRow.id);
      }
    }
    if (!remoteUserId) continue;

    const { error } = await client.from('pregnancy_profiles').upsert(
      {
        user_id: remoteUserId,
        owner_uid: p.ownerUid,
        patient_id: p.patientId,
        mother_name: p.motherName,
        gestational_weeks: p.gestationalWeeks,
        gestational_days: p.gestationalDays,
        due_date: p.dueDate,
        updated_at: p.updatedAt,
      },
      { onConflict: 'user_id,patient_id' },
    );
    if (error) {
      if (classifySupabaseError(error).rlsBlocked) result.rlsBlocked = true;
      warnSupabaseFallbackOnce('pregnancy_profiles', error);
      continue;
    }
    flushedProfileKeys.add(`${p.ownerUid}:${p.patientId}`);
    result.syncedProfiles++;
  }

  for (const r of fb.ultrasoundReports) {
    if (onlyUid && r.ownerUid !== onlyUid) continue;
    let remoteUserId =
      uidToRemoteUserId.get(r.ownerUid) ?? localIdToRemoteUserId.get(r.userId);
    if (!remoteUserId) {
      const { data: userRow } = await client
        .from('users')
        .select('id')
        .eq('uid', r.ownerUid)
        .maybeSingle<{ id: number }>();
      if (userRow?.id) {
        remoteUserId = Number(userRow.id);
      }
    }
    if (!remoteUserId) continue;

    const { error } = await client.from('ultrasound_reports').upsert(
      {
        id: r.id,
        user_id: remoteUserId,
        owner_uid: r.ownerUid,
        patient_id: r.patientId,
        report_name: r.reportName,
        original_file_name: r.originalFileName,
        stored_file_name: r.storedFileName,
        mime_type: r.mimeType,
        file_size_bytes: r.fileSizeBytes,
        upload_date: r.uploadDate,
        measurements: r.measurements,
        ai_explanation: r.aiExplanation,
      },
      { onConflict: 'id' },
    );
    if (error) {
      if (classifySupabaseError(error).rlsBlocked) result.rlsBlocked = true;
      warnSupabaseFallbackOnce('ultrasound_reports', error);
      continue;
    }
    flushedReportIds.add(r.id);
    result.syncedReports++;
  }

  for (const a of fb.appointments) {
    if (onlyUid && a.ownerUid !== onlyUid) continue;
    const { error } = await client.from('appointments').upsert(
      {
        id: a.id,
        owner_uid: a.ownerUid,
        patient_id: a.patientId,
        patient_name: a.patientName,
        doctor_id: a.doctorId,
        doctor_name: a.doctorName,
        hospital_name: a.hospitalName,
        appointment_type: a.appointmentType,
        appointment_date: a.appointmentDate,
        appointment_time: a.appointmentTime,
        status: a.status,
        notes: a.notes,
        reminder_enabled: a.reminderEnabled,
        synced: true,
        payload: { ...a.payload, synced: true },
        updated_at: a.updatedAt,
      },
      { onConflict: 'id' },
    );
    if (error) {
      if (classifySupabaseError(error).rlsBlocked) result.rlsBlocked = true;
      warnSupabaseFallbackOnce('appointments', error);
      continue;
    }
    flushedAppointmentIds.add(a.id);
    result.syncedAppointments++;
  }

  for (const f of fb.formSubmissions) {
    if (onlyUid && f.ownerUid !== onlyUid) continue;
    const { error } = await client.from('form_submissions').upsert(
      {
        id: f.id,
        owner_uid: f.ownerUid,
        form_type: f.formType,
        patient_id: f.patientId,
        patient_name: f.patientName,
        submitted_by_email: f.submittedByEmail,
        submitted_by_role: f.submittedByRole,
        summary: f.summary,
        payload: f.payload,
      },
      { onConflict: 'id' },
    );
    if (error) {
      if (classifySupabaseError(error).rlsBlocked) result.rlsBlocked = true;
      warnSupabaseFallbackOnce('form_submissions', error);
      continue;
    }
    flushedFormIds.add(f.id);
    result.syncedForms++;
  }

  const totalSynced =
    result.syncedUsers +
    result.syncedStates +
    result.syncedProfiles +
    result.syncedReports +
    result.syncedAppointments +
    result.syncedForms;

  if (totalSynced > 0) {
    writeFallbackDb({
      ...fb,
      nextUserId: fb.nextUserId,
      nextStateId: fb.nextStateId,
      nextProfileId: fb.nextProfileId,
      users: fb.users.filter((u) => !flushedUserUids.has(u.uid)),
      portalStates: fb.portalStates.filter((s) => !flushedStateOwners.has(s.ownerUid)),
      pregnancyProfiles: fb.pregnancyProfiles.filter(
        (p) => !flushedProfileKeys.has(`${p.ownerUid}:${p.patientId}`),
      ),
      ultrasoundReports: fb.ultrasoundReports.filter((r) => !flushedReportIds.has(r.id)),
      appointments: fb.appointments.filter((a) => !flushedAppointmentIds.has(a.id)),
      formSubmissions: fb.formSubmissions.filter((f) => !flushedFormIds.has(f.id)),
    });
    console.log('[Supabase] Backfilled buffered local records to Supabase:', result);
  }

  return result;
}

export async function checkSupabaseHealth(
  accessToken?: string,
  probeUid?: string,
): Promise<{
  configured: boolean;
  projectId: string | null;
  connected: boolean;
  writesPermitted: boolean;
  rlsBlocked: boolean;
  readyTables: string[];
  missingTables: string[];
  pendingLocalRecords: number;
  lastError: string | null;
}> {
  const cfg = resolveSupabaseConfig();
  const client = getSupabaseClient(accessToken);
  const fb = readFallbackDb();
  const pendingLocalRecords =
    fb.appointments.length + fb.formSubmissions.length + fb.ultrasoundReports.length;

  if (!client) {
    return {
      configured: false,
      projectId: cfg.projectId,
      connected: false,
      writesPermitted: false,
      rlsBlocked: false,
      readyTables: [],
      missingTables: [...REQUIRED_TABLES],
      pendingLocalRecords,
      lastError: 'Supabase URL or API key is not configured.',
    };
  }

  const readyTables: string[] = [];
  const missingTables: string[] = [];

  await Promise.all(
    REQUIRED_TABLES.map(async (table) => {
      const { error } = await client
        .from(table)
        .select('*', { head: true, count: 'exact' })
        .limit(1);
      if (!error) {
        readyTables.push(table);
      } else {
        missingTables.push(table);
      }
    }),
  );

  let writesPermitted = false;
  let rlsBlocked = false;
  let lastError: string | null = null;

  if (readyTables.includes('form_submissions')) {
    const effectiveOwnerUid = probeUid || '__probe__';
    const probeId = `__mhc_write_probe_${effectiveOwnerUid}__`;
    const { error: writeErr } = await client
      .from('form_submissions')
      .upsert(
        {
          id: probeId,
          owner_uid: effectiveOwnerUid,
          form_type: 'health_probe',
          submitted_by_role: 'system',
          summary: 'Write check',
          payload: {},
        },
        { onConflict: 'id' },
      );

    if (!writeErr) {
      writesPermitted = true;
      await client.from('form_submissions').delete().eq('id', probeId);
    } else {
      const classified = classifySupabaseError(writeErr);
      rlsBlocked = classified.rlsBlocked;
      lastError = `${classified.code}: ${classified.message}`;
    }
  } else if (missingTables.length > 0) {
    lastError = `Missing tables in Supabase: ${missingTables.join(', ')}`;
  }

  return {
    configured: true,
    projectId: cfg.projectId,
    connected: readyTables.length === REQUIRED_TABLES.length && writesPermitted,
    writesPermitted,
    rlsBlocked,
    readyTables,
    missingTables,
    pendingLocalRecords,
    lastError,
  };
}
