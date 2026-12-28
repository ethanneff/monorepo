import { Gradient } from '@shared/components';
import { spacing } from '@shared/utils';
import { type ReactNode } from 'react';
import { gradients } from '@/theme';
import { OpeningRings } from '@/ui/OpeningRings';
import { Words } from '@/ui/Words';
import { HeroTitle } from './HeroTitle';

type Properties = {
  readonly children?: ReactNode;
  /** For one that replaced something: rings open, and a screen reader goes here. */
  readonly isNew?: boolean;
  readonly lead?: string;
  readonly title: string;
};

const RADIUS = 28;

/** The one bright surface of a Stretch+ screen, with its title. */
export const Hero = ({ children, isNew = false, lead, title }: Properties) => {
  return (
    <Gradient
      borderCurve="continuous"
      borderRadius={RADIUS}
      gap={spacing.$16}
      overflow="hidden"
      padding={spacing.$24}
      stops={gradients.dusk}
    >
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
      {isNew ? <OpeningRings /> : null}
    </Gradient>
  );
};
