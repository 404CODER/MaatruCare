import React, { useEffect, useRef, useState } from 'react';

interface FadeContentProps {
  children: React.ReactNode;
  /** Optional stagger delay in milliseconds (kept subtle, e.g. 0-120ms). */
  delayMs?: number;
  /** IntersectionObserver threshold. Defaults to 0.12. */
  threshold?: number;
  className?: string;
}

function shouldStartVisible(): boolean {
  if (typeof window === 'undefined') return true;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return true;
  if (typeof IntersectionObserver === 'undefined') return true;
  return false;
}

/**
 * Lightweight React Bits FadeContent variant (TypeScript + Tailwind + pure CSS).
 * One-shot entrance animation using opacity and translate3d only.
 * Disconnects IntersectionObserver immediately after first reveal.
 */
export const FadeContent: React.FC<FadeContentProps> = ({
  children,
  delayMs = 0,
  threshold = 0.12,
  className = '',
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState<boolean>(shouldStartVisible);

  useEffect(() => {
    if (visible) return;
    const node = ref.current;
    if (!node) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold, rootMargin: '0px 0px -32px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [visible, threshold]);

  return (
    <div
      ref={ref}
      data-visible={visible ? 'true' : 'false'}
      className={`rb-fade-content ${className}`.trim()}
      style={
        delayMs > 0
          ? ({ '--rb-fade-delay': `${delayMs}ms` } as React.CSSProperties)
          : undefined
      }
    >
      {children}
    </div>
  );
};
