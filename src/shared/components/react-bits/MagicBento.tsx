import React, { useCallback, useEffect, useRef, useState } from 'react';
import { HeartHandshake, type LucideIcon } from 'lucide-react';

export interface MagicBentoItem {
  id: string;
  title: string;
  description: string;
  meta: string;
  metaTabular?: boolean;
  icon: LucideIcon;
  tone?: 'brand' | 'accent' | 'tinted';
  span?: 'default' | 'wide';
  image?: {
    src: string;
    alt: string;
    fallbackLabel: string;
  };
}

interface MagicBentoProps {
  items: MagicBentoItem[];
  className?: string;
}

const BentoMedia: React.FC<{
  src: string;
  alt: string;
  fallbackLabel: string;
}> = ({ src, alt, fallbackLabel }) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className="w-full h-full min-h-[190px] flex flex-col items-center justify-center gap-2.5 bg-gradient-to-br from-[var(--color-berry-50)] via-[var(--color-neutral-100)] to-[var(--color-berry-100)] text-[var(--color-text-brand)] p-6 text-center"
      >
        <HeartHandshake className="w-9 h-9 opacity-75" aria-hidden="true" />
        <span className="text-xs font-semibold text-[var(--color-text-secondary)]">
          {fallbackLabel}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full h-full object-cover object-center"
    />
  );
};

/**
 * Lightweight React Bits MagicBento variant (TypeScript + Tailwind + pure CSS).
 * Uses rAF-throttled CSS custom property updates for subtle berry proximity sheen
 * across nearby cards on desktop fine pointers only (no WebGL, particles, or GSAP).
 * Automatically inert on touch devices and when prefers-reduced-motion is enabled.
 */
