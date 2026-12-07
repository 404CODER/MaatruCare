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

  const cardHeading =
    language === 'hi'
      ? 'आपातकालीन सहायता'
      : language === 'kn'
        ? 'ತುರ್ತು ಸಹಾಯ'
        : 'Emergency Assistance';

  const helplinePrefix =
    language === 'hi'
      ? 'हेल्पलाइन:'
      : language === 'kn'
        ? 'ಸಹಾಯವಾಣಿ:'
        : 'Helplines:';

  // Compact Home Dashboard Banner Variant (single primary SOS CTA)
  return (
    <section
      aria-label={cardHeading}
      className="rounded-[var(--radius-lg)] border border-[#F1C6C2] bg-[#FFF9F8] px-4 py-3.5 sm:px-5 sm:py-4"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-[var(--radius-md)] bg-[#FDECEA] border border-[#F4C4BF] text-[#B42318] flex items-center justify-center shrink-0 mt-0.5">
            <ShieldAlert className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <h2 className="text-sm sm:text-base font-extrabold text-[#7A1B14]">
                {cardHeading}
              </h2>
              {activeSession && (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#B42318]">
                  <span className="w-2 h-2 rounded-full bg-[#B42318] animate-pulse shrink-0" aria-hidden="true" />
                  <span>{copy.sosActiveBadge}</span>
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] leading-snug">
              {copy.sosSubtitle}
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-xs text-[var(--color-text-secondary)]">
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Users className="w-3.5 h-3.5 text-[#912018] shrink-0" aria-hidden="true" />
                <span>
                  {copy.contactsSectionTitle}:{' '}
                  <strong className="font-bold text-[var(--color-text-primary)]">{contacts.length}</strong>
                </span>
              </span>
              <span aria-hidden="true" className="text-[var(--color-neutral-300)]">
                ·
              </span>
              <span className="inline-flex items-center gap-2">
                <span>{helplinePrefix}</span>
                <a
                  href="tel:108"
                  className="inline-flex items-center gap-1 font-bold text-[#912018] hover:underline tabular-nums whitespace-nowrap"
                >
                  <PhoneCall className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>108</span>
                </a>
                <span aria-hidden="true" className="text-[var(--color-neutral-300)]">
                  /
                </span>
                <a
                  href="tel:112"
                  className="inline-flex items-center gap-1 font-bold text-[#912018] hover:underline tabular-nums whitespace-nowrap"
                >
                  <PhoneCall className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>112</span>
                </a>
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0 lg:pl-4">
          <button
            type="button"
            onClick={() => navigate('/patient/emergency')}
            className="min-h-[42px] px-3.5 py-2 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] hover:bg-[var(--color-bg-surface-hover)] text-xs sm:text-sm font-semibold text-[var(--color-text-primary)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <Users className="w-4 h-4 text-[var(--color-text-secondary)] shrink-0" aria-hidden="true" />
            <span>{copy.contactsSectionTitle}</span>
            <span className="text-[var(--color-text-secondary)] tabular-nums">({contacts.length})</span>
          </button>

          {activeSession ? (
            <button
              type="button"
              onClick={() => navigate('/patient/emergency')}
              className="min-h-[42px] px-4 py-2 rounded-[var(--radius-md)] bg-[#912018] hover:bg-[#7A1B14] text-white font-bold text-xs sm:text-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0 shadow-[var(--shadow-xs)] cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B42318] focus-visible:ring-offset-2"
            >
              <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{copy.openEmergencyHub}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={openSosConfirmation}
              className="min-h-[42px] px-4 py-2 rounded-[var(--radius-md)] bg-[#B42318] hover:bg-[#912018] active:bg-[#7A1B14] text-white font-bold text-xs sm:text-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0 shadow-[var(--shadow-xs)] cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B42318] focus-visible:ring-offset-2"
            >
              <AlertOctagon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{copy.sosButtonText}</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
