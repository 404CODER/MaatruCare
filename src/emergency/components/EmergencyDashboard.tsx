import React, { useMemo, useRef, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Ambulance,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  LocateFixed,
  MapPin,
  MessageSquare,
  Navigation,
  PhoneCall,
  Radio,
  RefreshCw,
  Share2,
  ShieldAlert,
  Square,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type {
  AppLanguage,
  AshaWorker,
  DoctorProfile,
} from '@/shared/types/unified';
import type { PregnantWoman } from '@/pregnancy-portal/general/types/maternal';
import { useEmergency } from '../EmergencyContext';
import { EMERGENCY_COPY } from '../i18n';
import type { EmergencyCategory, EmergencyContact } from '../types';
import {
  buildEmergencyAlertMessage,
  buildGoogleMapsLink,
  buildGoogleMapsSearchLink,
  buildSmsShareUrl,
  buildWhatsAppShareUrl,
  formatEmergencyTimestamp,
  INDIA_EMERGENCY_NUMBERS,
  isLowGpsAccuracy,
  isWebShareSupported,
  toTelHref,
} from '../utils/emergencyHelpers';
import { EmergencyContactsSection } from './EmergencyContactsSection';
import { EmergencyWarningSigns } from './EmergencyWarningSigns';

interface EmergencyDashboardProps {
  woman: PregnantWoman;
  linkedAsha?: AshaWorker | null;
  linkedDoctor?: DoctorProfile | null;
  language: AppLanguage;
}

export const EmergencyDashboard: React.FC<EmergencyDashboardProps> = ({
  woman,
  linkedAsha,
  linkedDoctor,
  language,
}) => {
  const navigate = useNavigate();
  const shareSectionRef = useRef<HTMLElement | null>(null);

  const {
    contacts,
    activeSession,
    notifications,
    gpsState,
    selectedRecipientIds,
    includeMotherName,
    smsStatus,
    sessionEndedNotice,
    setIncludeMotherName,
    toggleRecipientId,
    openSosConfirmation,
    captureCurrentGpsLocation,
    setManualLocation,
    startLiveLocation,
    stopLiveLocation,
    endEmergencySession,
    dismissSessionEndedNotice,
    logShareNotifications,
  } = useEmergency();

  const copy = EMERGENCY_COPY[language];

  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedAlert, setCopiedAlert] = useState(false);
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [showManualCoords, setShowManualCoords] = useState(false);
  const [manualLatInput, setManualLatInput] = useState('');
  const [manualLonInput, setManualLonInput] = useState('');

  const hasCoords =
    gpsState.latitude !== null &&
    gpsState.longitude !== null &&
    Number.isFinite(gpsState.latitude) &&
    Number.isFinite(gpsState.longitude);

  const hasManualCoords =
    gpsState.manualLatitude !== null &&
    gpsState.manualLongitude !== null &&
    Number.isFinite(gpsState.manualLatitude) &&
    Number.isFinite(gpsState.manualLongitude);

  const hasManualAddress = Boolean(gpsState.manualAddress.trim());

  const mapsLink = hasCoords
    ? buildGoogleMapsLink(gpsState.latitude!, gpsState.longitude!)
    : hasManualCoords
      ? buildGoogleMapsLink(gpsState.manualLatitude!, gpsState.manualLongitude!)
      : hasManualAddress
        ? buildGoogleMapsSearchLink(gpsState.manualAddress)
        : null;

  const lowAccuracy = isLowGpsAccuracy(gpsState.accuracy);

  const handleManualAddressChange = (value: string) => {
    setManualLocation({
      manualAddress: value,
      manualLatitude: gpsState.manualLatitude,
      manualLongitude: gpsState.manualLongitude,
    });
  };

  const handleManualCoordsChange = (latRaw: string, lonRaw: string) => {
    setManualLatInput(latRaw);
    setManualLonInput(lonRaw);
    const parsedLat = latRaw.trim() === '' ? null : Number(latRaw);
    const parsedLon = lonRaw.trim() === '' ? null : Number(lonRaw);
    const validLat =
      parsedLat !== null && Number.isFinite(parsedLat) && parsedLat >= -90 && parsedLat <= 90
        ? parsedLat
        : null;
    const validLon =
      parsedLon !== null && Number.isFinite(parsedLon) && parsedLon >= -180 && parsedLon <= 180
        ? parsedLon
        : null;
    setManualLocation({
      manualAddress: gpsState.manualAddress,
      manualLatitude: validLat !== null && validLon !== null ? validLat : null,
      manualLongitude: validLat !== null && validLon !== null ? validLon : null,
    });
  };

  const selectedRecipients = useMemo(
    () => contacts.filter((c) => selectedRecipientIds.includes(c.id)),
    [contacts, selectedRecipientIds],
  );

  const primaryContact = useMemo(
    () => contacts.find((c) => c.isPrimary) ?? contacts[0] ?? null,
    [contacts],
  );

  const categoryLabel = activeSession?.emergencyCategory
    ? copy.emergencyCategories[activeSession.emergencyCategory as EmergencyCategory] ??
      activeSession.emergencyCategory
    : null;

  const alertMessage = useMemo(
    () =>
      buildEmergencyAlertMessage({
        motherName: woman.name || woman.fullName,
        includeMotherName,
        latitude: gpsState.latitude,
        longitude: gpsState.longitude,
        accuracy: gpsState.accuracy,
        manualAddress: gpsState.manualAddress,
        manualLatitude: gpsState.manualLatitude,
        manualLongitude: gpsState.manualLongitude,
        timestampIso:
          gpsState.capturedAt ||
          activeSession?.activatedAt ||
          new Date().toISOString(),
        emergencyCategoryLabel: categoryLabel,
        callbackPhone: woman.phone,
        sessionId: activeSession?.id,
      }),
    [
      woman.name,
      woman.fullName,
      woman.phone,
      includeMotherName,
      gpsState.latitude,
      gpsState.longitude,
      gpsState.accuracy,
      gpsState.manualAddress,
      gpsState.manualLatitude,
      gpsState.manualLongitude,
      gpsState.capturedAt,
      activeSession?.activatedAt,
      activeSession?.id,
      categoryLabel,
    ],
  );

  const handleCopyLocationLink = async () => {
    if (!mapsLink || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(mapsLink);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
      if (activeSession) {
        await logShareNotifications({
          channel: 'copy_link',
          recipients: [],
          messagePreview: mapsLink,
          status: 'shared',
        });
      }
    } catch {
      // clipboard blocked
    }
  };

  const handleCopyFullAlert = async () => {
    if (!navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(alertMessage);
      setCopiedAlert(true);
      window.setTimeout(() => setCopiedAlert(false), 2500);
      if (activeSession) {
        await logShareNotifications({
          channel: 'copy_link',
          recipients: selectedRecipients,
          messagePreview: alertMessage,
          status: 'shared',
        });
      }
    } catch {
      // clipboard blocked
    }
  };

  const handleNativeShare = async () => {
    if (!isWebShareSupported()) return;
    try {
      await navigator.share({
        title: 'EMERGENCY ALERT — MaatruCare',
        text: alertMessage,
        ...(mapsLink ? { url: mapsLink } : {}),
      });
      if (activeSession) {
        await logShareNotifications({
          channel: 'native_share',
          recipients: selectedRecipients,
          messagePreview: alertMessage,
          status: 'shared',
        });
      }
      setShareFeedback(copy.browserShareDisclaimer);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
    }
  };

  const handleLogChannelLaunch = async (
    channel: 'whatsapp' | 'sms',
    recipients: EmergencyContact[],
  ) => {
    if (!activeSession) return;
    await logShareNotifications({
      channel,
      recipients,
      messagePreview: alertMessage,
      status: 'shared',
    });
    setShareFeedback(copy.browserShareDisclaimer);
  };

  const singleWhatsappTarget =
    selectedRecipients.length === 1 ? selectedRecipients[0].mobileNumber : null;
  const whatsappUrl = buildWhatsAppShareUrl(alertMessage, singleWhatsappTarget);
  const smsUrl = buildSmsShareUrl(alertMessage, selectedRecipients);

  const scrollToShareSection = () => {
    shareSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleConfirmEndSession = async () => {
    await endEmergencySession();
    setConfirmEndOpen(false);
  };

  return (
    <div className="space-y-6 mhc-fade-up pb-8">
      {/* Top Bar Back + Title */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('/patient')}
          className="mhc-btn-secondary min-h-[42px] px-3.5 py-2 text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back</span>
        </button>

        {!activeSession && (
          <button
            type="button"
            onClick={openSosConfirmation}
            className="min-h-[48px] px-5 py-2.5 rounded-[var(--radius-md)] bg-[#B42318] hover:bg-[#912018] text-white font-extrabold text-sm inline-flex items-center gap-2 shadow-[var(--shadow-md)] cursor-pointer transition-colors"
          >
            <AlertOctagon className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{copy.sosButtonText}</span>
          </button>
        )}
      </div>

      {/* Session Ended Banner */}
      {sessionEndedNotice && !activeSession && (
        <div
          role="status"
          className="nurture-alert-success p-4 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-[#16603B] shrink-0" aria-hidden="true" />
            <span className="text-sm font-bold text-[#16603B]">
              {copy.sessionEndedBanner}
            </span>
          </div>
          <button
            type="button"
            onClick={dismissSessionEndedNotice}
            aria-label="Dismiss"
            className="p-1.5 rounded-lg text-[#16603B] hover:bg-white/60 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* ACTIVE SOS STATUS BANNER */}
      {activeSession && (
        <section
          aria-live="polite"
          className="rounded-[var(--radius-xl)] bg-[#912018] text-white p-5 sm:p-6 shadow-[var(--shadow-lg)] border-2 border-[#F4B4AE] space-y-4"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-7 h-7 text-white" aria-hidden="true" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-[#912018] text-xs font-extrabold tracking-wide">
                    <span className="w-2 h-2 rounded-full bg-[#B42318] animate-pulse" aria-hidden="true" />
                    {copy.sosActiveBadge}
                  </span>
                  {categoryLabel && (
                    <span className="px-2.5 py-1 rounded-full bg-white/15 text-white text-xs font-bold">
                      {categoryLabel}
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-white/90 mt-2 font-mono">
                  {copy.gpsSessionIdLabel}: <strong>{activeSession.id}</strong>
                </p>
                <p className="text-xs text-white/80 mt-0.5">
                  {formatEmergencyTimestamp(activeSession.activatedAt)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmEndOpen(true)}
                className="min-h-[48px] px-4 py-2.5 rounded-[var(--radius-md)] bg-white text-[#912018] hover:bg-[#FDECEA] font-extrabold text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer transition-colors"
              >
                <Square className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
                <span>{copy.endSessionBtn}</span>
              </button>
            </div>
          </div>

          {confirmEndOpen && (
            <div className="p-4 rounded-[var(--radius-md)] bg-black/25 border border-white/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs sm:text-sm font-semibold text-white">
                {copy.endSessionConfirm}
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleConfirmEndSession()}
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-white text-[#912018] font-extrabold text-xs cursor-pointer"
                >
                  {copy.endSessionBtn}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmEndOpen(false)}
                  className="min-h-[40px] px-3 py-2 rounded-lg border border-white/40 text-white font-semibold text-xs cursor-pointer"
                >
                  {copy.cancelBtn}
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* ALWAYS-AVAILABLE INDIA EMERGENCY PHONE NUMBERS */}
      <section
        aria-labelledby="india-emergency-numbers-heading"
        className="mhc-card p-5 sm:p-6 space-y-4 border border-[#F4B4AE]"
      >
        <h2
          id="india-emergency-numbers-heading"
          className="text-base sm:text-lg font-extrabold text-[var(--color-text-primary)] flex items-center gap-2"
        >
          <PhoneCall className="w-5 h-5 text-[#B42318]" aria-hidden="true" />
          <span>{copy.emergencyNumbersTitle}</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <a
            href={`tel:${INDIA_EMERGENCY_NUMBERS.unifiedHelpline}`}
            className="min-h-[64px] p-4 rounded-[var(--radius-lg)] bg-[#B42318] hover:bg-[#912018] text-white flex items-center justify-between gap-3 shadow-[var(--shadow-sm)] transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <PhoneCall className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="text-sm sm:text-base font-extrabold">{copy.helpline112Title}</div>
                <div className="text-xs text-white/85 truncate">{copy.helpline112Desc}</div>
              </div>
            </div>
            <span className="px-3 py-1 rounded-lg bg-white text-[#912018] text-sm font-extrabold tabular-nums shrink-0">
              112
            </span>
          </a>

          <a
            href={`tel:${INDIA_EMERGENCY_NUMBERS.ambulance}`}
            className="min-h-[64px] p-4 rounded-[var(--radius-lg)] border-2 border-[#B42318] bg-[#FDECEA] hover:bg-[#FADBD8] text-[#912018] flex items-center justify-between gap-3 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-[#B42318] text-white flex items-center justify-center shrink-0">
                <Ambulance className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="text-sm sm:text-base font-extrabold">{copy.ambulance108Title}</div>
                <div className="text-xs text-[#912018]/80 truncate">{copy.ambulance108Desc}</div>
              </div>
            </div>
            <span className="px-3 py-1 rounded-lg bg-[#B42318] text-white text-sm font-extrabold tabular-nums shrink-0">
              108
            </span>
          </a>
        </div>

        {/* Configurable / Personal Emergency Numbers */}
        {(primaryContact || linkedAsha?.phone || linkedDoctor?.phone) && (
          <div className="flex flex-wrap gap-2 pt-1">
            {primaryContact && (
              <a
                href={toTelHref(primaryContact.mobileNumber)}
                className="min-h-[44px] px-3.5 py-2 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface-subtle)] hover:border-[var(--color-border-brand)] text-xs sm:text-sm font-bold text-[var(--color-text-primary)] inline-flex items-center gap-2"
              >
                <PhoneCall className="w-4 h-4 text-[var(--color-text-brand)]" aria-hidden="true" />
                <span>
                  {primaryContact.contactName} ({primaryContact.mobileNumber})
                </span>
              </a>
            )}
            {linkedAsha?.phone && (
              <a
                href={toTelHref(linkedAsha.phone)}
                className="min-h-[44px] px-3.5 py-2 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface-subtle)] hover:border-[var(--color-border-brand)] text-xs sm:text-sm font-bold text-[var(--color-text-primary)] inline-flex items-center gap-2"
              >
                <PhoneCall className="w-4 h-4 text-[var(--color-text-brand)]" aria-hidden="true" />
                <span>
                  ASHA {linkedAsha.name} ({linkedAsha.phone})
                </span>
              </a>
            )}
            {linkedDoctor?.phone && (
              <a
                href={toTelHref(linkedDoctor.phone)}
                className="min-h-[44px] px-3.5 py-2 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface-subtle)] hover:border-[var(--color-border-brand)] text-xs sm:text-sm font-bold text-[var(--color-text-primary)] inline-flex items-center gap-2"
              >
                <PhoneCall className="w-4 h-4 text-[var(--color-text-brand)]" aria-hidden="true" />
                <span>
                  {linkedDoctor.name} ({linkedDoctor.phone})
                </span>
              </a>
            )}
          </div>
        )}

        <p className="text-[11px] text-[var(--color-text-tertiary)] leading-relaxed">
          {copy.diallerNotice}
        </p>
      </section>

      {/* ACTIVE EMERGENCY ACTIVATION DASHBOARD */}
      {activeSession && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: GPS Location + Live Location Tracking */}
          <div className="lg:col-span-6 space-y-6">
            {/* GPS Location Capture */}
            <section
              aria-labelledby="gps-location-heading"
              aria-live="polite"
              className="mhc-card p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-[var(--radius-md)] bg-[#FDECEA] text-[#B42318] flex items-center justify-center shrink-0">
                    <LocateFixed className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2
                      id="gps-location-heading"
                      className="text-base sm:text-lg font-extrabold text-[var(--color-text-primary)]"
                    >
                      {copy.gpsTitle}
                    </h2>
                    <p className="text-xs text-[var(--color-text-secondary)]">
                      {gpsState.status === 'requesting'
                        ? copy.gpsRequesting
                        : gpsState.status === 'captured'
                          ? copy.gpsCaptured
                          : gpsState.status === 'permission_denied'
                            ? 'Permission denied'
                            : gpsState.status === 'timeout'
                              ? 'Timed out'
                              : gpsState.status === 'unsupported'
                                ? 'Not supported'
                                : 'Unavailable'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void captureCurrentGpsLocation()}
                  disabled={gpsState.status === 'requesting'}
                  className="mhc-btn-secondary min-h-[42px] px-3.5 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {gpsState.status === 'requesting' ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <RefreshCw className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>{copy.refreshLocationBtn}</span>
                </button>
              </div>

              {/* Error / Permission Denied Messages */}
              {gpsState.status === 'permission_denied' && (
                <div role="alert" className="nurture-alert-warning p-3.5 space-y-2.5 text-xs sm:text-sm text-[#7A4800]">
                  <p>{gpsState.isIframeBlocked ? copy.iframeBlockedHint : copy.gpsPermissionDenied}</p>
                  {typeof window !== 'undefined' && (
                    <a
                      href={window.location.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg bg-white border border-[#D49B42] text-[#7A4800] font-bold text-xs hover:bg-[#FFF9EC] transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{copy.openInNewTabBtn}</span>
                    </a>
                  )}
                </div>
              )}
              {gpsState.status === 'unavailable' && (
                <div role="alert" className="nurture-alert-warning p-3.5 text-xs sm:text-sm text-[#7A4800]">
                  {copy.gpsUnavailable}
                </div>
              )}
              {gpsState.status === 'timeout' && (
                <div role="alert" className="nurture-alert-warning p-3.5 text-xs sm:text-sm text-[#7A4800]">
                  {copy.gpsTimeout}
                </div>
              )}
              {gpsState.status === 'unsupported' && (
                <div role="alert" className="nurture-alert-error p-3.5 text-xs sm:text-sm text-[#912018]">
                  {copy.gpsUnsupported}
                </div>
              )}

              {hasCoords && (
                <div className="space-y-3">
                  <div className="p-4 rounded-[var(--radius-lg)] bg-[var(--color-bg-surface-subtle)] border border-[var(--color-border-subtle)] space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-tertiary)] block">
                          {copy.gpsCoordinatesLabel}
                        </span>
                        <span className="text-base sm:text-lg font-extrabold font-mono text-[var(--color-text-primary)] tabular-nums">
                          {gpsState.latitude!.toFixed(6)}, {gpsState.longitude!.toFixed(6)}
                        </span>
                      </div>
                      <MapPin className="w-5 h-5 text-[#B42318] shrink-0" aria-hidden="true" />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[var(--color-border-subtle)] text-xs">
                      <div>
                        <span className="text-[var(--color-text-tertiary)] block">
                          {copy.gpsAccuracyLabel}
                        </span>
                        <span
                          className={`font-extrabold tabular-nums ${
                            lowAccuracy ? 'text-[#9A5B00]' : 'text-[#16603B]'
                          }`}
                        >
                          ±{gpsState.accuracy ?? 0} m
                        </span>
                      </div>
                      <div>
                        <span className="text-[var(--color-text-tertiary)] block">
                          {copy.gpsLastUpdatedLabel}
                        </span>
                        <span className="font-bold text-[var(--color-text-primary)] tabular-nums">
                          {gpsState.lastUpdatedAt
                            ? formatEmergencyTimestamp(gpsState.lastUpdatedAt)
                            : '—'}
                        </span>
                      </div>
                    </div>

                    {mapsLink && (
                      <a
                        href={mapsLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1.5 text-xs font-bold text-[var(--color-text-brand)] hover:underline break-all"
                      >
                        <span>{copy.openMapsLink}</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      </a>
                    )}
                  </div>

                  {lowAccuracy && (
                    <div className="nurture-alert-warning p-3.5 space-y-1 text-xs">
                      <p className="font-extrabold text-[#7A4800] flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{copy.gpsLowAccuracyTitle}</span>
                      </p>
                      <p className="text-[var(--color-text-primary)] leading-relaxed">
                        {copy.gpsLowAccuracyBody}
                      </p>
                    </div>
                  )}

                  <p className="text-[11px] text-[var(--color-text-tertiary)]">
                    {copy.gpsExactDisclaimer}
                  </p>
                </div>
              )}

              {/* Manual Location / Nearest Landmark Fallback */}
              <div className="p-4 rounded-[var(--radius-lg)] bg-[var(--color-bg-surface-subtle)] border border-[var(--color-border-subtle)] space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-xs sm:text-sm font-extrabold text-[var(--color-text-primary)]">
                      {copy.manualLocationTitle}
                    </h3>
                    <p className="text-[11px] text-[var(--color-text-secondary)] mt-0.5">
                      {copy.manualLocationSubtitle}
                    </p>
                  </div>
                  {(hasManualAddress || hasManualCoords) && (
                    <span className="px-2 py-0.5 rounded-full bg-[#E8F5EE] text-[#16603B] text-[10px] font-bold shrink-0">
                      {copy.manualLocationActiveBadge}
                    </span>
                  )}
                </div>

                <label className="block">
                  <span className="block text-xs font-bold text-[var(--color-text-secondary)] mb-1">
                    {copy.manualAddressLabel}
                  </span>
                  <input
                    type="text"
                    maxLength={200}
                    value={gpsState.manualAddress}
                    onChange={(e) => handleManualAddressChange(e.target.value)}
                    placeholder={copy.manualAddressPlaceholder}
                    className="mhc-input w-full min-h-[42px] px-3 py-2 text-xs sm:text-sm"
                  />
                </label>

                <div>
                  <button
                    type="button"
                    onClick={() => setShowManualCoords((prev) => !prev)}
                    className="text-xs font-bold text-[var(--color-text-brand)] hover:underline cursor-pointer"
                  >
                    {copy.manualCoordsToggle}
                  </button>

                  {showManualCoords && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                      <input
                        type="number"
                        step="any"
                        min={-90}
                        max={90}
                        value={manualLatInput}
                        onChange={(e) => handleManualCoordsChange(e.target.value, manualLonInput)}
                        placeholder={copy.manualLatPlaceholder}
                        className="mhc-input w-full min-h-[40px] px-3 py-1.5 text-xs tabular-nums"
                      />
                      <input
                        type="number"
                        step="any"
                        min={-180}
                        max={180}
                        value={manualLonInput}
                        onChange={(e) => handleManualCoordsChange(manualLatInput, e.target.value)}
                        placeholder={copy.manualLonPlaceholder}
                        className="mhc-input w-full min-h-[40px] px-3 py-1.5 text-xs tabular-nums"
                      />
                    </div>
                  )}
                </div>

                {!hasCoords && mapsLink && (
                  <a
                    href={mapsLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--color-text-brand)] hover:underline break-all"
                  >
                    <span>{copy.openMapsLink}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </a>
                )}
              </div>

              {(hasCoords || mapsLink) && (
                <div className="flex flex-wrap gap-2">
                  {mapsLink && (
                    <button
                      type="button"
                      onClick={() => void handleCopyLocationLink()}
                      className="mhc-btn-secondary min-h-[44px] px-4 py-2 text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer"
                    >
                      {copiedLink ? (
                        <Check className="w-4 h-4 text-[#16603B]" aria-hidden="true" />
                      ) : (
                        <Copy className="w-4 h-4" aria-hidden="true" />
                      )}
                      <span>{copiedLink ? copy.copiedSuccess : copy.copyLinkBtn}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={scrollToShareSection}
                    className="mhc-btn-primary min-h-[44px] px-4 py-2 text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Share2 className="w-4 h-4" aria-hidden="true" />
                    <span>{copy.shareLocationBtn}</span>
                  </button>
                </div>
              )}
            </section>

            {/* Live Location Updates (Explicit Opt-in watchPosition) */}
            <section
              aria-labelledby="live-location-heading"
              className="mhc-card p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <div
                    className={`w-10 h-10 rounded-[var(--radius-md)] flex items-center justify-center shrink-0 ${
                      gpsState.isLiveTracking
                        ? 'bg-[#E8F5EE] text-[#16603B]'
                        : 'bg-[var(--color-bg-surface-sunken)] text-[var(--color-text-secondary)]'
                    }`}
                  >
                    <Radio className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2
                      id="live-location-heading"
                      className="text-base sm:text-lg font-extrabold text-[var(--color-text-primary)]"
                    >
                      {copy.liveLocationTitle}
                    </h2>
                    <span
                      className={`mt-1 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        gpsState.isLiveTracking
                          ? 'bg-[#E8F5EE] text-[#16603B] border border-[#A6D9BC]'
                          : 'bg-[var(--color-bg-surface-sunken)] text-[var(--color-text-secondary)]'
                      }`}
                    >
                      {gpsState.isLiveTracking && (
                        <span className="w-2 h-2 rounded-full bg-[#1E7A4C] animate-pulse" aria-hidden="true" />
                      )}
                      {gpsState.isLiveTracking
                        ? copy.liveLocationActiveBadge
                        : copy.liveLocationOffBadge}
                    </span>
                  </div>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-[var(--color-text-secondary)]">
                {copy.liveLocationToggleLabel}
              </p>

              <div className="flex flex-wrap items-center gap-2.5">
                {gpsState.isLiveTracking ? (
                  <>
                    <button
                      type="button"
                      onClick={() => void stopLiveLocation()}
                      className="min-h-[48px] px-5 py-2.5 rounded-[var(--radius-md)] bg-[#B42318] hover:bg-[#912018] text-white font-extrabold text-sm inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Square className="w-4 h-4 fill-current" aria-hidden="true" />
                      <span>{copy.stopSharingBtn}</span>
                    </button>

                    {hasCoords && (
                      <button
                        type="button"
                        onClick={scrollToShareSection}
                        className="mhc-btn-secondary min-h-[48px] px-4 py-2.5 text-sm inline-flex items-center gap-2 cursor-pointer"
                      >
                        <Navigation className="w-4 h-4" aria-hidden="true" />
                        <span>{copy.shareUpdatedLocationBtn}</span>
                      </button>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={startLiveLocation}
                    className="mhc-btn-primary min-h-[48px] px-5 py-2.5 text-sm inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Radio className="w-4 h-4" aria-hidden="true" />
                    <span>{copy.liveLocationTitle}</span>
                  </button>
                )}
              </div>

              <p className="text-[11px] text-[var(--color-text-tertiary)] leading-relaxed border-t border-[var(--color-border-subtle)] pt-3">
                {copy.liveLocationBrowserNotice}
              </p>
            </section>
          </div>

          {/* Right Column: Share Emergency Location with Confirmed Recipients */}
          <div className="lg:col-span-6 space-y-6">
            <section
              ref={shareSectionRef}
              aria-labelledby="share-location-heading"
              className="mhc-card p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-[var(--radius-md)] bg-[var(--color-bg-brand-subtle)] text-[var(--color-text-brand)] flex items-center justify-center shrink-0">
                  <Share2 className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h2
                    id="share-location-heading"
                    className="text-base sm:text-lg font-extrabold text-[var(--color-text-primary)]"
                  >
                    {copy.shareSectionTitle}
                  </h2>
                  <p className="text-xs text-[var(--color-text-secondary)]">
                    {copy.shareConfirmPrompt}
                  </p>
                </div>
              </div>

              {/* Recipient Selection */}
              <div className="space-y-2">
                <span className="block text-xs font-bold text-[var(--color-text-secondary)]">
                  {copy.selectRecipientsLabel}
                </span>
                {contacts.length === 0 ? (
                  <p className="text-xs text-[var(--color-text-tertiary)] p-3 rounded-lg bg-[var(--color-bg-surface-subtle)] border border-[var(--color-border-subtle)]">
                    {copy.noContactsBody}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {contacts.map((contact) => {
                      const checked = selectedRecipientIds.includes(contact.id);
                      return (
                        <label
                          key={contact.id}
                          className={`p-3 rounded-[var(--radius-md)] border flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                            checked
                              ? 'bg-[#FBF2F5] border-[var(--color-berry-300)]'
                              : 'bg-[var(--color-bg-surface-subtle)] border-[var(--color-border-subtle)]'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleRecipientId(contact.id)}
                              className="w-4 h-4 accent-[#902C4E] shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="text-sm font-bold text-[var(--color-text-primary)] truncate">
                                {contact.contactName}
                              </div>
                              <div className="text-xs text-[var(--color-text-secondary)] tabular-nums">
                                {contact.mobileNumber} ·{' '}
                                {copy.relationships[contact.relationship] ?? contact.relationship}
                              </div>
                            </div>
                          </div>
                          {checked && (
                            <a
                              href={buildWhatsAppShareUrl(alertMessage, contact.mobileNumber)}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => void handleLogChannelLaunch('whatsapp', [contact])}
                              className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#E8F5EE] hover:bg-[#D2ECDD] text-[#16603B] border border-[#A6D9BC] text-xs font-bold whitespace-nowrap shrink-0"
                            >
                              WhatsApp
                            </a>
                          )}
                        </label>
                      );
                    })}
                  </div>
                )}

                {contacts.length > 0 && selectedRecipients.length === 0 && (
                  <p className="text-xs text-[#9A5B00] font-semibold">
                    {copy.noRecipientsSelectedWarning}
                  </p>
                )}
              </div>

              {/* Name Consent Checkbox */}
              <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[var(--color-text-primary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeMotherName}
                  onChange={(e) => setIncludeMotherName(e.target.checked)}
                  className="w-4 h-4 accent-[#902C4E]"
                />
                <span>{copy.includeMyNameLabel}</span>
              </label>

              {/* Message Preview */}
              <div className="p-3.5 rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)] border border-[var(--color-border-subtle)]">
                <pre className="text-xs text-[var(--color-text-primary)] whitespace-pre-wrap font-sans leading-relaxed">
                  {alertMessage}
                </pre>
              </div>

              {/* Share Channels */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => void handleLogChannelLaunch('whatsapp', selectedRecipients)}
                  className="min-h-[48px] px-4 py-2.5 rounded-[var(--radius-md)] bg-[#1E7A4C] hover:bg-[#16603B] text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{copy.shareViaWhatsapp}</span>
                </a>

                <a
                  href={smsUrl}
                  onClick={() => void handleLogChannelLaunch('sms', selectedRecipients)}
                  className="min-h-[48px] px-4 py-2.5 rounded-[var(--radius-md)] bg-[var(--color-berry-600)] hover:bg-[var(--color-berry-700)] text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{copy.shareViaSms}</span>
                </a>

                {isWebShareSupported() && (
                  <button
                    type="button"
                    onClick={() => void handleNativeShare()}
                    className="mhc-btn-secondary min-h-[48px] px-4 py-2.5 text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{copy.shareViaNative}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => void handleCopyFullAlert()}
                  className="mhc-btn-secondary min-h-[48px] px-4 py-2.5 text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {copiedAlert ? (
                    <Check className="w-4 h-4 text-[#16603B] shrink-0" aria-hidden="true" />
                  ) : (
                    <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>{copiedAlert ? copy.copiedSuccess : copy.copyAlertMessage}</span>
                </button>
              </div>

              {shareFeedback && (
                <div className="nurture-alert-info p-3 text-xs text-[var(--color-text-primary)]">
                  {shareFeedback}
                </div>
              )}

              <div className="space-y-1.5 text-[11px] text-[var(--color-text-tertiary)] leading-relaxed border-t border-[var(--color-border-subtle)] pt-3">
                <p>{copy.browserShareDisclaimer}</p>
                {!smsStatus.automatedSmsConfigured && <p>{copy.smsProviderStatusNote}</p>}
              </div>

              {/* Notification Activity Log */}
              {notifications.length > 0 && (
                <div className="pt-2 space-y-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--color-text-secondary)]">
                    {copy.notificationLogTitle}
                  </h3>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {notifications.map((n) => (
                      <div
                        key={n.id}
                        className="px-3 py-2 rounded-lg bg-[var(--color-bg-surface-subtle)] border border-[var(--color-border-subtle)] flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-bold text-[var(--color-text-primary)] truncate block">
                            {n.recipientName || 'Recipient'} ({n.deliveryChannel})
                          </span>
                          <span className="text-[11px] text-[var(--color-text-tertiary)] tabular-nums">
                            {formatEmergencyTimestamp(n.createdAt)}
                          </span>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] text-[11px] font-bold text-[var(--color-text-secondary)] shrink-0">
                          {copy.notificationStatuses[n.notificationStatus] ??
                            n.notificationStatus}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* Trusted Emergency Contacts Management */}
      <EmergencyContactsSection
        language={language}
        linkedAsha={linkedAsha}
        linkedDoctor={linkedDoctor}
      />

      {/* Pregnancy & Postpartum Warning Signs */}
      <EmergencyWarningSigns language={language} />
    </div>
  );
};
