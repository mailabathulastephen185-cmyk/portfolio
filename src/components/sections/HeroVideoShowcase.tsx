'use client';

import { forwardRef, useCallback, useEffect, useRef, useState } from 'react';
import { ensureGsapRegistered, gsap } from '@/lib/gsap';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { TiltVideoFrame } from '@/components/ui/TiltVideoFrame';
import styles from './HeroVideoShowcase.module.scss';

export interface HeroGalleryCard {
  id: string;
  number: string;
  title: string;
  sources: string[];
  slot: 'left' | 'center' | 'topRight' | 'farRight';
}

export const HERO_GALLERY_CARDS: HeroGalleryCard[] = [
  {
    id: 'card-01',
    number: '01 / 04',
    title: 'AI Motion Reel',
    sources: ['/videos/ai/video-02.mp4'],
    slot: 'left',
  },
  {
    id: 'card-02',
    number: '02 / 04',
    title: 'Featured Showcase',
    sources: ['/videos/hero-portrait.mp4', '/videos/ai/video-01.mp4'],
    slot: 'center',
  },
  {
    id: 'card-03',
    number: '03 / 04',
    title: 'AI Visual Study',
    sources: ['/videos/ai/video-04.mp4'],
    slot: 'topRight',
  },
  {
    id: 'card-04',
    number: '04 / 04',
    title: 'AI Concept Reel',
    sources: ['/videos/ai/video-05.mp4'],
    slot: 'farRight',
  },
];

interface HeroVideoShowcaseProps {
  activeIdx: number;
  onSelectCard: (idx: number) => void;
}

