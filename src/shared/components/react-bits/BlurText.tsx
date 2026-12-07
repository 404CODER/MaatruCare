import React, { useEffect, useRef, useState } from 'react';

interface BlurTextProps {
  text: string;
  /** Semantic element to render. Defaults to 'h1'. */
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span';
  /** Delay between each animated word in ms (kept short for crisp reading). */
  delayMs?: number;
  /** Play immediately on mount for above-the-fold headlines without waiting for IO. */
  immediate?: boolean;
  className?: string;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Lightweight React Bits BlurText variant (TypeScript + Tailwind + pure CSS).
 * Animates each word once on reveal using compositor properties only
 * (opacity, transform, filter). Accessible as a single heading for screen readers.
 */
export const BlurText: React.FC<BlurTextProps> = ({
  text,
  as: Tag = 'h1',
  delayMs = 55,
  immediate = true,
  className = '',
}) => {
  const hostRef = useRef<HTMLElement | null>(null);
  const [reduced] = useState<boolean>(prefersReducedMotion);
  const [triggered, setTriggered] = useState<boolean>(immediate || reduced);

  useEffect(() => {
    if (triggered || reduced) return;
    const node = hostRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setTriggered(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setTriggered(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [triggered, reduced]);

  if (reduced) {
    return <Tag className={className}>{text}</Tag>;
  }

  const words = text.trim().split(/\s+/);

  return (
    <Tag
      ref={hostRef as React.RefObject<never>}
      aria-label={text}
      className={className}
    >
      {words.map((word, index) => (
        <React.Fragment key={`${word}-${index}`}>
          <span
            aria-hidden="true"
            className={triggered ? 'rb-blur-word' : 'inline-block opacity-0'}
            style={
              triggered
                ? ({ '--rb-delay': `${index * delayMs}ms` } as React.CSSProperties)
                : undefined
            }
          >
            {word}
          </span>
          {index < words.length - 1 ? ' ' : null}
        </React.Fragment>
      ))}
    </Tag>
  );
};
