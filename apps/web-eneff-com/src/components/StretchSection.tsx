import { type PropsWithChildren } from 'react';

type StretchSectionProperties = PropsWithChildren<{ readonly title: string }>;

export const StretchSection = ({
  children,
  title,
}: StretchSectionProperties) => (
  <section className="space-y-4">
    <h2 className="text-xl sm:text-2xl font-light">{title}</h2>
    <div className="space-y-4 text-muted-foreground leading-relaxed">
      {children}
    </div>
  </section>
);
