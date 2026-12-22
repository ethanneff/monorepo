type NavigationProperties = {
  readonly activeSection: string;
  readonly sections: string[];
};

// Below lg: a top bar of text links. From lg: a dot rail with labels on hover and focus.
export const Navigation = ({
  activeSection,
  sections,
}: NavigationProperties) => {
  return (
    <nav
      aria-label="Sections"
      className="fixed z-10 max-lg:inset-x-0 max-lg:top-0 max-lg:border-b max-lg:border-border/50 max-lg:bg-background/80 max-lg:backdrop-blur lg:left-8 lg:top-1/2 lg:-translate-y-1/2"
    >
      <ul className="flex justify-center gap-6 lg:flex-col lg:gap-4">
        {sections.map((section) => {
          const isActive = activeSection === section;
          return (
            <li key={section}>
              <a
                aria-current={isActive ? 'location' : undefined}
                className={`group flex items-center gap-3 text-sm capitalize transition-colors duration-300 max-lg:py-4 hover:text-foreground ${
                  isActive ? 'text-foreground' : 'text-muted-foreground'
                }`}
                href={`#${section}`}
              >
                <span
                  className={`h-8 w-2 rounded-full transition-colors duration-500 max-lg:hidden ${
                    isActive
                      ? 'bg-foreground'
                      : 'bg-muted-foreground/30 group-hover:bg-muted-foreground/60'
                  }`}
                />
                <span className="transition-opacity duration-300 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-visible:opacity-100">
                  {section}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};
