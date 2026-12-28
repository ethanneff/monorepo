import Link from 'next/link';
import { type PropsWithChildren } from 'react';
import { stretch, type StretchPath } from '@/src/utils/stretch';
import { Footer } from './Footer';

type StretchShellProperties = PropsWithChildren<{
  readonly path: StretchPath;
}>;

/** What every page about Stretch has around it. */
export const StretchShell = ({ children, path }: StretchShellProperties) => {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <nav
        aria-label="Stretch"
        className="border-b border-border/50"
      >
        <ul className="max-w-4xl mx-auto px-6 sm:px-8 lg:px-16 flex flex-wrap gap-x-6">
          {stretch.pages.map((page) => {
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
        <Footer />
      </div>
    </div>
  );
};
