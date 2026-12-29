import { View } from '@shared/components';
import { type Package } from '@shared/services';
import { spacing } from '@shared/utils';
import { Fragment } from 'react';
import { Announcement } from '@/ui/Announcement';
import { Notice } from '@/ui/Notice';
import { useTextSize } from '@/ui/useTextSize';
import { PlansWaiting } from './PlansWaiting';
import { PlanTile } from './PlanTile';
import { storeName } from './storeName';
import { type Plans } from './usePlans';

type Properties = {
  readonly chosen?: Package;
  readonly onChoose: (item: Package) => void;
  readonly plans: Plans;
};

/** A longer price, as some currencies have, needs the full width. */
const LONGEST_BESIDE = 7;

/** The plans to choose from, or why there are none yet. */
export const PlanList = ({ chosen, onChoose, plans }: Properties) => {
  const { isLarge } = useTextSize();

  switch (plans.status) {
    case 'ready': {
      const isBeside =
        !isLarge &&
        plans.items.every(({ price }) => price.length <= LONGEST_BESIDE);

      return (
        <View
          accessibilityLabel="Plan"
          accessibilityRole="radiogroup"
          flexDirection={isBeside ? 'row' : 'column'}
          gap={spacing.$12}
        >
          {plans.items.map((item) => (
            <PlanTile
              checked={item === chosen}
              isBeside={isBeside}
              item={item}
              key={item.id}
              onChoose={onChoose}
            />
          ))}
        </View>
      );
    }
    case 'slow':
    case 'unreachable': {
      const text =
        plans.status === 'slow'
          ? `This is taking a while, so we can’t show you the prices from ${storeName} yet. The free plan works either way.`
          : `We can’t reach ${storeName} right now, so there are no prices to show. Check your connection and try again. The free plan works offline.`;

      return (
        <Fragment>
          {/* Nobody asked for it, so the page doesn't leave its title for it. */}
          <Announcement text={text} />
          <Notice
            text={text}
            tone={plans.status === 'slow' ? 'info' : 'offline'}
          />
        </Fragment>
      );
    }
    default: {
      return <PlansWaiting isLong={plans.status === 'waiting'} />;
    }
  }
};
