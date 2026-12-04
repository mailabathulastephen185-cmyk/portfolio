'use client';

import { forwardRef, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ensureGsapRegistered, gsap } from '@/lib/gsap';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { TiltVideoFrame } from '@/components/ui/TiltVideoFrame';
import styles from './HeroVideoShowcase.module.scss';

interface HeroVideoShowcaseProps {
  /** Ref attached to the outer motion wrapper for scroll-linked scale/parallax */
  motionRef?: React.Ref<HTMLDivElement>;
}

interface ClipSource {
  id: string;
  label: string;
  sources: string[];
}

/**
 * Curated 9:16 video sequence.
 * Clip 0 uses `/videos/hero-portrait.mp4` as the temporary placeholder path
 * with `/videos/ai/video-01.mp4` as an immediate fallback.
 */
const HERO_CLIPS: ClipSource[] = [
  {
    id: 'clip-01',
    label: 'Showcase reel 1',
    sources: ['/videos/hero-portrait.mp4', '/videos/ai/video-01.mp4'],
  },
  {
    id: 'clip-02',
    label: 'Showcase reel 2',
    sources: ['/videos/ai/video-02.mp4'],
  },
  {
    id: 'clip-03',
    label: 'Showcase reel 3',
    sources: ['/videos/ai/video-04.mp4'],
  },
  {
    id: 'clip-04',
    label: 'Showcase reel 4',
    sources: ['/videos/ai/video-05.mp4'],
  },
];

const CLIP_DURATION_MS = 6500;

