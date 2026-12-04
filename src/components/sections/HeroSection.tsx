'use client';

import { useEffect, useRef } from 'react';
import { ensureGsapRegistered, gsap } from '@/lib/gsap';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { profileData } from '@/data/profile';
import { HeroVideoShowcase } from './HeroVideoShowcase';
import styles from './HeroSection.module.scss';

const HERO_STORY_BLOCKS = [
  {
    eyebrow: '01 · Craft',
    heading: 'Interactive Web & 3D Architecture',
    body: 'Engineering responsive interfaces with clean TypeScript, Next.js, Three.js, and purposeful GSAP choreography.',
  },
  {
    eyebrow: '02 · Purpose',
    heading: 'Design-Led Digital Experiences',
    body: 'Every layout, transition, and typographic detail is structured to elevate clarity, speed, and brand presence.',
  },
  {
    eyebrow: '03 · Intelligence',
    heading: 'Practical AI & Workflow Automation',
    body: 'Connecting modern web frontends with conversational AI, WhatsApp flows, and reliable API integrations.',
  },
];

export function HeroSection() {
  const reducedMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const leftColRef = useRef<HTMLDivElement>(null);
  const rightColRef = useRef<HTMLDivElement>(null);
  const videoMotionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const grid = gridRef.current;
    const leftCol = leftColRef.current;
    const rightCol = rightColRef.current;
    const videoMotion = videoMotionRef.current;
    if (!section || !grid || !leftCol || !rightCol || reducedMotion) return;

    ensureGsapRegistered();

    const ctx = gsap.context(() => {
      // Staggered hero introduction text reveal
      const introEls = section.querySelectorAll<HTMLElement>('[data-hero-reveal]');
      if (introEls.length > 0) {
        gsap.fromTo(
          introEls,
          { y: 24, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.85,
            stagger: 0.08,
            delay: 0.15,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          }
        );
      }

      // Scroll-revealed narrative blocks while the 9:16 video stays pinned
      const storyEls = section.querySelectorAll<HTMLElement>('[data-story-block]');
      storyEls.forEach((block) => {
        gsap.fromTo(
          block,
          { y: 28, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.75,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: block,
              start: 'top 82%',
              toggleActions: 'play none none reverse',
            },
          }
        );
      });

      // Pinned Video Animation (Desktop >= 1024px only, Lenis-compatible)
      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px)', () => {
        const getPinDistance = () =>
          Math.max(1, leftCol.offsetHeight - rightCol.offsetHeight);

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: grid,
            start: 'top 96px',
            end: () => `+=${getPinDistance()}`,
            pin: rightCol,
            pinSpacing: false,
            scrub: 0.6,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });

        if (videoMotion) {
          tl.fromTo(
            videoMotion,
            { scale: 1, yPercent: 0 },
            { scale: 0.94, yPercent: 3, ease: 'none' },
            0
          );
        }

        return () => {
          tl.kill();
        };
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section id="hero" ref={sectionRef} className={styles.hero}>
      <div className={styles.inner}>
        <div ref={gridRef} className={styles.heroGrid}>
          {/* Left Column: Editorial Intro + Scroll Narrative */}
          <div ref={leftColRef} className={styles.leftCol}>
            <div className={styles.introViewport}>
              <h1 className={styles.headline} data-hero-reveal>
                Designed
                <br />
                to <span className={styles.headlineItalic}>Stand Out</span>
              </h1>

              <p className={styles.lead} data-hero-reveal>
                {profileData.tagline}
              </p>
            </div>

            {/* Scrollable narrative blocks that move past the pinned 9:16 video */}
            <div className={styles.scrollStory}>
              {HERO_STORY_BLOCKS.map((item) => (
                <article
                  key={item.eyebrow}
                  className={styles.storyBlock}
                  data-story-block
                >
                  <h2 className={styles.storyHeading}>{item.heading}</h2>
                  <p className={styles.storyBody}>{item.body}</p>
                </article>
              ))}
            </div>
          </div>

          {/* Right Column: Prominent 9:16 Vertical Video (Pinned on Desktop) */}
          <div ref={rightColRef} className={styles.rightCol}>
            <HeroVideoShowcase motionRef={videoMotionRef} />
          </div>
        </div>
      </div>
    </section>
  );
}
