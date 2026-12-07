import express, { type Response, type Router } from 'express';
import {
  createEmergencyContact,
  createEmergencySession,
  deleteEmergencyContact,
  getActiveEmergencySession,
  getEmergencySessionById,
  listEmergencyContacts,
  listEmergencyLocations,
  listEmergencyNotifications,
  listEmergencySessions,
  recordEmergencyLocation,
  recordEmergencyNotifications,
  updateEmergencyContact,
  updateEmergencySession,
} from '../db/emergencyRepo.ts';
import { requireAuth, type AuthRequest } from '../middleware/auth.ts';

const VALID_RELATIONSHIPS = new Set([
  'Husband / Partner',
  'Mother / Father',
  'Family Member',
  'Friend',
  'Assigned ASHA Worker',
  'Healthcare Professional',
  'Other',
]);

const VALID_CATEGORIES = new Set([
  'Family',
  'ASHA Worker',
  'Healthcare',
  'Friend',
  'Other',
]);

const VALID_CHANNELS = new Set([
  'whatsapp',
  'sms',
  'native_share',
  'copy_link',
  'sms_provider',
]);

const VALID_STATUSES = new Set([
  'prepared',
  'shared',
  'sent',
  'delivery_confirmed',
  'failed',
]);

function normalizeAndValidatePhone(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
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
  // International E.164 format (+ followed by 7 to 15 digits, country code starting 1-9)
  if (/^\+[1-9]\d{6,14}$/.test(cleaned)) {
    return cleaned;
  }
  // General / demo 10-to-15 digit phone number (e.g. 112233445566)
  if (/^\d{10,15}$/.test(cleaned)) {
    return cleaned;
  }
  return null;
}

function validateOptionalEmail(raw: unknown): { valid: boolean; value: string | null } {
  if (raw === null || raw === undefined || raw === '') {
    return { valid: true, value: null };
  }
  if (typeof raw !== 'string') return { valid: false, value: null };
  const trimmed = raw.trim();
  if (!trimmed) return { valid: true, value: null };
  if (trimmed.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return { valid: false, value: null };
  }
  return { valid: true, value: trimmed };
}

function sanitizeString(raw: unknown, maxLen: number): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLen);
}

function isSmsProviderConfigured(): boolean {
  const url = process.env.EMERGENCY_SMS_PROVIDER_URL?.trim();
  const key = process.env.EMERGENCY_SMS_API_KEY?.trim();
  return Boolean(url && key);
}