export const HeroVideoShowcase = forwardRef<HTMLDivElement, HeroVideoShowcaseProps>(
  function HeroVideoShowcase({ motionRef }, ref) {
    const revealRef = useRef<HTMLDivElement>(null);
    const scaleRef = useRef<HTMLDivElement>(null);
    const layerRefs = useRef<[HTMLDivElement | null, HTMLDivElement | null]>([null, null]);
    const videoRefs = useRef<[HTMLVideoElement | null, HTMLVideoElement | null]>([null, null]);

    const isInViewRef = useRef(true);
    const isTransitioningRef = useRef(false);

    const [activeLayer, setActiveLayer] = useState<0 | 1>(0);
    const [layerClips, setLayerClips] = useState<[number, number]>([0, 1]);
    const [isHovered, setIsHovered] = useState(false);
    const reducedMotion = useReducedMotion();

    const activeClipIdx = layerClips[activeLayer];

    // 1. Cinematic Mask-Based Video Reveal Transition on initial mount
    useEffect(() => {
      const revealEl = revealRef.current;
      const scaleEl = scaleRef.current;
      if (!revealEl || !scaleEl) return;

      if (reducedMotion) {
        gsap.set(revealEl, { clipPath: 'inset(0% 0% 0% 0% round 12px)', opacity: 1 });
        gsap.set(scaleEl, { scale: 1 });
        return;
      }

      ensureGsapRegistered();

      const ctx = gsap.context(() => {
        const tl = gsap.timeline({ delay: 0.1 });

        tl.fromTo(
          revealEl,
          {
            clipPath: 'inset(16% 6% 16% 6% round 16px)',
            opacity: 0,
          },
          {
            clipPath: 'inset(0% 0% 0% 0% round 12px)',
            opacity: 1,
            duration: 1.2,
            ease: 'power4.out',
            clearProps: 'clipPath,opacity',
          },
          0
        ).fromTo(
          scaleEl,
          { scale: 1.06 },
          {
            scale: 1,
            duration: 1.3,
            ease: 'power3.out',
            clearProps: 'transform',
          },
          0
        );
      });

      return () => ctx.revert();
    }, [reducedMotion]);

    // 2. Smooth dual-buffer transition to target clip index
    const switchToClip = useCallback(
      (targetClipIdx: number) => {
        if (isTransitioningRef.current) return;
        const currentClip = layerClips[activeLayer];
        if (targetClipIdx === currentClip) return;

        const nextLayer: 0 | 1 = activeLayer === 0 ? 1 : 0;
        const outgoingEl = layerRefs.current[activeLayer];
        const incomingEl = layerRefs.current[nextLayer];
        const incomingVideo = videoRefs.current[nextLayer];

        setLayerClips((prev) => {
          const updated: [number, number] = [...prev] as [number, number];
          updated[nextLayer] = targetClipIdx;
          return updated;
        });

        if (incomingVideo) {
          incomingVideo.currentTime = 0;
          if (isInViewRef.current) {
            incomingVideo.play().catch(() => {});
          }
        }

        if (reducedMotion || !outgoingEl || !incomingEl) {
          setActiveLayer(nextLayer);
          return;
        }

        isTransitioningRef.current = true;
        ensureGsapRegistered();

        gsap.set(incomingEl, {
          zIndex: 2,
          opacity: 0,
          scale: 1.03,
          clipPath: 'inset(10% 0% 10% 0%)',
        });
        gsap.set(outgoingEl, { zIndex: 1 });

        const tl = gsap.timeline({
          onComplete: () => {
            const outgoingVideo = videoRefs.current[activeLayer];
            outgoingVideo?.pause();
            gsap.set(outgoingEl, { opacity: 0, clearProps: 'zIndex' });
            gsap.set(incomingEl, { clearProps: 'clipPath,transform,zIndex' });
            setActiveLayer(nextLayer);
            isTransitioningRef.current = false;
          },
        });

        tl.to(
          incomingEl,
          {
            opacity: 1,
            scale: 1,
            clipPath: 'inset(0% 0% 0% 0%)',
            duration: 0.9,
            ease: 'power3.inOut',
          },
          0
        ).to(
          outgoingEl,
          {
            opacity: 0,
            duration: 0.75,
            ease: 'power2.out',
          },
          0.1
        );
      },
      [activeLayer, layerClips, reducedMotion]
    );

    // 3. Auto-cycle through clips while visible
    useEffect(() => {
      if (reducedMotion) return;

      const timer = window.setInterval(() => {
        if (!isInViewRef.current) return;
        const nextIdx = (activeClipIdx + 1) % HERO_CLIPS.length;
        switchToClip(nextIdx);
      }, CLIP_DURATION_MS);

      return () => window.clearInterval(timer);
    }, [activeClipIdx, reducedMotion, switchToClip]);

    // 4. Pause active video when scrolled out of view to save GPU/battery
    useEffect(() => {
      const target = revealRef.current;
      if (!target) return;

      const observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          isInViewRef.current = entry.isIntersecting;

          const activeVideo = videoRefs.current[activeLayer];
          if (!activeVideo) return;

          if (entry.isIntersecting) {
            activeVideo.play().catch(() => {});
          } else {
            activeVideo.pause();
          }
        },
        { threshold: 0.1 }
      );

      observer.observe(target);
      return () => observer.disconnect();
    }, [activeLayer]);

    return (
      <div ref={ref} className={styles.showcaseRoot}>
        {/* Subtle abstract background shape behind the 9:16 frame */}
        <div
          className={`${styles.abstractShape} ${isHovered ? styles.abstractShapeActive : ''}`}
          aria-hidden="true"
        />

        {/* Outer wrapper owned by HeroSection's ScrollTrigger pin & scrub */}
        <div
          ref={motionRef}
          className={styles.scrollMotionWrap}
          onPointerEnter={() => setIsHovered(true)}
          onPointerLeave={() => setIsHovered(false)}
        >
          {/* Reusable 3D tilt + glare + floating shadow wrapper */}
          <TiltVideoFrame className={styles.tiltHost}>
            {/* Mask-based cinematic reveal wrapper */}
            <div ref={revealRef} className={styles.revealMask}>
              <div ref={scaleRef} className={styles.scaleInner}>
                {([0, 1] as const).map((layerIdx) => {
                  const clip = HERO_CLIPS[layerClips[layerIdx]] ?? HERO_CLIPS[0]!;
                  const isActive = activeLayer === layerIdx;

                  return (
                    <div
                      key={layerIdx}
                      ref={(el) => {
                        layerRefs.current[layerIdx] = el;
                      }}
                      className={`${styles.videoLayer} ${
                        isActive ? styles.videoLayerActive : styles.videoLayerStandby
                      }`}
                    >
                      <video
                        key={clip.id}
                        ref={(el) => {
                          videoRefs.current[layerIdx] = el;
                        }}
                        className={styles.video}
                        autoPlay={isActive}
                        muted
                        loop
                        playsInline
                        preload={isActive ? 'metadata' : 'none'}
                        aria-label={clip.label}
                      >
                        {clip.sources.map((src) => (
                          <source key={src} src={src} type="video/mp4" />
                        ))}
                      </video>
                    </div>
                  );
                })}
              </div>

              {/* Minimal hairline clip indicator */}
              <div className={styles.clipIndicator} role="tablist" aria-label="Hero video clips">
                {HERO_CLIPS.map((clip, idx) => (
                  <button
                    key={clip.id}
                    type="button"
                    role="tab"
                    aria-selected={activeClipIdx === idx}
                    aria-label={clip.label}
                    className={`${styles.clipDot} ${
                      activeClipIdx === idx ? styles.clipDotActive : ''
                    }`}
                    onClick={() => switchToClip(idx)}
                  />
                ))}
              </div>
            </div>
          </TiltVideoFrame>
        </div>

        <div className={styles.exploreRow}>
          <Link href="/ai-videos" className={styles.exploreBtn}>
            <span>Explore More</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    );
  }
);