export const MagicBento: React.FC<MagicBentoProps> = ({ items, className = '' }) => {
  const gridRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);
  const rafRef = useRef<number | null>(null);
  const pointerEnabledRef = useRef<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const fineHover = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      pointerEnabledRef.current = fineHover.matches && !reduced.matches;
    };
    sync();
    fineHover.addEventListener('change', sync);
    reduced.addEventListener('change', sync);
    return () => {
      fineHover.removeEventListener('change', sync);
      reduced.removeEventListener('change', sync);
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const handlePointerMove = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    if (!pointerEnabledRef.current || event.pointerType !== 'mouse') return;
    const clientX = event.clientX;
    const clientY = event.clientY;
    if (rafRef.current !== null) return;

    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const cards = cardRefs.current;
      const proximityRadius = 320;
      for (let i = 0; i < cards.length; i++) {
        const card = cards[i];
        if (!card) continue;
        const rect = card.getBoundingClientRect();
        const relX = clientX - rect.left;
        const relY = clientY - rect.top;
        const nearestX = Math.max(0, Math.min(relX, rect.width));
        const nearestY = Math.max(0, Math.min(relY, rect.height));
        const distance = Math.hypot(relX - nearestX, relY - nearestY);

        if (distance <= proximityRadius) {
          card.style.setProperty('--rb-spot-x', `${relX}px`);
          card.style.setProperty('--rb-spot-y', `${relY}px`);
          card.dataset.spotActive = 'true';
        } else if (card.dataset.spotActive === 'true') {
          card.dataset.spotActive = 'false';
        }
      }
    });
  }, []);

  const handlePointerLeave = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    for (let i = 0; i < cardRefs.current.length; i++) {
      const card = cardRefs.current[i];
      if (card && card.dataset.spotActive === 'true') {
        card.dataset.spotActive = 'false';
      }
    }
  }, []);

  return (
    <div
      ref={gridRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 lg:gap-6 items-stretch ${className}`.trim()}
    >
      {items.map((item, idx) => {
        const Icon = item.icon;
        const isWide = item.span === 'wide' && Boolean(item.image);
        const isTinted = item.tone === 'tinted';
        const isAccent = item.tone === 'accent';

        const surfaceClass = isTinted
          ? 'border-[var(--color-berry-200)] bg-gradient-to-br from-[var(--color-berry-50)] via-[var(--color-bg-surface)] to-[var(--color-bg-surface)]'
          : 'border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)]';

        const iconClass = isAccent
          ? 'bg-[var(--color-bg-accent-subtle)] text-[var(--color-text-on-accent)]'
          : 'bg-[var(--color-bg-brand-subtle)] text-[var(--color-text-brand)]';

        if (isWide && item.image) {
          return (
            <article
              key={item.id}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              data-spot-active="false"
              className={`rb-bento-card relative md:col-span-2 lg:col-span-2 rounded-[var(--radius-xl)] border ${surfaceClass} overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch transition-[border-color,box-shadow] duration-200`}
            >
              <span
                aria-hidden="true"
                className="rb-spotlight-overlay absolute inset-0 rounded-[inherit] z-0"
                style={
                  {
                    '--rb-spot-color': 'rgba(144, 44, 78, 0.065)',
                  } as React.CSSProperties
                }
              />
              <div className="relative z-10 lg:col-span-5 min-h-[200px] lg:min-h-full bg-[var(--color-bg-surface-subtle)]">
                <BentoMedia
                  src={item.image.src}
                  alt={item.image.alt}
                  fallbackLabel={item.image.fallbackLabel}
                />
              </div>
              <div className="relative z-10 lg:col-span-7 p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className={`w-10 h-10 rounded-[var(--radius-md)] ${iconClass} flex items-center justify-center shrink-0`}
                    >
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <span className="text-xs font-bold text-[var(--color-text-brand)]/75 tabular-nums">
                      0{idx + 1}
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-[var(--color-text-primary)]">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm text-[var(--color-text-secondary)] leading-relaxed">
                    {item.description}
                  </p>
                </div>
                <p
                  className={`mt-5 pt-3.5 border-t border-[var(--color-border-subtle)] text-xs font-semibold text-[var(--color-text-tertiary)] ${
                    item.metaTabular ? 'tabular-nums' : ''
                  }`}
                >
                  {item.meta}
                </p>
              </div>
            </article>
          );
        }

        return (
          <article
            key={item.id}
            ref={(el) => {
              cardRefs.current[idx] = el;
            }}
            data-spot-active="false"
            className={`rb-bento-card relative rounded-[var(--radius-xl)] border ${surfaceClass} p-6 overflow-hidden transition-[border-color,box-shadow] duration-200`}
          >
            <span
              aria-hidden="true"
              className="rb-bento-glow absolute -inset-px rounded-[inherit] z-0"
              style={{
                mask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                maskComposite: 'exclude',
                WebkitMaskComposite: 'xor',
                padding: '1.5px',
              }}
            />
            <span
              aria-hidden="true"
              className="rb-spotlight-overlay absolute inset-0 rounded-[inherit] z-0"
              style={
                {
                  '--rb-spot-color': isTinted
                    ? 'rgba(199, 98, 135, 0.11)'
                    : 'rgba(144, 44, 78, 0.07)',
                } as React.CSSProperties
              }
            />
            <div className="relative z-10 h-full flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span
                    className={`w-10 h-10 rounded-[var(--radius-md)] ${iconClass} flex items-center justify-center shrink-0`}
                  >
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-bold text-[var(--color-text-brand)]/70 tabular-nums">
                    0{idx + 1}
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-bold text-[var(--color-text-primary)]">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-sm text-[var(--color-text-secondary)] leading-relaxed">
                  {item.description}
                </p>
              </div>
              <p
                className={`mt-5 pt-3.5 border-t border-[var(--color-border-subtle)] text-xs font-semibold text-[var(--color-text-tertiary)] ${
                  item.metaTabular ? 'tabular-nums' : ''
                }`}
              >
                {item.meta}
              </p>
            </div>
          </article>
        );
      })}
    </div>
  );
};

export default MagicBento;
