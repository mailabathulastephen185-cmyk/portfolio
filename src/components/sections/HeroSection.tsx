'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ensureGsapRegistered, gsap } from '@/lib/gsap';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useSmoothScroll } from '@/components/ui/SmoothScroll';
import { profileData } from '@/data/profile';
import { HERO_GALLERY_CARDS, HeroVideoShowcase } from './HeroVideoShowcase';
import styles from './HeroSection.module.scss';

export function HeroSection() {
  const { scrollTo } = useSmoothScroll();
  const reducedMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const galleryParallaxRef = useRef<HTMLDivElement>(null);
  const [activeIdx, setActiveIdx] = useState<number>(1);

  useEffect(() => {
    const section = sectionRef.current;
    const galleryEl = galleryParallaxRef.current;
    if (!section || reducedMotion) return;

    ensureGsapRegistered();

    const ctx = gsap.context(() => {
      // Staggered entrance for headline, star divider, intro paragraph, and bottom bar
      const revealEls = section.querySelectorAll<HTMLElement>('[data-hero-reveal]');
      if (revealEls.length > 0) {
        gsap.fromTo(
          revealEls,
          { y: 26, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.9,
            stagger: 0.09,
            delay: 0.1,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          }
        );
      }

      // Smooth ScrollTrigger transition into WhatIDoSection (desktop >= 1024px)
      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px)', () => {
        if (!galleryEl) return;
        gsap.fromTo(
          galleryEl,
          { yPercent: 0, scale: 1 },
          {
            yPercent: -6,
            scale: 0.96,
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

  return (
    <section id="hero" ref={sectionRef} className={styles.hero}>
      {/* Subtle atmospheric fog & bottom corner rocky silhouettes */}
      <div className={styles.atmosphereOverlay} aria-hidden="true" />
      <svg
        className={styles.rockLeft}
        viewBox="0 0 420 140"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0 140 L0 36 L48 54 L92 22 L152 68 L216 52 L280 96 L356 108 L420 140 Z"
          fill="#030304"
        />
      </svg>
      <svg
        className={styles.rockRight}
        viewBox="0 0 420 140"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M420 140 L420 26 L364 56 L304 34 L242 78 L168 88 L92 114 L0 140 Z"
          fill="#030304"
        />
      </svg>

      <div className={styles.inner}>
        <div className={styles.heroGrid}>
          {/* Left Column: Editorial Headline, Star Divider & Existing Intro */}
          <div className={styles.leftCol}>
            <div className={styles.leftHairline} aria-hidden="true" />

            <h1 className={styles.headline} data-hero-reveal>
              Designed
              <br />
              to <span className={styles.headlineItalic}>Stand Out</span>
            </h1>

            <div className={styles.starDivider} data-hero-reveal aria-hidden="true">
              <span className={styles.dividerLine} />
              <svg className={styles.starIcon} viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 2L14.3 9.7L22 12L14.3 14.3L12 22L9.7 14.3L2 12L9.7 9.7L12 2Z"
                  fill="#f0f4f1"
                />
              </svg>
              <span className={styles.dividerLine} />
            </div>

            <p className={styles.lead} data-hero-reveal>
              {profileData.tagline}
            </p>
          </div>

          {/* Right Column: 4-Card Floating 9:16 Video Gallery */}
          <div ref={galleryParallaxRef} className={styles.rightCol}>
            <HeroVideoShowcase activeIdx={activeIdx} onSelectCard={setActiveIdx} />
          </div>
        </div>

        {/* Bottom Reference Bar: Scroll Left · Illuminated Line + Explore More · Slide Indicators */}
        <div className={styles.bottomBar} data-hero-reveal>
          <button
            type="button"
            className={styles.scrollIndicator}
            onClick={() => scrollTo('#what-i-do', -16)}
            aria-label="Scroll to What I Do section"
          >
            <span className={styles.scrollLineWrap} aria-hidden="true">
              <span className={styles.scrollLine} />
              <span className={styles.scrollDot} />
            </span>
            <span className={styles.scrollLabel}>SCROLL</span>
          </button>

          <div className={styles.bottomCenter}>
            <span className={styles.illuminatedLine} aria-hidden="true" />
            <Link href="/ai-videos" className={styles.exploreMoreBtn}>
              <span>EXPLORE MORE</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>

          <div className={styles.slideIndicators} role="tablist" aria-label="Featured video slides">
            {HERO_GALLERY_CARDS.map((card, idx) => (
              <button
                key={card.id}
                type="button"
                role="tab"
                aria-selected={activeIdx === idx}
                aria-label={`Select ${card.title}`}
                className={`${styles.slideDash} ${
                  activeIdx === idx ? styles.slideDashActive : ''
                }`}
                onClick={() => setActiveIdx(idx)}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