export function createEmergencyRouter(): Router {
  const router = express.Router();

  // All emergency endpoints strictly require authenticated user session
  router.use(requireAuth);

  // GET /api/emergency/sms-status — Report whether automated SMS provider is configured
  router.get('/sms-status', (_req: AuthRequest, res: Response) => {
    res.json({
      automatedSmsConfigured: isSmsProviderConfigured(),
      providerNote: isSmsProviderConfigured()
        ? 'External SMS gateway endpoint is configured.'
        : 'No external SMS gateway is configured. Alerts are shared via WhatsApp, device SMS app, Web Share, or clipboard.',
    });
  });

  // -------------------------------------------------------------------------
  // Trusted Emergency Contacts
  // -------------------------------------------------------------------------

  router.get('/contacts', async (req: AuthRequest, res: Response) => {
    try {
      const uid = req.user!.uid;
      const contacts = await listEmergencyContacts(uid, req.accessToken);
      res.json(contacts);
    } catch (err) {
      console.error('Failed to list emergency contacts:', err);
      res.status(500).json({ error: 'Unable to load emergency contacts.' });
    }
  });

  router.post('/contacts', async (req: AuthRequest, res: Response) => {
    try {
      const uid = req.user!.uid;
      const body = (req.body ?? {}) as Record<string, unknown>;

      const contactName = sanitizeString(body.contactName, 100);
      if (!contactName) {
        res.status(400).json({ error: 'Contact name is required.' });
        return;
      }

      const relationship =
        typeof body.relationship === 'string' && VALID_RELATIONSHIPS.has(body.relationship)
          ? body.relationship
          : 'Family Member';

      const mobileNumber = normalizeAndValidatePhone(body.mobileNumber);
      if (!mobileNumber) {
        res.status(400).json({
          error: 'Please enter a valid 10-digit Indian mobile number or international number starting with +.',
        });
        return;
      }

      const emailCheck = validateOptionalEmail(body.email);
      if (!emailCheck.valid) {
        res.status(400).json({ error: 'Please enter a valid email address or leave it blank.' });
        return;
      }

      const contactCategory =
        typeof body.contactCategory === 'string' && VALID_CATEGORIES.has(body.contactCategory)
          ? body.contactCategory
          : 'Family';

      const created = await createEmergencyContact({
        ownerUid: uid,
        contactName,
        relationship,
        mobileNumber,
        email: emailCheck.value,
        contactCategory,
        isPrimary: Boolean(body.isPrimary),
        isTrusted: body.isTrusted !== false,
        notifyOnSos: body.notifyOnSos !== false,
        accessToken: req.accessToken,
      });

      res.status(201).json(created);
    } catch (err) {
      console.error('Failed to create emergency contact:', err);
      res.status(500).json({ error: 'Unable to save emergency contact.' });
    }
  });

  router.put('/contacts/:id', async (req: AuthRequest, res: Response) => {
    try {
      const uid = req.user!.uid;
      const id = sanitizeString(req.params.id, 120);
      if (!id) {
        res.status(400).json({ error: 'Valid contact ID is required.' });
        return;
      }

      const body = (req.body ?? {}) as Record<string, unknown>;
      const patch: Parameters<typeof updateEmergencyContact>[0] = {
        id,
        ownerUid: uid,
        accessToken: req.accessToken,
      };

      if (body.contactName !== undefined) {
        const contactName = sanitizeString(body.contactName, 100);
        if (!contactName) {
          res.status(400).json({ error: 'Contact name cannot be empty.' });
          return;
        }
        patch.contactName = contactName;
      }

      if (body.relationship !== undefined) {
        if (typeof body.relationship !== 'string' || !VALID_RELATIONSHIPS.has(body.relationship)) {
          res.status(400).json({ error: 'Invalid relationship value.' });
          return;
        }
        patch.relationship = body.relationship;
      }

      if (body.mobileNumber !== undefined) {
        const mobileNumber = normalizeAndValidatePhone(body.mobileNumber);
        if (!mobileNumber) {
          res.status(400).json({
            error: 'Please enter a valid 10-digit Indian mobile number or international number starting with +.',
          });
          return;
        }
        patch.mobileNumber = mobileNumber;
      }

      if (body.email !== undefined) {
        const emailCheck = validateOptionalEmail(body.email);
        if (!emailCheck.valid) {
          res.status(400).json({ error: 'Please enter a valid email address or leave it blank.' });
          return;
        }
        patch.email = emailCheck.value;
      }

      if (body.contactCategory !== undefined) {
        if (typeof body.contactCategory !== 'string' || !VALID_CATEGORIES.has(body.contactCategory)) {
          res.status(400).json({ error: 'Invalid contact category.' });
          return;
        }
        patch.contactCategory = body.contactCategory;
      }

      if (body.isPrimary !== undefined) patch.isPrimary = Boolean(body.isPrimary);
      if (body.isTrusted !== undefined) patch.isTrusted = Boolean(body.isTrusted);
      if (body.notifyOnSos !== undefined) patch.notifyOnSos = Boolean(body.notifyOnSos);

      const updated = await updateEmergencyContact(patch);
      if (!updated) {
        res.status(404).json({ error: 'Emergency contact not found.' });
        return;
      }

      res.json(updated);
    } catch (err) {
      console.error('Failed to update emergency contact:', err);
      res.status(500).json({ error: 'Unable to update emergency contact.' });
    }
  });

  router.delete('/contacts/:id', async (req: AuthRequest, res: Response) => {
    try {
      const uid = req.user!.uid;
      const id = sanitizeString(req.params.id, 120);
      if (!id) {
        res.status(400).json({ error: 'Valid contact ID is required.' });
        return;
      }

      const deleted = await deleteEmergencyContact(id, uid, req.accessToken);
      if (!deleted) {
        res.status(404).json({ error: 'Emergency contact not found.' });
        return;
      }

      res.json({ deleted: true, id });
    } catch (err) {
      console.error('Failed to delete emergency contact:', err);
      res.status(500).json({ error: 'Unable to remove emergency contact.' });
    }
  });

  // -------------------------------------------------------------------------
  // Emergency Sessions
  // -------------------------------------------------------------------------

  router.get('/sessions/active', async (req: AuthRequest, res: Response) => {
    try {
      const uid = req.user!.uid;
      const session = await getActiveEmergencySession(uid, req.accessToken);
      if (!session) {
        res.json({ session: null, locations: [], notifications: [] });
        return;
      }
      const [locations, notifications] = await Promise.all([
        listEmergencyLocations(session.id, uid, 25, req.accessToken),
        listEmergencyNotifications(session.id, uid, req.accessToken),
      ]);
      res.json({
        session,
        locations: locations ?? [],
        notifications: notifications ?? [],
      });
    } catch (err) {
      console.error('Failed to fetch active emergency session:', err);
      res.status(500).json({ error: 'Unable to check active emergency session.' });
    }
  });

  router.get('/sessions', async (req: AuthRequest, res: Response) => {
    try {
      const uid = req.user!.uid;
      const sessions = await listEmergencySessions(uid, 20, req.accessToken);
      res.json(sessions);
    } catch (err) {
      console.error('Failed to list emergency sessions:', err);
      res.status(500).json({ error: 'Unable to load emergency session history.' });
    }
  });

  router.post('/sessions', async (req: AuthRequest, res: Response) => {
    try {
      const uid = req.user!.uid;
      const body = (req.body ?? {}) as Record<string, unknown>;
      const emergencyCategory = sanitizeString(body.emergencyCategory, 80);

      const created = await createEmergencySession({
        ownerUid: uid,
        emergencyCategory,
        accessToken: req.accessToken,
      });

      res.status(201).json(created);
    } catch (err) {
      console.error('Failed to activate emergency session:', err);
      res.status(500).json({ error: 'Unable to create emergency session.' });
    }
  });

  router.put('/sessions/:id', async (req: AuthRequest, res: Response) => {
    try {
      const uid = req.user!.uid;
      const id = sanitizeString(req.params.id, 120);
      if (!id) {
        res.status(400).json({ error: 'Valid emergency session ID is required.' });
        return;
      }

      const body = (req.body ?? {}) as Record<string, unknown>;
      const status =
        body.status === 'ended' ? 'ended' : body.status === 'active' ? 'active' : undefined;
      const emergencyCategory =
        body.emergencyCategory === null
          ? null
          : body.emergencyCategory !== undefined
            ? sanitizeString(body.emergencyCategory, 80)
            : undefined;
      const locationSharingEnabled =
        body.locationSharingEnabled !== undefined
          ? Boolean(body.locationSharingEnabled)
          : undefined;

      const updated = await updateEmergencySession({
        id,
        ownerUid: uid,
        status,
        emergencyCategory,
        locationSharingEnabled,
        accessToken: req.accessToken,
      });

      if (!updated) {
        res.status(404).json({ error: 'Emergency session not found.' });
        return;
      }

      res.json(updated);
    } catch (err) {
      console.error('Failed to update emergency session:', err);
      res.status(500).json({ error: 'Unable to update emergency session.' });
    }
  });

  // -------------------------------------------------------------------------
  // Emergency Locations (strictly owned via session)
  // -------------------------------------------------------------------------

  router.get('/sessions/:id/locations', async (req: AuthRequest, res: Response) => {
    try {
      const uid = req.user!.uid;
      const sessionId = sanitizeString(req.params.id, 120);
      if (!sessionId) {
        res.status(400).json({ error: 'Valid emergency session ID is required.' });
        return;
      }

      const locations = await listEmergencyLocations(sessionId, uid, 25, req.accessToken);
      if (locations === null) {
        res.status(404).json({ error: 'Emergency session not found.' });
        return;
      }

      res.json(locations);
    } catch (err) {
      console.error('Failed to load emergency locations:', err);
      res.status(500).json({ error: 'Unable to load session locations.' });
    }
  });

  router.post('/sessions/:id/locations', async (req: AuthRequest, res: Response) => {
    try {
      const uid = req.user!.uid;
      const sessionId = sanitizeString(req.params.id, 120);
      if (!sessionId) {
        res.status(400).json({ error: 'Valid emergency session ID is required.' });
        return;
      }

      const body = (req.body ?? {}) as Record<string, unknown>;
      const latitude = Number(body.latitude);
      const longitude = Number(body.longitude);
      const accuracy = Number(body.accuracy);

      if (
        !Number.isFinite(latitude) ||
        latitude < -90 ||
        latitude > 90 ||
        !Number.isFinite(longitude) ||
        longitude < -180 ||
        longitude > 180
      ) {
        res.status(400).json({ error: 'Valid GPS latitude and longitude are required.' });
        return;
      }

      if (!Number.isFinite(accuracy) || accuracy < 0 || accuracy > 500000) {
        res.status(400).json({ error: 'Valid location accuracy in metres is required.' });
        return;
      }

      const rawCaptured = typeof body.capturedAt === 'string' ? body.capturedAt : '';
      const parsedTime = rawCaptured ? Date.parse(rawCaptured) : NaN;
      const capturedAt = Number.isFinite(parsedTime)
        ? new Date(parsedTime).toISOString()
        : new Date().toISOString();

      const recorded = await recordEmergencyLocation({
        sessionId,
        ownerUid: uid,
        latitude: Number(latitude.toFixed(7)),
        longitude: Number(longitude.toFixed(7)),
        accuracy: Math.round(accuracy),
        capturedAt,
        accessToken: req.accessToken,
      });

      if (!recorded) {
        res.status(404).json({ error: 'Emergency session not found.' });
        return;
      }

      res.status(201).json(recorded);
    } catch (err) {
      console.error('Failed to record emergency location:', err);
      res.status(500).json({ error: 'Unable to record emergency location.' });
    }
  });

  // -------------------------------------------------------------------------
  // Emergency Notifications (strictly owned via session)
  // -------------------------------------------------------------------------

  router.get('/sessions/:id/notifications', async (req: AuthRequest, res: Response) => {
    try {
      const uid = req.user!.uid;
      const sessionId = sanitizeString(req.params.id, 120);
      if (!sessionId) {
        res.status(400).json({ error: 'Valid emergency session ID is required.' });
        return;
      }

      const list = await listEmergencyNotifications(sessionId, uid, req.accessToken);
      if (list === null) {
        res.status(404).json({ error: 'Emergency session not found.' });
        return;
      }

      res.json(list);
    } catch (err) {
      console.error('Failed to list emergency notifications:', err);
      res.status(500).json({ error: 'Unable to load emergency notification logs.' });
    }
  });

  router.post('/sessions/:id/notifications', async (req: AuthRequest, res: Response) => {
    try {
      const uid = req.user!.uid;
      const sessionId = sanitizeString(req.params.id, 120);
      if (!sessionId) {
        res.status(400).json({ error: 'Valid emergency session ID is required.' });
        return;
      }

      const session = await getEmergencySessionById(sessionId, uid, req.accessToken);
      if (!session) {
        res.status(404).json({ error: 'Emergency session not found.' });
        return;
      }

      const body = (req.body ?? {}) as Record<string, unknown>;
      const rawEntries = Array.isArray(body.entries) ? body.entries.slice(0, 20) : [];
      if (rawEntries.length === 0) {
        res.status(400).json({ error: 'At least one notification entry is required.' });
        return;
      }

      const sanitizedEntries = rawEntries.map((item) => {
        const entry = (item ?? {}) as Record<string, unknown>;
        const deliveryChannel =
          typeof entry.deliveryChannel === 'string' && VALID_CHANNELS.has(entry.deliveryChannel)
            ? entry.deliveryChannel
            : 'copy_link';

        let notificationStatus =
          typeof entry.notificationStatus === 'string' && VALID_STATUSES.has(entry.notificationStatus)
            ? entry.notificationStatus
            : 'prepared';

        // Never allow client-launched browser shares to claim delivery_confirmed or sent
        if (deliveryChannel !== 'sms_provider' && (notificationStatus === 'delivery_confirmed' || notificationStatus === 'sent')) {
          notificationStatus = 'shared';
        }

        // If sms_provider requested when not configured, explicitly record failed
        if (deliveryChannel === 'sms_provider' && !isSmsProviderConfigured()) {
          notificationStatus = 'failed';
        }

        return {
          contactId: sanitizeString(entry.contactId, 120),
          recipientName: sanitizeString(entry.recipientName, 100),
          recipientMobile: sanitizeString(entry.recipientMobile, 32),
          deliveryChannel,
          notificationStatus,
          messagePreview: sanitizeString(entry.messagePreview, 800),
          sentAt:
            notificationStatus === 'shared' || notificationStatus === 'sent'
              ? new Date().toISOString()
              : null,
          deliveryConfirmedAt: null,
        };
      });

      const recorded = await recordEmergencyNotifications({
        sessionId,
        ownerUid: uid,
        entries: sanitizedEntries,
        accessToken: req.accessToken,
      });

      if (!recorded) {
        res.status(404).json({ error: 'Emergency session not found.' });
        return;
      }

      res.status(201).json(recorded);
    } catch (err) {
      console.error('Failed to record emergency notifications:', err);
      res.status(500).json({ error: 'Unable to log emergency notification.' });
    }
  });

  return router;
}
