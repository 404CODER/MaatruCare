import React from 'react';
import { AlertTriangle, PhoneCall } from 'lucide-react';
import type { AppLanguage } from '@/shared/types/unified';
import { EMERGENCY_COPY } from '../i18n';
import { INDIA_EMERGENCY_NUMBERS } from '../utils/emergencyHelpers';

interface EmergencyWarningSignsProps {
  language: AppLanguage;
}

export const EmergencyWarningSigns: React.FC<EmergencyWarningSignsProps> = ({
  language,
}) => {
  const copy = EMERGENCY_COPY[language];

  return (
    <section
      aria-labelledby="emergency-warning-signs-heading"
      className="mhc-card p-5 sm:p-6 border-l-4 border-l-[#B42318] space-y-4"
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-[var(--radius-md)] bg-[#FDECEA] text-[#B42318] flex items-center justify-center shrink-0">
          <AlertTriangle className="w-5 h-5" aria-hidden="true" />
        </div>
        <div>
          <h2
            id="emergency-warning-signs-heading"
            className="text-base sm:text-lg font-extrabold text-[var(--color-text-primary)]"
          >
            {copy.warningSignsTitle}
          </h2>
          <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] mt-0.5 leading-relaxed">
            {copy.warningSignsInstruction}
          </p>
        </div>
      </div>

      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {copy.warningSigns.map((sign) => (
          <li
            key={sign}
            className="p-3 rounded-[var(--radius-md)] bg-[#FDFBFA] border border-[var(--color-border-subtle)] flex items-start gap-2.5 text-xs sm:text-sm text-[var(--color-text-primary)] font-medium"
          >
            <span
              className="w-2 h-2 rounded-full bg-[#B42318] mt-1.5 shrink-0"
              aria-hidden="true"
            />
            <span>{sign}</span>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        <a
          href={`tel:${INDIA_EMERGENCY_NUMBERS.unifiedHelpline}`}
          className="min-h-[44px] px-4 py-2 rounded-[var(--radius-md)] bg-[#B42318] hover:bg-[#912018] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors"
        >
          <PhoneCall className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{copy.callHelplineBtn}</span>
        </a>
        <a
          href={`tel:${INDIA_EMERGENCY_NUMBERS.ambulance}`}
          className="min-h-[44px] px-4 py-2 rounded-[var(--radius-md)] border border-[#B42318] bg-[#FDECEA] hover:bg-[#FADBD8] text-[#912018] text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors"
        >
          <PhoneCall className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{copy.callAmbulanceBtn}</span>
        </a>
      </div>
    </section>
  );
};
