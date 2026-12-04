'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ensureGsapRegistered, gsap } from '@/lib/gsap';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useSmoothScroll } from '@/components/ui/SmoothScroll';
import { TiltVideoFrame } from '@/components/ui/TiltVideoFrame';
import { aiVideosData } from '@/data/aiVideos';
import styles from './AiVideosCarousel.module.scss';

const AiVideosBg3D = dynamic(
  () => import('./AiVideosBg3D').then((m) => m.AiVideosBg3D),
  { ssr: false }
);

function SpeakerIcon({ muted }: { muted: boolean }) {
  if (muted) {
    return (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M11 5L6 9H2v6h4l5 4V5z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M22 9l-6 6M16 9l6 6"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M11 5L6 9H2v6h4l5 4V5z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AiVideosCarousel() {
  const { scrollTo } = useSmoothScroll();
  const sectionRef = useRef<HTMLElement>(null);
  const stageShellRef = useRef<HTMLDivElement>(null);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const dragStartX = useRef<number | null>(null);
  const didDrag = useRef<boolean>(false);
  const userExplicitlyMutedRef = useRef<boolean>(false);

  const [activeIndex, setActiveIndex] = useState<number>(0);
  // Start muted for compliant autoplay preview until user clicks Play or Speaker
  const [isMuted, setIsMuted] = useState<boolean>(true);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [touchControlsVisible, setTouchControlsVisible] = useState<boolean>(false);
  const [timeMap, setTimeMap] = useState<Record<number, { current: number; duration: number }>>(
    {}
  );
  const reducedMotion = useReducedMotion();

  const total = aiVideosData.length;
  const activeVideo = aiVideosData[activeIndex] ?? aiVideosData[0];

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + total) % total);
    setIsPlaying(true);
  }, [total]);

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % total);
    setIsPlaying(true);
  }, [total]);

  // Entrance reveal + desktop ScrollTrigger parallax transition
  useEffect(() => {
    const section = sectionRef.current;
    const stageShell = stageShellRef.current;
    if (!section || reducedMotion) return;
    ensureGsapRegistered();

    const ctx = gsap.context(() => {
      const revealEls = section.querySelectorAll<HTMLElement>('[data-aivid-reveal]');
      if (revealEls.length > 0) {
        gsap.fromTo(
          revealEls,
          { y: 22, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.8,
            stagger: 0.08,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          }
        );
      }

      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px)', () => {
        if (!stageShell) return;
        gsap.fromTo(
          stageShell,
          { yPercent: 0, scale: 1 },
          {
            yPercent: -4,
            scale: 0.97,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top top',
              end: 'bottom top',
              scrub: 0.6,
            },
          }
        );
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  // Synchronize active video playback & mute state; pause and mute all inactive videos
  useEffect(() => {
    let cancelled = false;

    videoRefs.current.forEach((vid, idx) => {
      if (!vid) return;

      if (idx !== activeIndex) {
        vid.pause();
        vid.muted = true;
        return;
      }

      vid.volume = 1;
      vid.muted = isMuted;

      if (!isPlaying || reducedMotion) {
        vid.pause();
        return;
      }

      const playPromise = vid.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          if (cancelled) return;
          if (!vid.muted) {
            vid.muted = true;
            setIsMuted(true);
            vid.play().catch(() => {
              if (!cancelled) setIsPlaying(false);
            });
          } else {
            setIsPlaying(false);
          }
        });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [activeIndex, isMuted, isPlaying, reducedMotion]);

  // Keyboard accessibility
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === 'ArrowRight') goNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev]);

  const getRelativeOffset = (idx: number) => {
    let diff = idx - activeIndex;
    if (diff > total / 2) diff -= total;
    if (diff < -total / 2) diff += total;
    return diff;
  };

  // Direct user Play interaction enables sound synchronously unless user explicitly muted
  const handleDirectPlay = (idx: number) => {
    const vid = videoRefs.current[idx];
    const shouldEnableAudio = !userExplicitlyMutedRef.current;

    if (shouldEnableAudio) {
      setIsMuted(false);
      if (vid) {
        vid.muted = false;
        vid.volume = 1;
      }
    }

    setIsPlaying(true);
    if (vid) {
      vid.play().catch(() => {});
    }
  };

  const handleToggleMute = (idx: number) => {
    const vid = videoRefs.current[idx];

    if (idx !== activeIndex) {
      // Clicking speaker on a side card focuses it and enables audio
      userExplicitlyMutedRef.current = false;
      setActiveIndex(idx);
      setIsMuted(false);
      setIsPlaying(true);
      if (vid) {
        vid.muted = false;
        vid.volume = 1;
        vid.play().catch(() => {});
      }
      return;
    }

    const nextMuted = !isMuted;
    userExplicitlyMutedRef.current = nextMuted;
    setIsMuted(nextMuted);

    if (vid) {
      vid.muted = nextMuted;
      vid.volume = 1;
      if (!nextMuted && !isPlaying) {
        setIsPlaying(true);
        vid.play().catch(() => {});
      }
    }
  };

  if (!activeVideo) return null;

  const counterCurrent = String(activeIndex + 1).padStart(2, '0');
  const counterTotal = String(total).padStart(2, '0');

  return (
    <section
      ref={sectionRef}
      className={styles.section}
      aria-label="Center-Focused AI Video Carousel"
    >
      {/* 3D Black Chrome & Champagne Gold Studio Background */}
      <AiVideosBg3D />

      {/* Warm Champagne Gold Ambient Glow & Thin Curved Orbital Lines */}
      <div className={styles.goldAmbient} aria-hidden="true" />
      <svg
        className={styles.orbitalLines}
        viewBox="0 0 1440 820"
        fill="none"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="aiGoldOrbit" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(214, 184, 120, 0)" />
            <stop offset="50%" stopColor="rgba(242, 223, 173, 0.45)" />
            <stop offset="100%" stopColor="rgba(214, 184, 120, 0)" />
          </linearGradient>
        </defs>
        <path
          d="M -60 560 C 280 280, 1080 120, 1500 320"
          stroke="url(#aiGoldOrbit)"
          strokeWidth="1.2"
        />
        <path
          d="M -80 710 C 360 590, 960 560, 1520 690"
          stroke="url(#aiGoldOrbit)"
          strokeWidth="1"
          opacity="0.7"
        />
      </svg>

      {/* Centered Header */}
      <div className={styles.header} data-aivid-reveal>
        <h1 className={styles.title}>
          AI <strong>ADS Videos</strong>
        </h1>
        <p className={styles.subtitle}>
          Select any reel on the left or right to bring it into focus.
        </p>
      </div>

      {/* Horizontal 3-Card Stage + Circular Prev/Next Controls */}
      <div ref={stageShellRef} className={styles.stageShell} data-aivid-reveal>
        <button
          type="button"
          className={`${styles.navArrow} ${styles.navPrev}`}
          onClick={goPrev}
          aria-label="Previous video"
        >
          <span aria-hidden="true">‹</span>
        </button>

        <div
          className={styles.stage}
          onPointerDown={(e) => {
            dragStartX.current = e.clientX;
            didDrag.current = false;
          }}
          onPointerUp={(e) => {
            if (dragStartX.current === null) return;
            const delta = e.clientX - dragStartX.current;
            if (Math.abs(delta) > 42) {
              didDrag.current = true;
              if (delta > 0) goPrev();
              else goNext();
            }
            dragStartX.current = null;
          }}
          onTouchStart={(e) => {
            dragStartX.current = e.touches[0]?.clientX ?? null;
            didDrag.current = false;
          }}
          onTouchEnd={(e) => {
            if (dragStartX.current === null) return;
            const endX = e.changedTouches[0]?.clientX ?? dragStartX.current;
            const delta = endX - dragStartX.current;
            if (Math.abs(delta) > 42) {
              didDrag.current = true;
              if (delta > 0) goPrev();
              else goNext();
            }
            dragStartX.current = null;
          }}
        >
          {aiVideosData.map((item, idx) => {
            const offset = getRelativeOffset(idx);
            const absOffset = Math.abs(offset);
            const isCenter = offset === 0;
            const isVisible = absOffset <= 1;
            const rotateY = isCenter ? 0 : offset < 0 ? 14 : -14;
            const timeInfo = timeMap[idx] ?? { current: 0, duration: 0 };
            const progressPct =
              timeInfo.duration > 0
                ? Math.min(100, (timeInfo.current / timeInfo.duration) * 100)
                : 0;
            const cardMuted = isCenter ? isMuted : true;

            return (
              <article
                key={item.id}
                data-carousel-card
                data-active={isCenter}
                className={`${styles.card} ${isCenter ? styles.cardCenter : styles.cardSide}`}
                style={{
                  transform: `translateX(calc(${offset} * var(--spread, 108%))) scale(${
                    isCenter ? 1 : 0.78
                  }) rotateY(${rotateY}deg)`,
                  opacity: !isVisible ? 0 : isCenter ? 1 : 0.72,
                  zIndex: isCenter ? 10 : 6 - absOffset,
                  pointerEvents: isVisible ? 'auto' : 'none',
                }}
                onClick={() => {
                  if (didDrag.current) {
                    didDrag.current = false;
                    return;
                  }
                  if (!isCenter) {
                    // Selecting a different card focuses it without unexpectedly unmuting
                    setActiveIndex(idx);
                    setIsPlaying(true);
                    setTouchControlsVisible(false);
                  } else if (!isPlaying) {
                    handleDirectPlay(idx);
                  } else {
                    setIsPlaying(false);
                    setTouchControlsVisible((v) => !v);
                  }
                }}
              >
                <TiltVideoFrame
                  className={styles.tiltHost}
                  disabled={!isVisible || item.videoSrc.isPlaceholder}
                >
                  <div
                    className={`${styles.videoFrame} ${
                      isCenter ? styles.videoFrameCenter : styles.videoFrameSide
                    } ${isCenter && touchControlsVisible ? styles.controlsTouchOpen : ''}`}
                  >
                    {!item.videoSrc.isPlaceholder ? (
                      <video
                        ref={(el) => {
                          videoRefs.current[idx] = el;
                        }}
                        src={item.videoSrc.value}
                        muted={cardMuted}
                        playsInline
                        loop
                        preload={isVisible ? 'auto' : 'metadata'}
                        className={styles.videoEl}
                        onLoadedMetadata={(e) => {
                          const vid = e.currentTarget;
                          setTimeMap((prev) => ({
                            ...prev,
                            [idx]: { current: vid.currentTime, duration: vid.duration || 0 },
                          }));
                        }}
                        onTimeUpdate={(e) => {
                          const vid = e.currentTarget;
                          setTimeMap((prev) => ({
                            ...prev,
                            [idx]: { current: vid.currentTime, duration: vid.duration || 0 },
                          }));
                        }}
                      />
                    ) : (
                      <div className={styles.placeholderBox}>
                        <span className={styles.placeholderIdx}>{item.index}</span>
                        <span className={styles.placeholderLabel}>
                          Awaiting Video ({item.videoSrc.value})
                        </span>
                      </div>
                    )}

                    {/* Centered Play/Pause Button (clicking Play enables audio) */}
                    {!item.videoSrc.isPlaceholder && (
                      <button
                        type="button"
                        className={`${styles.centerPlayBtn} ${
                          isCenter && isPlaying ? styles.centerPlayBtnPlaying : ''
                        }`}
                        aria-label={isCenter && isPlaying ? 'Pause video' : 'Play video with sound'}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!isCenter) {
                            setActiveIndex(idx);
                            handleDirectPlay(idx);
                          } else if (!isPlaying) {
                            handleDirectPlay(idx);
                          } else {
                            setIsPlaying(false);
                          }
                        }}
                      >
                        {isCenter && isPlaying ? (
                          <span className={styles.pauseBars} aria-hidden="true">
                            <span />
                            <span />
                          </span>
                        ) : (
                          <span className={styles.playTriangle} aria-hidden="true" />
                        )}
                      </button>
                    )}

                    {/* Bottom HUD on every card: Timestamp, Speaker Icon, Fullscreen & Progress Bar */}
                    {!item.videoSrc.isPlaceholder && (
                      <div className={styles.videoHud}>
                        <div className={styles.hudTopRow}>
                          <div className={styles.hudActions}>
                            <button
                              type="button"
                              className={`${styles.hudIconBtn} ${
                                !cardMuted ? styles.hudIconBtnActive : ''
                              }`}
                              aria-label={cardMuted ? 'Unmute video' : 'Mute video'}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleMute(idx);
                              }}
                            >
                              <SpeakerIcon muted={cardMuted} />
                            </button>
                          </div>
                        </div>

                        <div className={styles.progressTrack}>
                          <div
                            className={styles.progressFill}
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </TiltVideoFrame>
              </article>
            );
          })}
        </div>

        <button
          type="button"
          className={`${styles.navArrow} ${styles.navNext}`}
          onClick={goNext}
          aria-label="Next video"
        >
          <span aria-hidden="true">›</span>
        </button>
      </div>

      {/* Video Counter Underneath Cards */}
      <div className={styles.counterRow} data-aivid-reveal>
        <span className={styles.counterLine} aria-hidden="true" />
        <span className={styles.counterText}>
          <strong>{counterCurrent}</strong> / {counterTotal}
        </span>
        <span className={styles.counterLine} aria-hidden="true" />
      </div>

      {/* Bottom-Left Minimal Scroll Indicator */}
      <div className={styles.bottomRow} data-aivid-reveal>
        <button
          type="button"
          className={styles.scrollIndicator}
          onClick={() => scrollTo('#ai-videos-cta', -16)}
          aria-label="Scroll to next section"
        >
          <span className={styles.scrollLineWrap} aria-hidden="true">
            <span className={styles.scrollLine} />
            <span className={styles.scrollDot} />
          </span>
          <span className={styles.scrollLabel}>SCROLL</span>
        </button>
      </div>
    </section>
  );
}
