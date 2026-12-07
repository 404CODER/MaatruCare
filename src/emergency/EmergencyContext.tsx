import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useAuth } from '@/auth/AuthContext';
import {
  createEmergencyContactApi,
  createEmergencySessionApi,
  deleteEmergencyContactApi,
  fetchActiveEmergencySession,
  fetchEmergencyContacts,
  fetchEmergencySmsStatus,
  recordEmergencyLocationApi,
  recordEmergencyNotificationsApi,
  updateEmergencyContactApi,
  updateEmergencySessionApi,
  type SmsProviderStatus,
} from './api/emergencyApi';
import type {
  EmergencyContact,
  EmergencyContactInput,
  EmergencyLocation,
  EmergencyNotification,
  EmergencyNotificationStatus,
  EmergencySession,
  GpsCaptureState,
  NotificationChannel,
} from './types';

interface EmergencyContextValue {
  contacts: EmergencyContact[];
  contactsLoading: boolean;
  activeSession: EmergencySession | null;
  locationHistory: EmergencyLocation[];
  notifications: EmergencyNotification[];
  gpsState: GpsCaptureState;
  selectedRecipientIds: string[];
  includeMotherName: boolean;
  isConfirmModalOpen: boolean;
  activatingSos: boolean;
  smsStatus: SmsProviderStatus;
  sessionEndedNotice: boolean;
  setIncludeMotherName: (val: boolean) => void;
  toggleRecipientId: (contactId: string) => void;
  setSelectedRecipientIds: (ids: string[]) => void;
  openSosConfirmation: () => void;
  closeSosConfirmation: () => void;
  activateEmergencySos: (category: string | null) => Promise<EmergencySession>;
  captureCurrentGpsLocation: (sessionIdOverride?: string) => Promise<void>;
  setManualLocation: (params: {
    manualAddress: string;
    manualLatitude: number | null;
    manualLongitude: number | null;
  }) => void;
  startLiveLocation: () => void;
  stopLiveLocation: () => Promise<void>;
  endEmergencySession: () => Promise<void>;
  dismissSessionEndedNotice: () => void;
  addContact: (input: EmergencyContactInput) => Promise<EmergencyContact>;
  editContact: (id: string, patch: Partial<EmergencyContactInput>) => Promise<EmergencyContact>;
  removeContact: (id: string) => Promise<void>;
  logShareNotifications: (params: {
    channel: NotificationChannel;
    recipients: EmergencyContact[];
    messagePreview: string;
    status?: EmergencyNotificationStatus;
  }) => Promise<void>;
}

function isRunningInsideIframe(): boolean {
  try {
    return typeof window !== 'undefined' && window.self !== window.top;
  } catch {
    return true;
  }
}

const INITIAL_GPS_STATE: GpsCaptureState = {
  status: 'idle',
  latitude: null,
  longitude: null,
  accuracy: null,
  capturedAt: null,
  errorMessage: null,
  isLiveTracking: false,
  lastUpdatedAt: null,
  isIframeBlocked: false,
  manualAddress: '',
  manualLatitude: null,
  manualLongitude: null,
};

const EmergencyContext = createContext<EmergencyContextValue | null>(null);

