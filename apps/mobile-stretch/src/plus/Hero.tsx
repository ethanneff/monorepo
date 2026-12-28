import { type ReactNode } from 'react';
import { GradientCard } from '@/ui/GradientCard';
import { Words } from '@/ui/Words';
import { HeroTitle } from './HeroTitle';

type Properties = {
  readonly children?: ReactNode;
  /** For one that replaced something: rings open, and a screen reader goes here. */
  readonly isNew?: boolean;
  readonly lead?: string;
  readonly title: string;
};

/** The one bright surface of a Stretch+ screen, with its title. */
export const Hero = ({ children, isNew = false, lead, title }: Properties) => {
  return (
    <GradientCard hasRings={isNew}>
      <HeroTitle
        isFocused={isNew}
        title={title}
      />
      {lead === undefined ? null : (
        <Words
          isOnGradient
          title={lead}
        />
      )}
      {children}
    </GradientCard>
  );
};
