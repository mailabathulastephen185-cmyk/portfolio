'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ensureGsapRegistered, gsap, ScrollTrigger } from '@/lib/gsap';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import styles from './WhatIDoSection.module.scss';

interface ServiceAccordionItem {
  id: string;
  index: string;
  title: string;
  description: string;
}

const WHAT_I_DO_ITEMS: ServiceAccordionItem[] = [
  {
    id: 'web-development',
    index: '01',
    title: 'Web Development',
    description:
      'Modern, responsive websites and web applications engineered with clean architecture, TypeScript, Next.js, and smooth motion.',
  },
  {
    id: 'web-design',
    index: '02',
    title: 'Web Design',
    description:
      'Minimalist, editorial user interfaces with strong typographic hierarchy, purposeful spacing, and tactile micro-interactions.',
  },
  {
    id: 'ecommerce-development',
    index: '03',
    title: 'E-Commerce Development',
    description:
      'Conversion-focused online storefronts with structured product catalogs, seamless cart experiences, and mobile-first checkout flows.',
  },
  {
    id: 'seo-optimization',
    index: '04',
    title: 'SEO & Optimization',
    description:
      'Technical SEO foundations, semantic markup, Core Web Vitals tuning, and fast asset delivery to improve search visibility and load speed.',
  },
  {
    id: 'ai-chatbots-integrations',
    index: '05',
    title: 'AI Chatbots & Integrations',
    description:
      'Custom conversational assistants and LLM API integrations tailored to handle customer inquiries, lead capture, and structured workflows.',
  },
  {
    id: 'website-business-automation',
    index: '06',
    title: 'Website & Business Automation',
    description:
      'Automated pipelines connecting forms, WhatsApp messaging, CRMs, and third-party APIs to reduce repetitive manual work.',
  },
];

export function WhatIDoSection() {
  const [openId, setOpenId] = useState<string | null>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || reducedMotion) return;

    ensureGsapRegistered();

    const ctx = gsap.context(() => {
      const revealEls = section.querySelectorAll<HTMLElement>('[data-whatido-reveal]');
      if (revealEls.length === 0) return;

      gsap.fromTo(
        revealEls,
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.75,
          stagger: 0.06,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: section,
            start: 'top 80%',
            toggleActions: 'play none none reverse',
          },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  const toggleItem = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  const handlePanelTransitionEnd = () => {
    ScrollTrigger.refresh();
  };

  return (
    <section id="what-i-do" ref={sectionRef} className={styles.section}>
      <div className={styles.inner}>
        <div className={styles.leftCol}>
          <h2 className={styles.heading} data-whatido-reveal>
            WHAT I DO
          </h2>
          <p className={styles.supportingText} data-whatido-reveal>
            I focus on creating meaningful digital experiences through thoughtful design, modern
            development, and intelligent technology. My goal is to build digital solutions that
            serve a purpose and help businesses grow.
          </p>
        </div>

        <div className={styles.rightCol}>
          <ul className={styles.accordionList}>
            {WHAT_I_DO_ITEMS.map((item) => {
              const isOpen = openId === item.id;
              const panelId = `whatido-panel-${item.id}`;
              const triggerId = `whatido-trigger-${item.id}`;

              return (
                <li
                  key={item.id}
                  className={`${styles.accordionItem} ${isOpen ? styles.isOpen : ''}`}
                  data-whatido-reveal
                >
                  <button
                    id={triggerId}
                    type="button"
                    className={styles.accordionTrigger}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggleItem(item.id)}
                  >
                    <span className={styles.triggerLeft}>
                      <span className={styles.itemIndex}>{item.index}</span>
                      <span className={styles.itemTitle}>{item.title}</span>
                    </span>
                    <span className={styles.plusIcon} aria-hidden="true">
                      <span className={styles.plusBar} />
                      <span className={styles.plusBar} />
                    </span>
                  </button>

                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={triggerId}
                    className={styles.accordionPanel}
                    onTransitionEnd={handlePanelTransitionEnd}
                  >
                    <div className={styles.panelInner}>
                      <p className={styles.panelDesc}>{item.description}</p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className={styles.knowMoreRow} data-whatido-reveal>
            <Link href="/services" className={styles.knowMoreBtn}>
              <span>Know More</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
