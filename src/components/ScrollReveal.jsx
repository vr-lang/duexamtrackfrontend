import { useEffect, useRef, useState } from 'react';

const HAS_VIEW_TIMELINE =
  typeof window !== 'undefined' &&
  typeof CSS !== 'undefined' &&
  typeof CSS.supports === 'function' &&
  CSS.supports('(animation-timeline: view()) and (animation-range: entry)');

const PREFERS_MOTION =
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: no-preference)').matches;

/**
 * Scroll-triggered container animation.
 * Uses native CSS View Timeline (`animation-timeline: view()`) where supported,
 * and falls back cleanly to IntersectionObserver in other browsers while never
 * leaving content hidden when reduced motion is preferred.
 */
export default function ScrollReveal({
  as: Tag = 'div',
  children,
  className = '',
  variant = 'up',
  delay = 0,
  ...rest
}) {
  const ref = useRef(null);
  const [fallbackState, setFallbackState] = useState('static'); // 'static' | 'pending' | 'shown'

  useEffect(() => {
    const el = ref.current;
    if (!el || HAS_VIEW_TIMELINE || !PREFERS_MOTION) {
      return undefined;
    }

    const rect = el.getBoundingClientRect();
    // Already visible above or inside initial viewport: keep visible immediately
    if (rect.top < window.innerHeight * 0.94) {
      setFallbackState('shown');
      return undefined;
    }

    setFallbackState('pending');

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setFallbackState('shown');
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const variantClass =
    variant === 'left'
      ? 'neo-reveal-left'
      : variant === 'right'
      ? 'neo-reveal-right'
      : variant === 'pop'
      ? 'neo-reveal-pop'
      : 'neo-reveal-up';

  const stateClass =
    fallbackState === 'pending'
      ? 'neo-io-pending'
      : fallbackState === 'shown'
      ? 'neo-io-shown'
      : '';

  const style =
    delay > 0 ? { '--reveal-delay': `${delay}ms`, ...rest.style } : rest.style;

  return (
    <Tag
      ref={ref}
      className={`neo-scroll-reveal ${variantClass} ${stateClass} ${className}`.trim()}
      {...rest}
      style={style}
    >
      {children}
    </Tag>
  );
}
