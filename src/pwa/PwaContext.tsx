import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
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
export type PwaBrowser = 'safari' | 'chrome' | 'edge' | 'samsung' | 'firefox' | 'other';
export type InstallOutcome = 'idle' | 'accepted' | 'dismissed' | 'unavailable';

interface PwaContextValue {
  platform: PwaPlatform;
  browser: PwaBrowser;
  isInstalled: boolean;
  isEmbeddedIframe: boolean;
  isInstallPromptAvailable: boolean;
  installOutcome: InstallOutcome;
  isOfflineReady: boolean;
  needsRefresh: boolean;
  swError: string | null;
  installModalOpen: boolean;
  openInstallModal: () => void;
  closeInstallModal: () => void;
  triggerInstall: () => Promise<'accepted' | 'dismissed' | 'already-installed' | 'manual'>;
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
  if (/samsungbrowser/i.test(ua)) {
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
  const mediaMatch = window.matchMedia?.('(display-mode: standalone)').matches ?? false;
  const iosStandalone = Boolean((window.navigator as { standalone?: boolean }).standalone);
  const twaReferrer =
    typeof document !== 'undefined' && document.referrer.startsWith('android-app://');
  return mediaMatch || iosStandalone || twaReferrer;
}

export const PwaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [{ platform, browser }] = useState(() => detectPlatformAndBrowser());
  const [isInstalled, setIsInstalled] = useState<boolean>(() => checkIsStandalone());
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installOutcome, setInstallOutcome] = useState<InstallOutcome>('idle');
  const [isOfflineReady, setIsOfflineReady] = useState(false);
  const [needsRefresh, setNeedsRefresh] = useState(false);
  const [swError, setSwError] = useState<string | null>(null);
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [updateSwFn, setUpdateSwFn] = useState<((reloadPage?: boolean) => Promise<void>) | null>(
    null,
  );

  const isEmbeddedIframe = useMemo(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.self !== window.top;
    } catch {
      return true;
    }
  }, []);

  useEffect(() => {
    try {
      const update = registerSW({
        immediate: true,
        onOfflineReady() {
          setIsOfflineReady(true);
        },
        onNeedRefresh() {
          setNeedsRefresh(true);
        },
        onRegisterError(err) {
          setSwError(err instanceof Error ? err.message : 'Service Worker unavailable');
        },
      });
      setUpdateSwFn(() => update);
    } catch (err) {
      setSwError(err instanceof Error ? err.message : 'Service Worker registration skipped');
    }
  }, []);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setInstallOutcome('accepted');
    };

    const mediaQuery = window.matchMedia?.('(display-mode: standalone)');
    const handleDisplayModeChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        setIsInstalled(true);
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    mediaQuery?.addEventListener?.('change', handleDisplayModeChange);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      mediaQuery?.removeEventListener?.('change', handleDisplayModeChange);
    };
  }, []);

  const openInstallModal = useCallback(() => setInstallModalOpen(true), []);
  const closeInstallModal = useCallback(() => setInstallModalOpen(false), []);

  const triggerInstall = useCallback(async (): Promise<
    'accepted' | 'dismissed' | 'already-installed' | 'manual'
  > => {
    if (isInstalled || checkIsStandalone()) {
      setIsInstalled(true);
      setInstallModalOpen(true);
      return 'already-installed';
    }

    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        setDeferredPrompt(null);
        if (choice.outcome === 'accepted') {
          setInstallOutcome('accepted');
          setIsInstalled(true);
          return 'accepted';
        }
        setInstallOutcome('dismissed');
        return 'dismissed';
      } catch {
        setInstallOutcome('unavailable');
        setInstallModalOpen(true);
        return 'manual';
      }
    }

    setInstallOutcome('unavailable');
    setInstallModalOpen(true);
    return 'manual';
  }, [deferredPrompt, isInstalled]);

  const updateApp = useCallback(async () => {
    if (updateSwFn) {
      await updateSwFn(true);
    } else if (typeof window !== 'undefined') {
      window.location.reload();
    }
  }, [updateSwFn]);

  const value = useMemo<PwaContextValue>(
    () => ({
      platform,
      browser,
      isInstalled,
      isEmbeddedIframe,
      isInstallPromptAvailable: Boolean(deferredPrompt) && !isInstalled,
      installOutcome,
      isOfflineReady,
      needsRefresh,
      swError,
      installModalOpen,
      openInstallModal,
      closeInstallModal,
      triggerInstall,
      updateApp,
    }),
    [
      platform,
      browser,
      isInstalled,
      isEmbeddedIframe,
      deferredPrompt,
      installOutcome,
      isOfflineReady,
      needsRefresh,
      swError,
      installModalOpen,
      openInstallModal,
      closeInstallModal,
      triggerInstall,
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
