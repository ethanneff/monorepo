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
  const [activeSection, setActiveSection] = useState('intro');
  const sectionsRef = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        }
      },
      // Active section is the one crossing a line 60% down the viewport.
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
      </main>
      <BottomGradient />
    </div>
  );
};

export default Home;
