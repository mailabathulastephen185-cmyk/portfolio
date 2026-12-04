'use client';

import { useEffect, useRef } from 'react';
import { ensureGsapRegistered, gsap } from '@/lib/gsap';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import styles from './TiltVideoFrame.module.scss';

interface TiltVideoFrameProps {
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function TiltVideoFrame({
  children,
  className = '',
  disabled = false,
}: TiltVideoFrameProps) {
  const outerRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const quickRotateX = useRef<gsap.QuickToFunc | null>(null);
  const quickRotateY = useRef<gsap.QuickToFunc | null>(null);
  const quickZ = useRef<gsap.QuickToFunc | null>(null);
  const quickScale = useRef<gsap.QuickToFunc | null>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const card = cardRef.current;
    if (!card || reducedMotion || disabled) return;

    ensureGsapRegistered();

    const ctx = gsap.context(() => {
      gsap.set(card, {
        transformPerspective: 1000,
        transformOrigin: 'center center',
        transformStyle: 'preserve-3d',
      });

      quickRotateX.current = gsap.quickTo(card, 'rotateX', {
        duration: 0.4,
        ease: 'power3.out',
      });
      quickRotateY.current = gsap.quickTo(card, 'rotateY', {
        duration: 0.4,
        ease: 'power3.out',
      });
      quickZ.current = gsap.quickTo(card, 'z', {
        duration: 0.4,
        ease: 'power3.out',
      });
      quickScale.current = gsap.quickTo(card, 'scale', {
        duration: 0.4,
        ease: 'power3.out',
      });
    });

    return () => {
      quickRotateX.current = null;
      quickRotateY.current = null;
      quickZ.current = null;
      quickScale.current = null;
      ctx.revert();
    };
  }, [disabled, reducedMotion]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const outer = outerRef.current;
    const card = cardRef.current;
    if (!outer || !card || reducedMotion || disabled) return;

    // Disable on touchscreens and mobile viewports (< 768px)
    if (e.pointerType === 'touch' || window.innerWidth < 768) return;

    const isDesktop = window.innerWidth >= 1024;
    const maxTilt = isDesktop ? 12 : 7;
    const liftZ = isDesktop ? 24 : 12;
    const hoverScale = isDesktop ? 1.03 : 1.015;

    const rect = outer.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    // Normalized cursor position from -1 to +1
    const nx = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
    const ny = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);

    // Top (-1) -> +rotateX (tilts backward); Bottom (+1) -> -rotateX (tilts forward)
    // Left (-1) -> -rotateY (tilts left); Right (+1) -> +rotateY (tilts right)
    quickRotateX.current?.(-ny * maxTilt);
    quickRotateY.current?.(nx * maxTilt);
    quickZ.current?.(liftZ);
    quickScale.current?.(hoverScale);

    const glareX = ((nx + 1) * 50).toFixed(1);
    const glareY = ((ny + 1) * 50).toFixed(1);
    const shadowX = (-nx * 24).toFixed(1);
    const shadowY = (26 - ny * 18).toFixed(1);

    card.style.setProperty('--glare-x', `${glareX}%`);
    card.style.setProperty('--glare-y', `${glareY}%`);
    card.style.setProperty('--glare-opacity', '1');
    card.style.setProperty(
      '--tilt-shadow',
      `${shadowX}px ${shadowY}px 60px rgba(0, 0, 0, 0.65)`
    );
  };

  const handlePointerLeave = () => {
    const card = cardRef.current;
    quickRotateX.current?.(0);
    quickRotateY.current?.(0);
    quickZ.current?.(0);
    quickScale.current?.(1);

    if (card) {
      card.style.setProperty('--glare-opacity', '0');
      card.style.setProperty('--tilt-shadow', '0px 18px 42px rgba(0, 0, 0, 0.42)');
    }
  };

  return (
    <div
      ref={outerRef}
      className={`${styles.perspectiveOuter} ${className}`}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div ref={cardRef} className={styles.tiltCard}>
        {children}
        <div className={styles.glareLayer} aria-hidden="true" />
      </div>
    </div>
  );
}
