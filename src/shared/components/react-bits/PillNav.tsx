import React from 'react';
import type { LucideIcon } from 'lucide-react';

export interface PillNavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
  onSelect: () => void;
}

interface PillNavProps {
  items: PillNavItem[];
  ariaLabel: string;
  className?: string;
}

/**
 * Lightweight React Bits PillNav variant adapted for compact mobile thumb-zone
 * portal navigation (TypeScript + Tailwind + pure CSS translate3d pill indicator).
 * Designed to fit cleanly from 360px upward with >= 48px touch target height.
 */
export const PillNav: React.FC<PillNavProps> = ({
  items,
  ariaLabel,
  className = '',
}) => {
  if (items.length === 0) return null;

  const activeIndex = items.findIndex((item) => item.active);
  const hasActive = activeIndex >= 0;

  return (
    <div
      className={`md:hidden fixed bottom-0 left-0 right-0 z-30 pointer-events-none px-2 pb-[max(0.375rem,env(safe-area-inset-bottom))] pt-1 ${className}`.trim()}
    >
      <nav
        aria-label={ariaLabel}
        className="pointer-events-auto max-w-md mx-auto rounded-2xl border border-[var(--color-berry-200)]/90 bg-[var(--color-bg-surface)]/95 backdrop-blur-md shadow-[0_6px_20px_rgba(31,26,24,0.10)] p-1"
      >
        <div
          className="relative grid items-center"
          style={{
            gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))`,
          }}
        >
          {hasActive && (
            <span
              aria-hidden="true"
              className="rb-pill-indicator absolute inset-y-0 left-0 p-0.5 pointer-events-none"
              style={
                {
                  '--rb-pill-count': items.length,
                  '--rb-pill-index': activeIndex,
                } as React.CSSProperties
              }
            >
              <span className="block w-full h-full rounded-xl bg-[var(--color-bg-brand-subtle)] border border-[var(--color-berry-200)]" />
            </span>
          )}

          {items.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={item.active ? 'page' : undefined}
                onClick={item.onSelect}
                className={`relative z-10 min-h-[48px] min-w-0 rounded-xl flex flex-col items-center justify-center gap-0.5 px-1 text-[10.5px] leading-tight transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-berry-600)] ${
                  item.active
                    ? 'font-bold text-[var(--color-text-brand)]'
                    : 'font-semibold text-[var(--color-text-secondary)] active:text-[var(--color-text-primary)]'
                }`}
              >
                <Icon
                  className={`w-[18px] h-[18px] shrink-0 transition-transform duration-150 ${
                    item.active ? 'scale-[1.06]' : ''
                  }`}
                  strokeWidth={item.active ? 2.25 : 1.9}
                  aria-hidden="true"
                />
                <span className="truncate max-w-full px-0.5">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
