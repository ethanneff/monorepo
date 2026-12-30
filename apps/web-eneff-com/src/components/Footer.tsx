import { ThemeToggle } from './ThemeToggle';

const currentYear = new Date().getFullYear();

type FooterProperties = { readonly owner?: string };

export const Footer = ({ owner = 'Ethan Neff' }: FooterProperties) => {
  return (
    <footer className="py-12 sm:py-16 border-t border-border">
      <div className="flex flex-row justify-between items-center gap-6 sm:gap-8">
        <div className="text-sm text-muted-foreground">
          © {currentYear} {owner}. All rights reserved.
        </div>
        <ThemeToggle />
      </div>
    </footer>
  );
};
