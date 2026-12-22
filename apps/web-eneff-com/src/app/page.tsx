'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { BottomGradient } from '@/src/components/BottomGradient';
import { ConnectSection } from '@/src/components/ConnectSection';
import { ExperienceSection } from '@/src/components/ExperienceSection';
import { Footer } from '@/src/components/Footer';
import { Header } from '@/src/components/Header';
import { Navigation } from '@/src/components/Navigation';
import { PersonSchema } from '@/src/components/PersonSchema';
import { SkillsSection } from '@/src/components/SkillsSection';

const sections = ['intro', 'work', 'skills', 'connect'];

const Home = () => {
  const [currentSection, setCurrentSection] = useState('intro');
  const [isAtPageEnd, setIsAtPageEnd] = useState(false);
  const pageEndRef = useRef<HTMLDivElement>(null);
  const sectionsRef = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setCurrentSection(entry.target.id);
          }
        }
      },
      // Current section is the one crossing a line 60% down the viewport.
      { rootMargin: '-60% 0px -40% 0px' },
    );

    for (const section of sectionsRef.current) {
      if (section) {
        observer.observe(section);
      }
    }

    return () => {
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      setIsAtPageEnd(entries.at(-1)?.isIntersecting ?? false);
    });

    if (pageEndRef.current) {
      observer.observe(pageEndRef.current);
    }

    return () => {
      observer.disconnect();
    };
  }, []);

  // On tall screens the last section ends the page before it reaches the line.
  const activeSection = isAtPageEnd ? 'connect' : currentSection;

  const handleReferenceSet = useCallback(
    (index: number) => (element: HTMLElement | null) => {
      sectionsRef.current[index] = element;
    },
    [],
  );

  return (
    <div className="min-h-screen bg-background text-foreground relative">
      <PersonSchema />
      <Navigation
        activeSection={activeSection}
        sections={sections}
      />
      <main className="max-w-4xl mx-auto px-6 sm:px-8 lg:px-16">
        <Header onRefSet={handleReferenceSet(0)} />
        <ExperienceSection onRefSet={handleReferenceSet(1)} />
        <SkillsSection onRefSet={handleReferenceSet(2)} />
        <ConnectSection onRefSet={handleReferenceSet(3)} />
        <Footer />
        <div ref={pageEndRef} />
      </main>
      <BottomGradient />
    </div>
  );
};

export default Home;
