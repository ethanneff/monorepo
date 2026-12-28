import { count as formatCount } from '@/today/count';
import { categories } from '@/ui/categories';
import { BarRow } from './BarRow';
import { type CategoryInsight } from './getInsights';
import { formatLength } from './words';

type Properties = { readonly insight: CategoryInsight };

export const CategoryRow = ({ insight }: Properties) => {
  const { average, category, count } = insight;
  const { color, icon, title } = categories[category];

  return (
    <BarRow
      color={color}
      detail={formatCount(count, 'time')}
      icon={icon}
      label={title}
      length={average}
      value={formatLength(average)}
    />
  );
};