export const HeroVideoShowcase = forwardRef<HTMLDivElement, HeroVideoShowcaseProps>(
  function HeroVideoShowcase({ activeIdx, onSelectCard }, ref) {
    const galleryRef = useRef<HTMLDivElement>(null);
    const cardWrapRefs = useRef<(HTMLDivElement | null)[]>([]);
    const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
    const glowRef = useRef<HTMLDivElement>(null);
    const arcsRef = useRef<SVGSVGElement>(null);
    const isInViewRef = useRef(true);
    const reducedMotion = useReducedMotion();

    const [pausedMap, setPausedMap] = useState<Record<number, boolean>>({});

    // Assign forwarded ref + internal galleryRef
    const setRootRef = useCallback(
      (node: HTMLDivElement | null) => {
        galleryRef.current = node;
        if (typeof ref === 'function') {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      },
      [ref]
    );

    // 1. Staggered 3D entrance + independent subtle floating motion + golden light reveal
    useEffect(() => {
      const gallery = galleryRef.current;
      if (!gallery || reducedMotion) return;

      ensureGsapRegistered();

      const ctx = gsap.context(() => {
        const cards = cardWrapRefs.current.filter((el): el is HTMLDivElement => Boolean(el));

        if (glowRef.current) {
          gsap.fromTo(
            glowRef.current,
            { opacity: 0, scale: 0.85 },
            { opacity: 1, scale: 1, duration: 1.4, delay: 0.2, ease: 'power3.out' }
          );
        }

        if (arcsRef.current) {
          gsap.fromTo(
            arcsRef.current,
            { opacity: 0, rotate: -4 },
            { opacity: 1, rotate: 0, duration: 1.5, delay: 0.25, ease: 'power3.out' }
          );
        }

        // Staggered entrance with central featured card emphasized
        cards.forEach((card, idx) => {
          const isCenter = idx === 1;
          gsap.fromTo(
            card,
            {
              y: isCenter ? 46 : 34,
              opacity: 0,
              scale: isCenter ? 0.9 : 0.94,
            },
            {
              y: 0,
              opacity: 1,
              scale: 1,
              duration: isCenter ? 1.15 : 0.95,
              delay: isCenter ? 0.12 : 0.22 + idx * 0.08,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
              onComplete: () => {
                // Independent, non-synchronized floating motion per card
                const floatOffsets = [
                  { y: -7, rot: -0.6, dur: 4.4 },
                  { y: -9, rot: 0.4, dur: 5.1 },
                  { y: -6, rot: 0.7, dur: 4.1 },
                  { y: -8, rot: -0.5, dur: 4.8 },
                ];
                const cfg = floatOffsets[idx] ?? { y: -7, rot: 0.4, dur: 4.5 };
                gsap.to(card, {
                  y: cfg.y,
                  rotation: cfg.rot,
                  duration: cfg.dur,
                  repeat: -1,
                  yoyo: true,
                  ease: 'sine.inOut',
                });
              },
            }
          );
        });
      }, galleryRef);

      return () => ctx.revert();
    }, [reducedMotion]);

    // 2. Sync playback when activeIdx or paused state changes, and pause when offscreen
    useEffect(() => {
      videoRefs.current.forEach((video, idx) => {
        if (!video) return;
        const shouldPlay = idx === activeIdx && !pausedMap[idx] && isInViewRef.current;
        if (shouldPlay) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      });
    }, [activeIdx, pausedMap]);

    useEffect(() => {
      const gallery = galleryRef.current;
      if (!gallery) return;

      const observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          isInViewRef.current = entry.isIntersecting;

          videoRefs.current.forEach((video, idx) => {
            if (!video) return;
            const shouldPlay = entry.isIntersecting && idx === activeIdx && !pausedMap[idx];
            if (shouldPlay) {
              video.play().catch(() => {});
            } else {
              video.pause();
            }
          });
        },
        { threshold: 0.1 }
      );

      observer.observe(gallery);
      return () => observer.disconnect();
    }, [activeIdx, pausedMap]);

    const handleCardClick = (idx: number) => {
      if (idx !== activeIdx) {
        onSelectCard(idx);
        setPausedMap((prev) => ({ ...prev, [idx]: false }));
        return;
      }

      setPausedMap((prev) => ({ ...prev, [idx]: !prev[idx] }));
    };

    const handleCardHoverPlay = (idx: number, entering: boolean) => {
      if (idx === activeIdx) return;
      const video = videoRefs.current[idx];
      if (!video) return;
      if (entering) {
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    };

    return (
      <div ref={setRootRef} className={styles.galleryStage}>
        {/* Warm champagne/golden studio glow */}
        <div ref={glowRef} className={styles.goldenGlow} aria-hidden="true" />

        {/* Subtle vertical architectural hairlines */}
        <div className={styles.archLines} aria-hidden="true">
          <span />
          <span />
          <span />
        </div>

        {/* Thin illuminated curved orbital lines behind the cards */}
        <svg
          ref={arcsRef}
          className={styles.orbitalArcs}
          viewBox="0 0 800 640"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="goldArcGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="rgba(232, 200, 142, 0)" />
              <stop offset="48%" stopColor="rgba(232, 200, 142, 0.72)" />
              <stop offset="100%" stopColor="rgba(232, 200, 142, 0)" />
            </linearGradient>
          </defs>
          <path
            d="M 140 520 C 210 210, 480 40, 760 175"
            stroke="url(#goldArcGrad)"
            strokeWidth="1.25"
          />
          <path
            d="M 60 600 C 260 440, 520 355, 790 385"
            stroke="url(#goldArcGrad)"
            strokeWidth="1"
            opacity="0.65"
          />
          <circle cx="430" cy="112" r="2.5" fill="#f3dfb6" opacity="0.85" />
        </svg>

        {/* 4 Floating 9:16 Video Cards */}
        <div className={styles.cardsCluster}>
          {HERO_GALLERY_CARDS.map((card, idx) => {
            const total = HERO_GALLERY_CARDS.length;
            const offset = (idx - activeIdx + total) % total;
            const isActive = offset === 0;
            const isPaused = Boolean(pausedMap[idx]);
            const slotClass =
              offset === 0
                ? styles.slotCenter
                : offset === 1
                  ? styles.slotTopRight
                  : offset === 2
                    ? styles.slotFarRight
                    : styles.slotLeft;

            return (
              <div
                key={card.id}
                className={`${styles.cardSlot} ${slotClass} ${
                  isActive ? styles.cardSlotActive : ''
                }`}
                onMouseEnter={() => handleCardHoverPlay(idx, true)}
                onMouseLeave={() => handleCardHoverPlay(idx, false)}
              >
                <div
                  ref={(el) => {
                    cardWrapRefs.current[idx] = el;
                  }}
                  className={styles.cardFloat}
                >
                  <TiltVideoFrame className={styles.tiltHost}>
                    <div
                      role="button"
                      tabIndex={0}
                      aria-label={`${card.title} (${card.number}) — ${
                        isActive && !isPaused ? 'Pause' : 'Play'
                      }`}
                      className={`${styles.videoCard} ${
                        isActive ? styles.videoCardFeatured : ''
                      }`}
                      onClick={() => handleCardClick(idx)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleCardClick(idx);
                        }
                      }}
                    >
                      <video
                        ref={(el) => {
                          videoRefs.current[idx] = el;
                        }}
                        className={styles.videoEl}
                        autoPlay={isActive}
                        muted
                        loop
                        playsInline
                        preload={isActive ? 'auto' : 'metadata'}
                        aria-label={card.title}
                      >
                        {card.sources.map((src) => (
                          <source key={src} src={src} type="video/mp4" />
                        ))}
                      </video>

                      {/* Subtle dark vignette for legibility */}
                      <div className={styles.cardVignette} aria-hidden="true" />

                      {/* Center translucent play/pause badge */}
                      <span
                        className={`${styles.playBadge} ${
                          isActive && !isPaused ? styles.playBadgePlaying : ''
                        }`}
                        aria-hidden="true"
                      >
                        {isActive && !isPaused ? (
                          <span className={styles.pauseBars}>
                            <span />
                            <span />
                          </span>
                        ) : (
                          <span className={styles.playTriangle} />
                        )}
                      </span>

                      {/* Card number & hairline progress bar */}
                      <div className={styles.cardFooter}>
                        <span className={styles.cardNumber}>{card.number}</span>
                        <span className={styles.cardProgressTrack}>
                          <span
                            className={`${styles.cardProgressFill} ${
                              isActive ? styles.cardProgressActive : ''
                            }`}
                          />
                        </span>
                      </div>
                    </div>
                  </TiltVideoFrame>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }
);
