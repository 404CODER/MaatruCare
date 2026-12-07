import React from 'react';
import { AlertOctagon, PhoneCall, ShieldAlert, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { AppLanguage } from '@/shared/types/unified';
import { useEmergency } from '../EmergencyContext';
import { EMERGENCY_COPY } from '../i18n';

interface EmergencySosButtonProps {
  language: AppLanguage;
  variant?: 'banner' | 'floating' | 'inline';
}

export const EmergencySosButton: React.FC<EmergencySosButtonProps> = ({
  language,
  variant = 'banner',
}) => {
  const navigate = useNavigate();
  const { activeSession, contacts, openSosConfirmation } = useEmergency();
  const copy = EMERGENCY_COPY[language];

  if (variant === 'floating') {
    return (
      <div className="fixed bottom-20 md:bottom-5 left-4 sm:left-6 z-40 pointer-events-none">
        {activeSession ? (
          <button
            type="button"
            onClick={() => navigate('/patient/emergency')}
            aria-label={copy.openEmergencyHub}
            className="pointer-events-auto min-h-[48px] px-4 py-2.5 rounded-2xl bg-[#912018] hover:bg-[#7A1B14] text-white shadow-[var(--shadow-lg)] border-2 border-white/80 inline-flex items-center gap-2 font-extrabold text-xs sm:text-sm tracking-wide cursor-pointer transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B42318] focus-visible:ring-offset-2"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-white animate-pulse shrink-0" aria-hidden="true" />
            <ShieldAlert className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{copy.sosActiveBadge}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={openSosConfirmation}
            aria-label={copy.sosButtonText}
            className="pointer-events-auto min-h-[48px] px-4 py-2.5 rounded-2xl bg-[#B42318] hover:bg-[#912018] active:bg-[#7A1B14] text-white shadow-[var(--shadow-lg)] border border-white/25 inline-flex items-center gap-2 font-extrabold text-xs sm:text-sm tracking-wide cursor-pointer transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B42318] focus-visible:ring-offset-2"
          >
            <AlertOctagon className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{copy.sosButtonText}</span>
          </button>
        )}
      </div>
    );
  }

  if (variant === 'inline') {
    return (
      <button
        type="button"
        onClick={activeSession ? () => navigate('/patient/emergency') : openSosConfirmation}
        className="min-h-[44px] px-4 py-2 rounded-[var(--radius-md)] bg-[#B42318] hover:bg-[#912018] text-white font-extrabold text-sm inline-flex items-center gap-2 shadow-[var(--shadow-sm)] cursor-pointer transition-colors"
      >
        <AlertOctagon className="w-5 h-5 shrink-0" aria-hidden="true" />
        <span>{activeSession ? copy.sosActiveBadge : copy.sosButtonText}</span>
      </button>
    );
  }

  // Home Dashboard Banner Variant
  return (
    <section
      aria-label={copy.sosButtonText}
      className="rounded-[var(--radius-xl)] border border-[#F4B4AE] bg-gradient-to-r from-[#FDECEA] via-[#FFF9F8] to-[#FFFFFF] shadow-[var(--shadow-sm)] p-4 sm:p-5"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-[var(--radius-lg)] bg-[#B42318] text-white flex items-center justify-center shrink-0 shadow-[var(--shadow-xs)]">
            <ShieldAlert className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-lg font-extrabold text-[#912018]">
                {copy.sosButtonText}
              </h2>
              {activeSession && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#B42318] text-white text-xs font-bold">
                  <span className="w-2 h-2 rounded-full bg-white animate-pulse" aria-hidden="true" />
                  {copy.sosActiveBadge}
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] mt-0.5">
              {copy.sosSubtitle}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/patient/emergency')}
            className="min-h-[48px] px-4 py-2.5 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] hover:bg-[var(--color-bg-surface-hover)] text-xs sm:text-sm font-bold text-[var(--color-text-primary)] inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Users className="w-4 h-4 text-[#B42318]" aria-hidden="true" />
            <span>{copy.contactsSectionTitle}</span>
            <span className="px-1.5 py-0.5 rounded-md bg-[#FDECEA] text-[#912018] text-xs font-extrabold tabular-nums">
              {contacts.length}
            </span>
          </button>

          <a
            href="tel:112"
            className="min-h-[48px] px-3.5 py-2.5 rounded-[var(--radius-md)] border border-[#F4B4AE] bg-white hover:bg-[#FDECEA] text-xs sm:text-sm font-bold text-[#912018] inline-flex items-center gap-1.5 transition-colors"
          >
            <PhoneCall className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>112</span>
          </a>

          {activeSession ? (
            <button
              type="button"
              onClick={() => navigate('/patient/emergency')}
              className="min-h-[52px] px-5 py-3 rounded-[var(--radius-md)] bg-[#912018] hover:bg-[#7A1B14] text-white font-extrabold text-sm sm:text-base inline-flex items-center gap-2.5 shadow-[var(--shadow-md)] cursor-pointer transition-colors"
            >
              <ShieldAlert className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{copy.openEmergencyHub}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={openSosConfirmation}
              className="min-h-[52px] px-6 py-3 rounded-[var(--radius-md)] bg-[#B42318] hover:bg-[#912018] active:bg-[#7A1B14] text-white font-extrabold text-sm sm:text-base tracking-wide inline-flex items-center gap-2.5 shadow-[var(--shadow-md)] cursor-pointer transition-colors"
            >
              <AlertOctagon className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{copy.sosButtonText}</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
