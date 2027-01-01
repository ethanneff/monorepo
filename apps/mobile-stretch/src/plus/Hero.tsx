import { type ReactNode } from 'react';
import { GradientCard } from '@/ui/GradientCard';
import { Heading } from '@/ui/Heading';
import { Words } from '@/ui/Words';

type Properties = {
  readonly children?: ReactNode;
  /** Smaller, for a short screen that shows more than this. */
  readonly isCompact?: boolean;
  /** For one that replaced something: rings open, and a screen reader goes here. */
  readonly isNew?: boolean;
  readonly lead?: string;
  readonly title: string;
};

/** The one bright surface of an Oddquest+ screen, with its title. */
export const Hero = ({
  children,
  isCompact = false,
  isNew = false,
  lead,
  title,
}: Properties) => {
  return (
    <GradientCard
      hasRings={isNew}
      isCompact={isCompact}
    >
      <Heading
        isNew={isNew}
        isOnGradient
        size={isCompact ? 'section' : 'title'}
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
