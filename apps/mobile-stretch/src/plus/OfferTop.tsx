import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { type ComponentProps } from 'react';
import { useFirstFit } from '@/ui/useFirstFit';
import { BenefitList } from './BenefitList';
import { Hero } from './Hero';
import { type getOfferCopy } from './offerCopy';
import { PlanList } from './PlanList';

type Properties = ComponentProps<typeof PlanList> & {
  readonly copy: ReturnType<typeof getOfferCopy>;
  /** For one that replaced another page. */
  readonly isNew?: boolean;
};

/** As it is, then smaller, then without the sentence under the title. */
const VERSIONS = 3;

/** What the offer opens and both prices, whole above the button on any phone. */
export const OfferTop = ({ copy, isNew, ...plans }: Properties) => {
  const { fit, version } = useFirstFit(VERSIONS);
  const isCompact = version > 0;

  return (
    <View
      gap={isCompact ? spacing.$16 : spacing.$24}
      // eslint-disable-next-line react/jsx-props-no-spreading
      {...fit}
    >
      <Hero
        isCompact={isCompact}
        isNew={isNew}
        lead={version < VERSIONS - 1 ? copy.lead : undefined}
        title={copy.title}
      >
        <BenefitList
          benefits={copy.benefits}
          isCompact={isCompact}
        />
      </Hero>
      {/* eslint-disable-next-line react/jsx-props-no-spreading */}
      <PlanList {...plans} />
    </View>
  );
};
