import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

export type PwaPlatform = 'android' | 'ios' | 'desktop';
export type PwaBrowser =
  | 'brave'
  | 'safari'
  | 'chrome'
  | 'edge'
  | 'samsung'
  | 'firefox'
  | 'other';

/**
 * Distinct installation lifecycle states so the UI never claims installation
 * succeeded before the browser confirms it via `appinstalled` or standalone display-mode.
 */
export type InstallOutcome =
  | 'idle'
  | 'prompting'
  | 'accepted_pending'
  | 'installed'
  | 'dismissed'
  | 'unavailable';

export type SwLifecycleStatus =
  | 'registering'
  | 'registered'
  | 'offline-ready'
  | 'update-available'
  | 'unsupported'
  | 'error';

interface PwaContextValue {
  platform: PwaPlatform;
  browser: PwaBrowser;
  isStandalone: boolean;
  /** True ONLY when browser confirms installation (`appinstalled` event or standalone launch). */
  isInstalled: boolean;
  isEmbeddedIframe: boolean;
  isInstallPromptAvailable: boolean;
  installOutcome: InstallOutcome;
  swStatus: SwLifecycleStatus;
  isOfflineReady: boolean;
  needsRefresh: boolean;
  swError: string | null;
  installModalOpen: boolean;
  openInstallModal: () => void;
  closeInstallModal: () => void;
  triggerInstall: () => Promise<
    'accepted-pending' | 'dismissed' | 'already-installed' | 'manual'
  >;
  checkForUpdates: () => Promise<void>;
  updateApp: () => Promise<void>;
}

const PwaContext = createContext<PwaContextValue | null>(null);

function detectPlatformAndBrowser(): { platform: PwaPlatform; browser: PwaBrowser } {
  if (typeof navigator === 'undefined') {
    return { platform: 'desktop', browser: 'other' };
  }
  const ua = navigator.userAgent || '';
  const isIos =
    /iphone|ipad|ipod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /android/i.test(ua);

  const platform: PwaPlatform = isIos ? 'ios' : isAndroid ? 'android' : 'desktop';

  let browser: PwaBrowser = 'other';
  if (/brave/i.test(ua)) {
    browser = 'brave';
  } else if (/samsungbrowser/i.test(ua)) {
    browser = 'samsung';
  } else if (/edg|edga|edgios/i.test(ua)) {
    browser = 'edge';
  } else if (/fxios|firefox/i.test(ua)) {
    browser = 'firefox';
  } else if (/crios|chrome/i.test(ua) && !/edg/i.test(ua)) {
    browser = 'chrome';
  } else if (/safari/i.test(ua) && !/chrome|crios|android/i.test(ua)) {
    browser = 'safari';
  }

  return { platform, browser };
}

function checkIsStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const standaloneMatch = window.matchMedia?.('(display-mode: standalone)').matches ?? false;
  const minimalUiMatch = window.matchMedia?.('(display-mode: minimal-ui)').matches ?? false;
  const iosStandalone = Boolean((window.navigator as { standalone?: boolean }).standalone);
  const twaReferrer =
    typeof document !== 'undefined' && document.referrer.startsWith('android-app://');
  return standaloneMatch || minimalUiMatch || iosStandalone || twaReferrer;
}

