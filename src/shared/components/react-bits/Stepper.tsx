import React, { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';

export interface StepItem {
  id: string;
  label: string;
  shortLabel?: string;
  content: React.ReactNode;
}

interface StepperProps {
  steps: StepItem[];
  initialStep?: number;
  backLabel?: string;
  nextLabel?: string;
  completeLabel?: string;
  /** Optional explicit complete handler; when omitted in a <form>, final button submits. */
  onComplete?: () => void;
  /** Render the final button as type="submit" so native form submission works. */
  submitOnComplete?: boolean;
  /** Allow clicking directly on any step indicator (useful when editing saved profiles). */
  allowStepJump?: boolean;
  className?: string;
}

/**
 * Lightweight React Bits Stepper variant (TypeScript + Tailwind + pure CSS).
 * Uses GPU scaleX progress track and short translate3d/opacity panel reveals.
 */
export const Stepper: React.FC<StepperProps> = ({
  steps,
  initialStep = 0,
  backLabel = 'Back',
  nextLabel = 'Continue',
  completeLabel = 'Finish',
  onComplete,
  submitOnComplete = false,
  allowStepJump = true,
  className = '',
}) => {
  const safeInitial = Math.max(0, Math.min(initialStep, Math.max(0, steps.length - 1)));
  const [currentIndex, setCurrentIndex] = useState<number>(safeInitial);
  const directionRef = useRef<1 | -1>(1);

  if (steps.length === 0) return null;

  const isFirst = currentIndex === 0;
  const isLast = currentIndex === steps.length - 1;
  const progress = steps.length > 1 ? currentIndex / (steps.length - 1) : 1;
  const activeStep = steps[currentIndex];

  const goTo = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(nextIdx, steps.length - 1));
    if (clamped === currentIndex) return;
    directionRef.current = clamped > currentIndex ? 1 : -1;
    setCurrentIndex(clamped);
  };

  return (
    <div
      className={`rounded-[var(--radius-xl)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] shadow-[var(--shadow-sm)] overflow-hidden ${className}`.trim()}
    >
      {/* Step Indicators */}
      <div className="px-4 sm:px-6 pt-5 pb-4 border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-surface-subtle)]">
        <div className="relative">
          {/* Connecting baseline track behind circles */}
          <div
            aria-hidden="true"
            className="absolute top-4 sm:top-[18px] left-6 right-6 h-0.5 bg-[var(--color-neutral-200)] rounded-full overflow-hidden"
          >
            <div
              className="rb-stepper-fill h-full w-full bg-[var(--color-berry-600)]"
              style={{ '--rb-step-progress': progress } as React.CSSProperties}
            />
          </div>

          <ol
            aria-label="Setup steps"
            className="relative z-10 grid gap-2"
            style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
          >
            {steps.map((step, index) => {
              const isActive = index === currentIndex;
              const isCompleted = index < currentIndex;
              const canClick = allowStepJump || index <= currentIndex;

              return (
                <li key={step.id} className="flex flex-col items-center text-center min-w-0">
                  <button
                    type="button"
                    disabled={!canClick}
                    onClick={() => goTo(index)}
                    aria-current={isActive ? 'step' : undefined}
                    className={`group flex flex-col items-center gap-1.5 min-w-0 max-w-full rounded-[var(--radius-md)] px-1 py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-berry-600)] ${
                      canClick ? 'cursor-pointer' : 'cursor-default'
                    }`}
                  >
                    <span
                      className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full text-xs sm:text-sm font-bold inline-flex items-center justify-center tabular-nums transition-colors border ${
                        isActive
                          ? 'bg-[var(--color-berry-600)] border-[var(--color-berry-600)] text-white shadow-[var(--shadow-xs)]'
                          : isCompleted
                            ? 'bg-[var(--color-bg-brand-subtle)] border-[var(--color-berry-400)] text-[var(--color-text-brand)]'
                            : 'bg-[var(--color-bg-surface)] border-[var(--color-border-subtle)] text-[var(--color-text-secondary)] group-hover:border-[var(--color-berry-300)]'
                      }`}
                    >
                      {isCompleted ? (
                        <Check className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        index + 1
                      )}
                    </span>
                    <span
                      className={`text-[11px] sm:text-xs font-semibold leading-tight max-w-full truncate ${
                        isActive
                          ? 'text-[var(--color-text-brand)]'
                          : isCompleted
                            ? 'text-[var(--color-text-primary)]'
                            : 'text-[var(--color-text-secondary)]'
                      }`}
                    >
                      <span className="sm:hidden">{step.shortLabel || step.label}</span>
                      <span className="hidden sm:inline">{step.label}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      {/* Active Step Panel */}
      <div className="p-5 sm:p-6">
        <div
          key={activeStep.id}
          className="rb-step-panel"
          style={
            {
              '--rb-step-offset': directionRef.current > 0 ? '12px' : '-12px',
            } as React.CSSProperties
          }
        >
          {activeStep.content}
        </div>
      </div>

      {/* Step Footer Controls */}
      <div className="px-5 sm:px-6 py-4 border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-surface-subtle)] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {!isFirst ? (
            <button
              type="button"
              onClick={() => goTo(currentIndex - 1)}
              className="mhc-btn-secondary min-h-[44px] px-4 py-2 text-sm inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{backLabel}</span>
            </button>
          ) : (
            <span className="text-xs font-semibold text-[var(--color-text-tertiary)] tabular-nums">
              Step {currentIndex + 1} of {steps.length}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          {!isFirst && (
            <span className="hidden sm:inline text-xs font-semibold text-[var(--color-text-tertiary)] tabular-nums">
              Step {currentIndex + 1} of {steps.length}
            </span>
          )}

          {isLast ? (
            <button
              type={submitOnComplete ? 'submit' : 'button'}
              onClick={submitOnComplete ? undefined : onComplete}
              className="mhc-btn-primary min-h-[44px] px-5 py-2.5 text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <span>{completeLabel}</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => goTo(currentIndex + 1)}
              className="mhc-btn-primary min-h-[44px] px-5 py-2.5 text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <span>{nextLabel}</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