export const EmergencyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { session } = useAuth();
  const userId = session?.userId ?? null;

  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [contactsLoading, setContactsLoading] = useState(false);
  const [activeSession, setActiveSession] = useState<EmergencySession | null>(null);
  const [locationHistory, setLocationHistory] = useState<EmergencyLocation[]>([]);
  const [notifications, setNotifications] = useState<EmergencyNotification[]>([]);
  const [gpsState, setGpsState] = useState<GpsCaptureState>(INITIAL_GPS_STATE);
  const [selectedRecipientIds, setSelectedRecipientIds] = useState<string[]>([]);
  const [includeMotherName, setIncludeMotherName] = useState(true);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [activatingSos, setActivatingSos] = useState(false);
  const [sessionEndedNotice, setSessionEndedNotice] = useState(false);
  const [smsStatus, setSmsStatus] = useState<SmsProviderStatus>({
    automatedSmsConfigured: false,
    providerNote:
      'No external SMS gateway is configured. Alerts are shared via WhatsApp, device SMS app, Web Share, or clipboard.',
  });

  const watchIdRef = useRef<number | null>(null);
  const lastWatchPersistedAtRef = useRef<number>(0);
  const activeSessionRef = useRef<EmergencySession | null>(null);

  useEffect(() => {
    activeSessionRef.current = activeSession;
  }, [activeSession]);

  const clearWatchInternal = useCallback(() => {
    if (watchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }, []);

  // Ensure watchPosition stops on unmount
  useEffect(() => {
    return () => {
      clearWatchInternal();
    };
  }, [clearWatchInternal]);

  // Load owner-scoped contacts, active session, and SMS status when signed in
  useEffect(() => {
    if (!userId) {
      clearWatchInternal();
      setContacts([]);
      setActiveSession(null);
      setLocationHistory([]);
      setNotifications([]);
      setGpsState(INITIAL_GPS_STATE);
      return;
    }

    let cancelled = false;
    setContactsLoading(true);

    Promise.all([
      fetchEmergencyContacts().catch(() => [] as EmergencyContact[]),
      fetchActiveEmergencySession().catch(() => ({
        session: null,
        locations: [],
        notifications: [],
      })),
      fetchEmergencySmsStatus().catch(() => null),
    ]).then(([loadedContacts, activeSnap, smsInfo]) => {
      if (cancelled) return;
      setContacts(loadedContacts);
      setSelectedRecipientIds(
        loadedContacts.filter((c) => c.notifyOnSos).map((c) => c.id),
      );

      if (activeSnap.session) {
        setActiveSession(activeSnap.session);
        setLocationHistory(activeSnap.locations);
        setNotifications(activeSnap.notifications);
        const latestLoc = activeSnap.locations[0];
        if (latestLoc) {
          setGpsState((prev) => ({
            ...prev,
            status: 'captured',
            latitude: latestLoc.latitude,
            longitude: latestLoc.longitude,
            accuracy: latestLoc.accuracy,
            capturedAt: latestLoc.capturedAt,
            lastUpdatedAt: latestLoc.capturedAt,
            isLiveTracking: false,
          }));
        }
      }
      if (smsInfo) {
        setSmsStatus(smsInfo);
      }
      setContactsLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [userId, clearWatchInternal]);

  const persistLocationToSession = useCallback(
    async (sessionId: string, latitude: number, longitude: number, accuracy: number, capturedAt: string) => {
      const localEntry: EmergencyLocation = {
        id: `loc_local_${Date.now()}`,
        emergencySessionId: sessionId,
        userId: userId || 'local',
        latitude,
        longitude,
        accuracy: Math.round(accuracy),
        capturedAt,
        createdAt: capturedAt,
      };

      try {
        const saved = await recordEmergencyLocationApi(sessionId, {
          latitude,
          longitude,
          accuracy: Math.round(accuracy),
          capturedAt,
        });
        setLocationHistory((prev) => [saved, ...prev.filter((l) => l.id !== saved.id)]);
      } catch {
        setLocationHistory((prev) => [localEntry, ...prev]);
      }
    },
    [userId],
  );

  const setManualLocation = useCallback(
    (params: {
      manualAddress: string;
      manualLatitude: number | null;
      manualLongitude: number | null;
    }) => {
      setGpsState((prev) => ({
        ...prev,
        manualAddress: params.manualAddress,
        manualLatitude: params.manualLatitude,
        manualLongitude: params.manualLongitude,
      }));
    },
    [],
  );

  const captureCurrentGpsLocation = useCallback(
    async (sessionIdOverride?: string) => {
      const getEffectiveSessionId = () =>
        sessionIdOverride ?? activeSessionRef.current?.id ?? null;

      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        setGpsState((prev) => ({
          ...prev,
          status: 'unsupported',
          errorMessage: 'Geolocation is not supported by this browser.',
        }));
        return;
      }

      setGpsState((prev) => ({
        ...prev,
        status: 'requesting',
        errorMessage: null,
      }));

      const attemptGetPosition = (
        enableHighAccuracy: boolean,
        timeout: number,
        maximumAge: number,
      ): Promise<GeolocationPosition> =>
        new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy,
            timeout,
            maximumAge,
          });
        });

      const handlePositionSuccess = (position: GeolocationPosition) => {
        const { latitude, longitude, accuracy } = position.coords;
        const capturedAt = new Date(position.timestamp || Date.now()).toISOString();
        setGpsState((prev) => ({
          ...prev,
          status: 'captured',
          latitude,
          longitude,
          accuracy: Math.round(accuracy),
          capturedAt,
          lastUpdatedAt: capturedAt,
          errorMessage: null,
          isIframeBlocked: false,
        }));
        const sid = getEffectiveSessionId();
        if (sid) {
          void persistLocationToSession(sid, latitude, longitude, accuracy, capturedAt);
        }
      };

      try {
        const pos = await attemptGetPosition(true, 12000, 10000);
        handlePositionSuccess(pos);
      } catch (err) {
        const geoErr = err as GeolocationPositionError | undefined;
        // If high-accuracy failed due to unavailable/timeout (not permission denied), try coarse network GPS once
        if (geoErr && (geoErr.code === 2 || geoErr.code === 3)) {
          try {
            const coarsePos = await attemptGetPosition(false, 10000, 30000);
            handlePositionSuccess(coarsePos);
            return;
          } catch (fallbackErr) {
            const fbGeoErr = fallbackErr as GeolocationPositionError | undefined;
            const status: GpsCaptureState['status'] =
              fbGeoErr?.code === 1
                ? 'permission_denied'
                : fbGeoErr?.code === 3
                  ? 'timeout'
                  : 'unavailable';
            const msg = fbGeoErr?.message || 'Unable to retrieve GPS position.';
            const policyBlocked =
              status === 'permission_denied' &&
              (isRunningInsideIframe() || /permissions policy|disabled in this document/i.test(msg));
            setGpsState((prev) => ({
              ...prev,
              status,
              errorMessage: msg,
              isIframeBlocked: policyBlocked,
            }));
            return;
          }
        }

        let status: GpsCaptureState['status'] = 'unavailable';
        if (geoErr?.code === 1) status = 'permission_denied';
        else if (geoErr?.code === 3) status = 'timeout';

        const msg = geoErr?.message || 'Unable to retrieve GPS position.';
        const policyBlocked =
          status === 'permission_denied' &&
          (isRunningInsideIframe() || /permissions policy|disabled in this document/i.test(msg));

        setGpsState((prev) => ({
          ...prev,
          status,
          errorMessage: msg,
          isIframeBlocked: policyBlocked,
        }));
      }
    },
    [persistLocationToSession],
  );

  const startLiveLocation = useCallback(() => {
    const sid = activeSessionRef.current?.id;
    if (!sid) return;
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsState((prev) => ({
        ...prev,
        status: 'unsupported',
        isLiveTracking: false,
      }));
      return;
    }

    clearWatchInternal();

    setGpsState((prev) => ({
      ...prev,
      isLiveTracking: true,
      errorMessage: null,
    }));

    void updateEmergencySessionApi(sid, { locationSharingEnabled: true })
      .then((updated) => setActiveSession(updated))
      .catch(() => {
        setActiveSession((prev) =>
          prev ? { ...prev, locationSharingEnabled: true } : prev,
        );
      });

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        const capturedAt = new Date(position.timestamp || Date.now()).toISOString();

        setGpsState((prev) => ({
          ...prev,
          status: 'captured',
          latitude,
          longitude,
          accuracy: Math.round(accuracy),
          capturedAt,
          lastUpdatedAt: capturedAt,
          isLiveTracking: true,
          errorMessage: null,
        }));

        const nowMs = Date.now();
        if (nowMs - lastWatchPersistedAtRef.current >= 5000) {
          lastWatchPersistedAtRef.current = nowMs;
          const currentSid = activeSessionRef.current?.id;
          if (currentSid) {
            void persistLocationToSession(currentSid, latitude, longitude, accuracy, capturedAt);
          }
        }
      },
      (err) => {
        let status: GpsCaptureState['status'] = 'unavailable';
        if (err.code === 1) status = 'permission_denied';
        else if (err.code === 3) status = 'timeout';

        clearWatchInternal();
        setGpsState((prev) => ({
          ...prev,
          status,
          isLiveTracking: false,
          errorMessage: err.message || 'Live GPS tracking interrupted.',
        }));
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 5000,
      },
    );
  }, [clearWatchInternal, persistLocationToSession]);

  const stopLiveLocation = useCallback(async () => {
    clearWatchInternal();
    setGpsState((prev) => ({ ...prev, isLiveTracking: false }));
    const sid = activeSessionRef.current?.id;
    if (!sid) return;

    setActiveSession((prev) =>
      prev ? { ...prev, locationSharingEnabled: false } : prev,
    );
    try {
      const updated = await updateEmergencySessionApi(sid, {
        locationSharingEnabled: false,
      });
      setActiveSession(updated);
    } catch {
      // local state already updated
    }
  }, [clearWatchInternal]);

  const openSosConfirmation = useCallback(() => {
    setSessionEndedNotice(false);
    setIsConfirmModalOpen(true);
  }, []);

  const closeSosConfirmation = useCallback(() => {
    setIsConfirmModalOpen(false);
  }, []);

  const activateEmergencySos = useCallback(
    async (category: string | null): Promise<EmergencySession> => {
      setActivatingSos(true);
      setSessionEndedNotice(false);

      // Start GPS request immediately while still inside the user's button-click gesture
      const gpsPromise = captureCurrentGpsLocation();

      let created: EmergencySession;
      try {
        created = await createEmergencySessionApi(category);
      } catch {
        const now = new Date().toISOString();
        created = {
          id: `SOS-LOCAL-${Date.now().toString(36).toUpperCase()}`,
          userId: userId || 'local',
          status: 'active',
          emergencyCategory: category,
          activatedAt: now,
          endedAt: null,
          locationSharingEnabled: false,
          createdAt: now,
          updatedAt: now,
          synced: false,
        };
      }

      activeSessionRef.current = created;
      setActiveSession(created);
      setLocationHistory([]);
      setNotifications([]);
      setSelectedRecipientIds(
        contacts.filter((c) => c.notifyOnSos).map((c) => c.id),
      );
      setIsConfirmModalOpen(false);
      setActivatingSos(false);

      // Once GPS finishes (if it resolved before session creation), persist the reading to this session
      void gpsPromise.then(() => {
        setGpsState((current) => {
          if (
            current.status === 'captured' &&
            current.latitude !== null &&
            current.longitude !== null
          ) {
            void persistLocationToSession(
              created.id,
              current.latitude,
              current.longitude,
              current.accuracy ?? 0,
              current.capturedAt || new Date().toISOString(),
            );
          }
          return current;
        });
      });

      return created;
    },
    [captureCurrentGpsLocation, contacts, persistLocationToSession, userId],
  );

  const endEmergencySession = useCallback(async () => {
    clearWatchInternal();
    setGpsState((prev) => ({ ...prev, isLiveTracking: false }));
    const sid = activeSessionRef.current?.id;
    if (sid && !sid.startsWith('SOS-LOCAL-')) {
      try {
        await updateEmergencySessionApi(sid, {
          status: 'ended',
          locationSharingEnabled: false,
        });
      } catch {
        // non-blocking
      }
    }
    activeSessionRef.current = null;
    setActiveSession(null);
    setSessionEndedNotice(true);
  }, [clearWatchInternal]);

  const dismissSessionEndedNotice = useCallback(() => {
    setSessionEndedNotice(false);
  }, []);

  const addContact = useCallback(
    async (input: EmergencyContactInput): Promise<EmergencyContact> => {
      const created = await createEmergencyContactApi(input);
      setContacts((prev) => {
        const mapped = input.isPrimary
          ? prev.map((c) => ({ ...c, isPrimary: false }))
          : prev;
        return [created, ...mapped];
      });
      if (created.notifyOnSos) {
        setSelectedRecipientIds((prev) =>
          prev.includes(created.id) ? prev : [...prev, created.id],
        );
      }
      return created;
    },
    [],
  );

  const editContact = useCallback(
    async (id: string, patch: Partial<EmergencyContactInput>): Promise<EmergencyContact> => {
      const updated = await updateEmergencyContactApi(id, patch);
      setContacts((prev) =>
        prev.map((c) => {
          if (c.id === id) return updated;
          if (patch.isPrimary === true) return { ...c, isPrimary: false };
          return c;
        }),
      );
      if (patch.notifyOnSos !== undefined) {
        setSelectedRecipientIds((prev) => {
          if (patch.notifyOnSos) {
            return prev.includes(id) ? prev : [...prev, id];
          }
          return prev.filter((item) => item !== id);
        });
      }
      return updated;
    },
    [],
  );

  const removeContact = useCallback(async (id: string) => {
    await deleteEmergencyContactApi(id);
    setContacts((prev) => prev.filter((c) => c.id !== id));
    setSelectedRecipientIds((prev) => prev.filter((item) => item !== id));
  }, []);

  const toggleRecipientId = useCallback((contactId: string) => {
    setSelectedRecipientIds((prev) =>
      prev.includes(contactId)
        ? prev.filter((id) => id !== contactId)
        : [...prev, contactId],
    );
  }, []);

  const logShareNotifications = useCallback(
    async ({
      channel,
      recipients,
      messagePreview,
      status = 'shared',
    }: {
      channel: NotificationChannel;
      recipients: EmergencyContact[];
      messagePreview: string;
      status?: EmergencyNotificationStatus;
    }) => {
      const sid = activeSessionRef.current?.id;
      if (!sid) return;

      const entries =
        recipients.length > 0
          ? recipients.map((c) => ({
              contactId: c.id,
              recipientName: c.contactName,
              recipientMobile: c.mobileNumber,
              deliveryChannel: channel,
              notificationStatus: status,
              messagePreview: messagePreview.slice(0, 800),
            }))
          : [
              {
                contactId: null,
                recipientName: 'Manual recipient',
                recipientMobile: null,
                deliveryChannel: channel,
                notificationStatus: status,
                messagePreview: messagePreview.slice(0, 800),
              },
            ];

      try {
        const saved = await recordEmergencyNotificationsApi(sid, entries);
        setNotifications((prev) => [...saved, ...prev]);
      } catch {
        const now = new Date().toISOString();
        const fallbackRecords: EmergencyNotification[] = entries.map((e, idx) => ({
          id: `enot_local_${Date.now()}_${idx}`,
          emergencySessionId: sid,
          userId: userId || 'local',
          contactId: e.contactId,
          recipientName: e.recipientName,
          recipientMobile: e.recipientMobile,
          deliveryChannel: e.deliveryChannel,
          notificationStatus: e.notificationStatus,
          messagePreview: e.messagePreview,
          sentAt: status === 'shared' ? now : null,
          deliveryConfirmedAt: null,
          createdAt: now,
        }));
        setNotifications((prev) => [...fallbackRecords, ...prev]);
      }
    },
    [userId],
  );

  const value = useMemo<EmergencyContextValue>(
    () => ({
      contacts,
      contactsLoading,
      activeSession,
      locationHistory,
      notifications,
      gpsState,
      selectedRecipientIds,
      includeMotherName,
      isConfirmModalOpen,
      activatingSos,
      smsStatus,
      sessionEndedNotice,
      setIncludeMotherName,
      toggleRecipientId,
      setSelectedRecipientIds,
      openSosConfirmation,
      closeSosConfirmation,
      activateEmergencySos,
      captureCurrentGpsLocation,
      setManualLocation,
      startLiveLocation,
      stopLiveLocation,
      endEmergencySession,
      dismissSessionEndedNotice,
      addContact,
      editContact,
      removeContact,
      logShareNotifications,
    }),
    [
      contacts,
      contactsLoading,
      activeSession,
      locationHistory,
      notifications,
      gpsState,
      selectedRecipientIds,
      includeMotherName,
      isConfirmModalOpen,
      activatingSos,
      smsStatus,
      sessionEndedNotice,
      toggleRecipientId,
      openSosConfirmation,
      closeSosConfirmation,
      activateEmergencySos,
      captureCurrentGpsLocation,
      setManualLocation,
      startLiveLocation,
      stopLiveLocation,
      endEmergencySession,
      dismissSessionEndedNotice,
      addContact,
      editContact,
      removeContact,
      logShareNotifications,
    ],
  );

  return (
    <EmergencyContext.Provider value={value}>{children}</EmergencyContext.Provider>
  );
};

export function useEmergency(): EmergencyContextValue {
  const ctx = useContext(EmergencyContext);
  if (!ctx) {
    throw new Error('useEmergency must be used inside EmergencyProvider');
  }
  return ctx;
}
