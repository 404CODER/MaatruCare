import fs from 'node:fs';
import path from 'node:path';
import type { DbStoredExplanation, DbStoredMeasurements } from './schema.ts';

export interface FallbackUserRow {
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

export interface FallbackPortalStateRow {
  id: number;
  userId: number;
  ownerUid: string;
  stateJson: Record<string, unknown>;
  updatedAt: string;
}

export interface FallbackPregnancyProfileRow {
  id: number;
  userId: number;
  ownerUid: string;
  patientId: string;
  motherName: string;
  gestationalWeeks: number;
  gestationalDays: number;
  dueDate: string;
  updatedAt: string;
}

export interface FallbackUltrasoundReportRow {
  id: string;
  userId: number;
  ownerUid: string;
  patientId: string;
  reportName: string;
  originalFileName: string;
  storedFileName: string;
  mimeType: string;
  fileSizeBytes: number;
  uploadDate: string;
  measurements: DbStoredMeasurements;
  aiExplanation: DbStoredExplanation | null;
  createdAt: string;
}

export interface StoredAppointmentRecord {
  id: string;
  ownerUid: string;
  patientId: string;
  patientName: string | null;
  doctorId: string | null;
  doctorName: string | null;
  hospitalName: string | null;
  appointmentType: string;
  appointmentDate: string;
  appointmentTime: string;
  status: string;
  notes: string | null;
  reminderEnabled: boolean;
  synced: boolean;
  payload: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface StoredFormSubmissionRecord {
  id: string;
  ownerUid: string;
  formType: string;
  patientId: string | null;
  patientName: string | null;
  submittedByEmail: string | null;
  submittedByRole: string;
  summary: string | null;
  payload: Record<string, unknown>;
  createdAt: string;
}

export interface StoredEmergencyContactRecord {
  id: string;
  userId: string;
  contactName: string;
  relationship: string;
  mobileNumber: string;
  email: string | null;
  contactCategory: string;
  isPrimary: boolean;
  isTrusted: boolean;
  notifyOnSos: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StoredEmergencySessionRecord {
  id: string;
  userId: string;
  status: 'active' | 'ended';
  emergencyCategory: string | null;
  activatedAt: string;
  endedAt: string | null;
  locationSharingEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StoredEmergencyLocationRecord {
  id: string;
  emergencySessionId: string;
  userId: string;
  latitude: number;
  longitude: number;
  accuracy: number;
  capturedAt: string;
  createdAt: string;
}

export interface StoredEmergencyNotificationRecord {
  id: string;
  emergencySessionId: string;
  userId: string;
  contactId: string | null;
  recipientName: string | null;
  recipientMobile: string | null;
  deliveryChannel: string;
  notificationStatus: string;
  messagePreview: string | null;
  sentAt: string | null;
  deliveryConfirmedAt: string | null;
  createdAt: string;
}

interface LocalFallbackDb {
  nextUserId: number;
  nextStateId: number;
  nextProfileId: number;
  users: FallbackUserRow[];
  portalStates: FallbackPortalStateRow[];
  pregnancyProfiles: FallbackPregnancyProfileRow[];
  ultrasoundReports: FallbackUltrasoundReportRow[];
  appointments: StoredAppointmentRecord[];
  formSubmissions: StoredFormSubmissionRecord[];
  emergencyContacts: StoredEmergencyContactRecord[];
  emergencySessions: StoredEmergencySessionRecord[];
  emergencyLocations: StoredEmergencyLocationRecord[];
  emergencyNotifications: StoredEmergencyNotificationRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.resolve(DATA_DIR, 'local-fallback-db.json');

function createEmptyDb(): LocalFallbackDb {
  return {
    nextUserId: 1,
    nextStateId: 1,
    nextProfileId: 1,
    users: [],
    portalStates: [],
    pregnancyProfiles: [],
    ultrasoundReports: [],
    appointments: [],
    formSubmissions: [],
    emergencyContacts: [],
    emergencySessions: [],
    emergencyLocations: [],
    emergencyNotifications: [],
  };
}

let cachedDb: LocalFallbackDb | null = null;

export function readFallbackDb(): LocalFallbackDb {
  if (cachedDb) return cachedDb;
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<LocalFallbackDb>;
      cachedDb = {
        ...createEmptyDb(),
        ...parsed,
        users: Array.isArray(parsed.users) ? parsed.users : [],
        portalStates: Array.isArray(parsed.portalStates) ? parsed.portalStates : [],
        pregnancyProfiles: Array.isArray(parsed.pregnancyProfiles) ? parsed.pregnancyProfiles : [],
        ultrasoundReports: Array.isArray(parsed.ultrasoundReports) ? parsed.ultrasoundReports : [],
        appointments: Array.isArray(parsed.appointments) ? parsed.appointments : [],
        formSubmissions: Array.isArray(parsed.formSubmissions) ? parsed.formSubmissions : [],
        emergencyContacts: Array.isArray(parsed.emergencyContacts) ? parsed.emergencyContacts : [],
        emergencySessions: Array.isArray(parsed.emergencySessions) ? parsed.emergencySessions : [],
        emergencyLocations: Array.isArray(parsed.emergencyLocations) ? parsed.emergencyLocations : [],
        emergencyNotifications: Array.isArray(parsed.emergencyNotifications) ? parsed.emergencyNotifications : [],
      };
      return cachedDb;
    }
  } catch {
    // start clean if file is corrupt
  }
  cachedDb = createEmptyDb();
  return cachedDb;
}

export function writeFallbackDb(db: LocalFallbackDb): void {
  cachedDb = db;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
  } catch (err) {
    console.error('Warning: unable to write local fallback store:', err);
  }
}
