import React, { useState } from 'react';
import {
  AlertOctagon,
  Ambulance,
  Loader2,
  PhoneCall,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { AppLanguage } from '@/shared/types/unified';
import { useEmergency } from '../EmergencyContext';
import { EMERGENCY_COPY } from '../i18n';
import type { EmergencyCategory } from '../types';
import {
  EMERGENCY_CATEGORY_OPTIONS,
  INDIA_EMERGENCY_NUMBERS,
} from '../utils/emergencyHelpers';

interface EmergencyConfirmationModalProps {
  language: AppLanguage;
}

export const EmergencyConfirmationModal: React.FC<EmergencyConfirmationModalProps> = ({
  language,
}) => {
  const navigate = useNavigate();
  const {
    isConfirmModalOpen,
    activatingSos,
    closeSosConfirmation,
    activateEmergencySos,
  } = useEmergency();
  const [selectedCategory, setSelectedCategory] = useState<EmergencyCategory | null>(null);

  if (!isConfirmModalOpen) return null;

  const copy = EMERGENCY_COPY[language];

  const handleConfirmSos = async () => {
    await activateEmergencySos(selectedCategory);
    setSelectedCategory(null);
    navigate('/patient/emergency');
  };

  const handleCancel = () => {
    setSelectedCategory(null);
    closeSosConfirmation();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="sos-confirm-title"
      aria-describedby="sos-confirm-subtitle"
    >
      <div className="w-full max-w-lg rounded-[var(--radius-xl)] bg-[var(--color-bg-surface)] border-2 border-[#B42318] shadow-[var(--shadow-xl)] overflow-hidden mhc-fade-up">
        {/* Urgent Header */}
        <div className="bg-[#B42318] text-white px-5 py-4 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-6 h-6 text-white" aria-hidden="true" />
            </div>
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-white/90 block">
                {copy.sosButtonText}
              </span>
              <h2 id="sos-confirm-title" className="text-lg sm:text-xl font-extrabold leading-snug mt-0.5">
                {copy.confirmTitle}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCancel}
            aria-label={copy.cancelBtn}
            className="min-h-[40px] min-w-[40px] rounded-xl text-white/90 hover:bg-white/15 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          <p id="sos-confirm-subtitle" className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
            {copy.confirmSubtitle}
          </p>

          {/* Optional Emergency Category (non-blocking) */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-[var(--color-text-secondary)]">
              {copy.optionalCategoryLabel}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {EMERGENCY_CATEGORY_OPTIONS.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory((prev) => (prev === cat ? null : cat))}
                    className={`min-h-[36px] px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#FDECEA] border-[#B42318] text-[#912018]'
                        : 'bg-[var(--color-bg-surface-subtle)] border-[var(--color-border-subtle)] text-[var(--color-text-secondary)] hover:border-[#B42318]'
                    }`}
                  >
                    {copy.emergencyCategories[cat]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4 Large Touch-Friendly Options */}
          <div className="space-y-3">
            <button
              type="button"
              disabled={activatingSos}
              onClick={() => void handleConfirmSos()}
              className="w-full min-h-[56px] px-5 py-3.5 rounded-[var(--radius-md)] bg-[#B42318] hover:bg-[#912018] active:bg-[#7A1B14] text-white font-extrabold text-base inline-flex items-center justify-center gap-2.5 shadow-[var(--shadow-md)] cursor-pointer disabled:opacity-60 transition-colors"
            >
              {activatingSos ? (
                <Loader2 className="w-5 h-5 animate-spin shrink-0" aria-hidden="true" />
              ) : (
                <AlertOctagon className="w-5 h-5 shrink-0" aria-hidden="true" />
              )}
              <span>{copy.activateSosBtn}</span>
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <a
                href={`tel:${INDIA_EMERGENCY_NUMBERS.unifiedHelpline}`}
                className="min-h-[52px] px-4 py-3 rounded-[var(--radius-md)] border-2 border-[#B42318] bg-[#FDECEA] hover:bg-[#FADBD8] text-[#912018] font-bold text-sm inline-flex items-center justify-center gap-2 text-center transition-colors"
              >
                <PhoneCall className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{copy.callHelplineBtn}</span>
              </a>

              <a
                href={`tel:${INDIA_EMERGENCY_NUMBERS.ambulance}`}
                className="min-h-[52px] px-4 py-3 rounded-[var(--radius-md)] border-2 border-[#B42318] bg-[#FDECEA] hover:bg-[#FADBD8] text-[#912018] font-bold text-sm inline-flex items-center justify-center gap-2 text-center transition-colors"
              >
                <Ambulance className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{copy.callAmbulanceBtn}</span>
              </a>
            </div>

            <button
              type="button"
              onClick={handleCancel}
              className="w-full min-h-[48px] px-4 py-2.5 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] hover:bg-[var(--color-bg-surface-hover)] text-sm font-bold text-[var(--color-text-secondary)] cursor-pointer transition-colors"
            >
              {copy.cancelBtn}
            </button>
          </div>

          <p className="text-[11px] text-[var(--color-text-tertiary)] leading-relaxed border-t border-[var(--color-border-subtle)] pt-3">
            {copy.diallerNotice}
          </p>
        </div>
      </div>
    </div>
  );
};
