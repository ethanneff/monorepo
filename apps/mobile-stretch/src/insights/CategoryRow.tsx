import { count as formatCount } from '@/today/count';
import { categories } from '@/ui/categories';
import { BarRow } from './BarRow';
import { type CategoryInsight } from './getInsights';
import { formatLength, getShare } from './words';

type Properties = {
  /** False while the kinds don't differ enough to draw it. */
  readonly hasBar: boolean;
  readonly insight: CategoryInsight;
  readonly isQuiet: boolean;
};

export const CategoryRow = ({ hasBar, insight, isQuiet }: Properties) => {
  const { average, category, count } = insight;
  const { color, icon, title } = categories[category];

  return (
    <BarRow
      color={color}
      detail={formatCount(count, 'time')}
      icon={icon}
      isQuiet={isQuiet}
      label={title}
      share={hasBar ? getShare(average) : undefined}
      value={formatLength(average)}
    />
  );
};
