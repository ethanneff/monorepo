import Link from 'next/link';
import { type PropsWithChildren } from 'react';
import { Footer } from './Footer';

type AppShellProperties = PropsWithChildren<{
  readonly name: string;
  readonly pages: readonly { readonly path: string; readonly title: string }[];
  readonly path: string;
}>;

/** What every page about an app has around it. */
export const AppShell = ({
  children,
  name,
  pages,
  path,
}: AppShellProperties) => (
  <div className="min-h-screen flex flex-col bg-background text-foreground">
    <nav
      aria-label={name}
      className="border-b border-border/50"
    >
      <ul className="max-w-4xl mx-auto px-6 sm:px-8 lg:px-16 flex flex-wrap gap-x-6">
        {pages.map((page) => {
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
      <Footer owner={name} />
    </div>
  </div>
);
