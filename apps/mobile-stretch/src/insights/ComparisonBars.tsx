import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { count as formatCount } from '@/today/count';
import { Words } from '@/ui/Words';
import { BarRow } from './BarRow';
import { getComparisonTitle, getSideName } from './findings';
import { type Comparison } from './getComparisons';
import { formatLength, getShare } from './words';

type Properties = { readonly comparison: Comparison };

/** A difference in words, then its two sides. */
export const ComparisonBars = ({ comparison }: Properties) => {
  const { id, sides } = comparison;

  return (
    <View gap={spacing.$12}>
      <Words
        size="strong"
        title={getComparisonTitle(comparison)}
      />
      {sides.map(({ average, count, isNamed }, index) => (
        <BarRow
          detail={formatCount(count, 'time')}
          isQuiet={index > 0}
          key={getSideName(id, isNamed)}
          label={getSideName(id, isNamed)}
          share={getShare(average)}
          value={formatLength(average)}
        />
      ))}
    </View>
  );
};
