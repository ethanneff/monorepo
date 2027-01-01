import Link from 'next/link';
import { type PropsWithChildren } from 'react';
import { oddquest, type OddquestPath } from '@/src/utils/oddquest';
import { Footer } from './Footer';

type OddquestShellProperties = PropsWithChildren<{
  readonly path: OddquestPath;
}>;

/** What every page about Oddquest has around it. */
export const OddquestShell = ({ children, path }: OddquestShellProperties) => {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <nav
        aria-label="Oddquest"
        className="border-b border-border/50"
      >
        <ul className="max-w-4xl mx-auto px-6 sm:px-8 lg:px-16 flex flex-wrap gap-x-6">
          {oddquest.pages.map((page) => {
            const isCurrent = page.path === path;
            return (
              <li key={page.path}>
                <Link
                  aria-current={isCurrent ? 'page' : undefined}
                  className={`block py-4 text-sm transition-colors duration-300 hover:text-foreground ${
                    isCurrent ? 'text-foreground' : 'text-muted-foreground'
                  }`}
                  href={page.path}
                >
                  {page.title}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <main className="flex-1 w-full max-w-4xl mx-auto px-6 sm:px-8 lg:px-16 py-12 sm:py-20">
        {children}
      </main>
      <div className="w-full max-w-4xl mx-auto px-6 sm:px-8 lg:px-16">
        <Footer owner={oddquest.name} />
      </div>
    </div>
  );
};
