import React, { useCallback, useRef } from 'react';

interface SpotlightCardProps {
  children: React.ReactNode;
  as?: 'article' | 'div' | 'li';
  /** Radial tint colour; defaults to subtle MaatruCare berry wash. */
  spotlightColor?: string;
  className?: string;
}

/**
 * Lightweight React Bits SpotlightCard variant (TypeScript + Tailwind + CSS vars).
 * Updates pointer coordinates directly on the DOM node (zero React re-renders).
 * Hover spotlight is strictly gated to desktop fine pointers (disabled on touch)
 * and hidden under prefers-reduced-motion.
 */
export const SpotlightCard: React.FC<SpotlightCardProps> = ({
  children,
  as: Tag = 'article',
  spotlightColor = 'rgba(144, 44, 78, 0.085)',
  className = '',
}) => {
  const cardRef = useRef<HTMLElement | null>(null);

  const handlePointerMove = useCallback((event: React.PointerEvent<HTMLElement>) => {
    if (event.pointerType !== 'mouse') return;
    const node = cardRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    node.style.setProperty('--rb-spot-x', `${event.clientX - rect.left}px`);
    node.style.setProperty('--rb-spot-y', `${event.clientY - rect.top}px`);
    if (node.dataset.spotActive !== 'true') {
      node.dataset.spotActive = 'true';
    }
  }, []);

  const handlePointerLeave = useCallback(() => {
    const node = cardRef.current;
    if (!node) return;
    node.dataset.spotActive = 'false';
  }, []);

  return (
    <Tag
      ref={cardRef as React.RefObject<never>}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      data-spot-active="false"
      style={{ '--rb-spot-color': spotlightColor } as React.CSSProperties}
      className={`rb-spotlight-card relative overflow-hidden transition-[border-color,box-shadow] duration-200 ${className}`.trim()}
    >
      <span
        aria-hidden="true"
        className="rb-spotlight-overlay absolute inset-0 rounded-[inherit] z-0"
      />
      <div className="relative z-10 h-full w-full flex flex-col justify-between">
        {children}
      </div>
    </Tag>
  );
};