export const PwaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [{ platform, browser: initialBrowser }] = useState(() => detectPlatformAndBrowser());
  const [browser, setBrowser] = useState<PwaBrowser>(initialBrowser);
  const [isStandalone, setIsStandalone] = useState<boolean>(() => checkIsStandalone());
  const [confirmedInstalled, setConfirmedInstalled] = useState<boolean>(() => checkIsStandalone());
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installOutcome, setInstallOutcome] = useState<InstallOutcome>(() =>
    checkIsStandalone() ? 'installed' : 'idle',
  );
  const [swStatus, setSwStatus] = useState<SwLifecycleStatus>('registering');
  const [isOfflineReady, setIsOfflineReady] = useState(false);
  const [needsRefresh, setNeedsRefresh] = useState(false);
  const [swError, setSwError] = useState<string | null>(null);
  const [installModalOpen, setInstallModalOpen] = useState(false);

  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const updateSwFnRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(null);

  const isEmbeddedIframe = useMemo(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.self !== window.top;
    } catch {
      return true;
    }
  }, []);

  // Refine Brave detection via Brave's official navigator.brave.isBrave() API
  useEffect(() => {
    let active = true;
    const braveApi = (navigator as Navigator & { brave?: { isBrave?: () => Promise<boolean> } })
      .brave;
    if (braveApi?.isBrave) {
      void braveApi
        .isBrave()
        .then((result) => {
          if (active && result) {
            setBrowser('brave');
          }
        })
        .catch(() => undefined);
    }
    return () => {
      active = false;
    };
  }, []);

  // Service worker registration & update lifecycle (preserves ASHA offline support)
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
      setSwStatus('unsupported');
      return;
    }

    let updateTimer: number | undefined;
    try {
      const update = registerSW({
        immediate: true,
        onRegisteredSW(_swUrl, registration) {
          if (registration) {
            registrationRef.current = registration;
            setSwStatus((prev) =>
              prev === 'offline-ready' || prev === 'update-available' ? prev : 'registered',
            );
            // Check for updated static assets every 60 minutes while active
            updateTimer = window.setInterval(() => {
              if (navigator.onLine) {
                void registration.update().catch(() => undefined);
              }
            }, 60 * 60 * 1000);
          }
        },
        onOfflineReady() {
          setIsOfflineReady(true);
          setSwStatus('offline-ready');
        },
        onNeedRefresh() {
          setNeedsRefresh(true);
          setSwStatus('update-available');
        },
        onRegisterError(err) {
          setSwError(err instanceof Error ? err.message : 'Service Worker unavailable');
          setSwStatus('error');
        },
      });
      updateSwFnRef.current = update;
    } catch (err) {
      setSwError(err instanceof Error ? err.message : 'Service Worker registration skipped');
      setSwStatus('error');
    }

    return () => {
      if (updateTimer !== undefined) {
        window.clearInterval(updateTimer);
      }
    };
  }, []);

  // Browser installation prompt (`beforeinstallprompt`) & confirmed `appinstalled` lifecycle
  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setInstallOutcome((prev) => (prev === 'installed' ? prev : 'idle'));
    };

    // Only mark installed when the browser explicitly emits `appinstalled`
    const handleAppInstalled = () => {
      setConfirmedInstalled(true);
      setDeferredPrompt(null);
      setInstallOutcome('installed');
    };

    const standaloneQuery = window.matchMedia?.('(display-mode: standalone)');
    const handleDisplayModeChange = (e: MediaQueryListEvent) => {
      setIsStandalone(e.matches || checkIsStandalone());
      if (e.matches) {
        setConfirmedInstalled(true);
        setInstallOutcome('installed');
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    standaloneQuery?.addEventListener?.('change', handleDisplayModeChange);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      standaloneQuery?.removeEventListener?.('change', handleDisplayModeChange);
    };
  }, []);

  const isInstalled = isStandalone || confirmedInstalled;

  const openInstallModal = useCallback(() => setInstallModalOpen(true), []);
  const closeInstallModal = useCallback(() => setInstallModalOpen(false), []);

  const triggerInstall = useCallback(async (): Promise<
    'accepted-pending' | 'dismissed' | 'already-installed' | 'manual'
  > => {
    if (isInstalled || checkIsStandalone()) {
      setIsStandalone(checkIsStandalone());
      setConfirmedInstalled(true);
      setInstallOutcome('installed');
      return 'already-installed';
    }

    if (deferredPrompt) {
      try {
        setInstallOutcome('prompting');
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        // Prompt event can only be used once per spec
        setDeferredPrompt(null);
        if (choice.outcome === 'accepted') {
          // Do NOT claim installed yet — wait for browser `appinstalled` event
          setInstallOutcome((prev) => (prev === 'installed' ? 'installed' : 'accepted_pending'));
          return 'accepted-pending';
        }
        setInstallOutcome('dismissed');
        return 'dismissed';
      } catch {
        setDeferredPrompt(null);
        setInstallOutcome('unavailable');
        setInstallModalOpen(true);
        return 'manual';
      }
    }

    setInstallOutcome('unavailable');
    setInstallModalOpen(true);
    return 'manual';
  }, [deferredPrompt, isInstalled]);

  const checkForUpdates = useCallback(async () => {
    if (registrationRef.current) {
      await registrationRef.current.update();
    }
  }, []);

  const updateApp = useCallback(async () => {
    if (updateSwFnRef.current) {
      await updateSwFnRef.current(true);
    } else if (typeof window !== 'undefined') {
      window.location.reload();
    }
  }, []);

  const value = useMemo<PwaContextValue>(
    () => ({
      platform,
      browser,
      isStandalone,
      isInstalled,
      isEmbeddedIframe,
      isInstallPromptAvailable: Boolean(deferredPrompt) && !isInstalled,
      installOutcome,
      swStatus,
      isOfflineReady,
      needsRefresh,
      swError,
      installModalOpen,
      openInstallModal,
      closeInstallModal,
      triggerInstall,
      checkForUpdates,
      updateApp,
    }),
    [
      platform,
      browser,
      isStandalone,
      isInstalled,
      isEmbeddedIframe,
      deferredPrompt,
      installOutcome,
      swStatus,
      isOfflineReady,
      needsRefresh,
      swError,
      installModalOpen,
      openInstallModal,
      closeInstallModal,
      triggerInstall,
      checkForUpdates,
      updateApp,
    ],
  );

  return <PwaContext.Provider value={value}>{children}</PwaContext.Provider>;
};

export function usePwa(): PwaContextValue {
  const ctx = useContext(PwaContext);
  if (!ctx) {
    throw new Error('usePwa must be used inside <PwaProvider>');
  }
  return ctx;
}
