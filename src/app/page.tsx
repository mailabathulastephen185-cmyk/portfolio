import { HeroSection } from '@/components/sections/HeroSection';
import { WhatIDoSection } from '@/components/sections/WhatIDoSection';
import { AboutEducationSection } from '@/components/sections/AboutEducationSection';
import { ProjectsSection } from '@/components/sections/ProjectsSection';
import { HomeCtaSection } from '@/components/sections/HomeCtaSection';

export default function HomePage() {
  return (
    <main>
      {/* 01. Hero — Cinematic 9:16 Video & Pinned Narrative */}
      <HeroSection />

      {/* 02. What I Do — Editorial Services Accordion */}
      <WhatIDoSection />

      {/* 02 & 03. About Me & Portrait */}
      <AboutEducationSection />

      {/* 05. Selected Projects */}
      <ProjectsSection compactHome />

      {/* 06. Closing CTA — Staggered Fade Reveal */}
      <HomeCtaSection />
    </main>
  );
}
