import React, { useState } from 'react';
import {
  CheckCircle2,
  CloudOff,
  RefreshCw,
  ShieldCheck,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useUnifiedStore } from '@/shared/store/UnifiedStoreContext';
import { usePwa } from '../PwaContext';

const LEGACY_SEED_SYNC_ISO = '2026-12-05T08:00:00.000Z';
const MAX_FUTURE_SKEW_MS = 5 * 60 * 1000;
const MAX_SYNC_AGE_MS = 14 * 24 * 60 * 60 * 1000;

function getValidSyncTimestamp(iso: string | null): Date | null {
  if (!iso || iso === LEGACY_SEED_SYNC_ISO) return null;
  const parsed = new Date(iso);
  const ms = parsed.getTime();
  if (Number.isNaN(ms)) return null;
  const now = Date.now();
  if (ms > now + MAX_FUTURE_SKEW_MS) return null;
  if (now - ms > MAX_SYNC_AGE_MS) return null;
  return parsed;
}

function formatSyncTimestamp(iso: string | null): string {
  const validDate = getValidSyncTimestamp(iso);
  if (!validDate) return 'Not yet synced';
  try {
    return validDate.toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return validDate.toISOString().slice(0, 16).replace('T', ' ');
  }
}

export const OfflineSyncStatusCard: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { state, isOnline, retryCloudSync, syncOfflineQueue } = useUnifiedStore();
  const { swStatus, swError, needsRefresh, updateApp } = usePwa();
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const pendingAppointments = state.appointments.filter((a) => a.synced === false).length;
  const pendingChanges = state.offlineDrafts.length + pendingAppointments;
  const validSyncDate = getValidSyncTimestamp(state.lastSuccessfulSyncAt);

  const handleRetrySync = async () => {
    if (syncing) return;
    setSyncing(true);
    setSyncMessage(null);
    try {
      const queueOutcome = syncOfflineQueue();
      const cloudOutcome = await retryCloudSync();
      if (!isOnline) {
        setSyncMessage('Device is offline. Changes remain safely queued in local storage.');
      } else if (cloudOutcome.lastError) {
        setSyncMessage(cloudOutcome.lastError);
      } else if (
        queueOutcome.syncedCount > 0 ||
        cloudOutcome.flushedAppointments > 0 ||
        cloudOutcome.flushedForms > 0
      ) {
        setSyncMessage('Synchronisation completed cleanly.');
      } else {
        setSyncMessage('All records are up to date.');
      }
    } finally {
      setSyncing(false);
    }
  };

  if (compact) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-4 py-2.5 rounded-[var(--radius-lg)] bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] text-xs"
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
          <span
            className={`inline-flex items-center gap-1.5 font-semibold whitespace-nowrap ${
              isOnline
                ? 'text-[var(--color-status-success-text)]'
                : 'text-[var(--color-status-warning-text)]'
            }`}
          >
            {isOnline ? (
              <Wifi className="w-3.5 h-3.5 text-[var(--color-status-success-icon)] shrink-0" aria-hidden="true" />
            ) : (
              <WifiOff className="w-3.5 h-3.5 text-[var(--color-status-warning-icon)] shrink-0" aria-hidden="true" />
            )}
            <span>{isOnline ? 'Online' : 'Offline mode'}</span>
          </span>

          <span aria-hidden="true" className="text-[var(--color-neutral-300)]">
            ·
          </span>

          <span className="text-[var(--color-text-secondary)] whitespace-nowrap">
            Pending changes:{' '}
            <strong
              className={`font-semibold tabular-nums ${
                pendingChanges > 0
                  ? 'text-[var(--color-text-brand)]'
                  : 'text-[var(--color-text-primary)]'
              }`}
            >
              {pendingChanges}
            </strong>
          </span>

          {validSyncDate && (
            <>
              <span aria-hidden="true" className="text-[var(--color-neutral-300)]">
                ·
              </span>
              <span className="text-[var(--color-text-secondary)] tabular-nums">
                Last synced:{' '}
                <strong className="font-semibold text-[var(--color-text-primary)]">
                  {formatSyncTimestamp(state.lastSuccessfulSyncAt)}
                </strong>
              </span>
            </>
          )}

          {syncMessage && (
            <>
              <span aria-hidden="true" className="text-[var(--color-neutral-300)] hidden sm:inline">
                ·
              </span>
              <span className="font-medium text-[var(--color-text-brand)]">
                {syncMessage}
              </span>
            </>
          )}
        </div>

        {(pendingChanges > 0 || !validSyncDate || syncing || !isOnline) && (
          <button
            type="button"
            onClick={() => void handleRetrySync()}
            disabled={syncing || !isOnline}
            className={`min-h-[34px] px-3 py-1.5 rounded-[var(--radius-md)] border text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              pendingChanges > 0
                ? 'border-[var(--color-berry-300)] bg-[var(--color-bg-brand-subtle)] hover:bg-[var(--color-bg-brand-muted)] text-[var(--color-text-brand)]'
                : 'border-[var(--color-border-subtle)] bg-[var(--color-bg-surface-subtle)] hover:bg-[var(--color-bg-surface-hover)] text-[var(--color-text-primary)]'
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${syncing ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{syncing ? 'Syncing...' : 'Retry synchronisation'}</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <section
      aria-labelledby="offline-sync-heading"
      className="mhc-card p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="offline-sync-heading"
            className="text-base sm:text-lg font-bold text-[var(--color-text-primary)] flex items-center gap-2"
          >
            {isOnline ? (
              <Wifi className="w-5 h-5 text-[var(--color-status-success-icon)]" aria-hidden="true" />
            ) : (
              <CloudOff className="w-5 h-5 text-[var(--color-status-warning-icon)]" aria-hidden="true" />
            )}
            <span>Connectivity &amp; Synchronisation Status</span>
          </h2>
          <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] mt-0.5">
            Static app shell resources cache locally, while sensitive clinical &amp; auth requests require network connectivity.
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 text-xs font-bold ${
            isOnline
              ? 'text-[var(--color-status-success-text)]'
              : 'text-[var(--color-status-warning-text)]'
          }`}
        >
          {isOnline ? <Wifi className="w-3.5 h-3.5" aria-hidden="true" /> : <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />}
          <span>{isOnline ? 'Online' : 'Offline mode'}</span>
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-3.5 rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)] border border-[var(--color-border-subtle)]">
          <span className="text-xs font-medium text-[var(--color-text-secondary)] block">
            Connection status
          </span>
          <span className="text-sm font-bold text-[var(--color-text-primary)] mt-1 block">
            {isOnline ? 'Connected to server' : 'Offline (local queue active)'}
          </span>
        </div>

        <div className="p-3.5 rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)] border border-[var(--color-border-subtle)]">
          <span className="text-xs font-medium text-[var(--color-text-secondary)] block">
            Last successful synchronisation
          </span>
          <span className="text-sm font-bold text-[var(--color-text-primary)] mt-1 block tabular-nums">
            {formatSyncTimestamp(state.lastSuccessfulSyncAt)}
          </span>
        </div>

        <div className="p-3.5 rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)] border border-[var(--color-border-subtle)]">
          <span className="text-xs font-medium text-[var(--color-text-secondary)] block">
            Pending changes
          </span>
          <span className="text-sm font-bold text-[var(--color-text-brand)] mt-1 block tabular-nums">
            {pendingChanges} {pendingChanges === 1 ? 'item' : 'items'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div className="p-3.5 rounded-[var(--radius-md)] bg-[var(--color-status-success-bg)]/50 border border-[var(--color-status-success-border)] space-y-1">
          <p className="font-bold text-[var(--color-status-success-text)] flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Available offline</span>
          </p>
          <p className="text-[var(--color-text-secondary)]">
            Installed app shell, static nutrition &amp; yoga guides, and local IndexedDB field drafts queued for synchronisation.
          </p>
        </div>

        <div className="p-3.5 rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)] border border-[var(--color-border-subtle)] space-y-1">
          <p className="font-bold text-[var(--color-text-primary)] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[var(--color-text-brand)] shrink-0" aria-hidden="true" />
            <span>Requires internet (never SW-cached)</span>
          </p>
          <p className="text-[var(--color-text-secondary)]">
            Authentication, Care Chat AI, Ultrasound scan analysis, cloud medical record sync, and live Emergency SMS/API dispatch.
          </p>
        </div>
      </div>

      {syncMessage && (
        <p className="text-xs sm:text-sm font-medium text-[var(--color-text-brand)]">
          {syncMessage}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="text-xs text-[var(--color-text-secondary)]">
          {swStatus === 'offline-ready'
            ? 'Service worker active: static app shell assets are cached for offline & standalone launch.'
            : swStatus === 'update-available'
              ? 'A newer version of MaatruCare is ready to activate.'
              : swStatus === 'registered'
                ? 'Service worker registered and managing static assets.'
                : swStatus === 'unsupported'
                  ? 'This browser does not support service workers; local IndexedDB drafts remain active.'
                  : swStatus === 'error'
                    ? `Service worker unavailable (${swError || 'check HTTPS connection'}).`
                    : 'Registering service worker...'}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {needsRefresh && (
            <button
              type="button"
              onClick={() => void updateApp()}
              className="mhc-btn-lime min-h-[40px] px-3.5 py-2 text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Update app version</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => void handleRetrySync()}
            disabled={syncing || !isOnline}
            className="mhc-btn-primary min-h-[40px] px-4 py-2 text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{syncing ? 'Synchronising...' : 'Retry synchronisation'}</span>
          </button>
        </div>
      </div>
    </section>
  );
};
