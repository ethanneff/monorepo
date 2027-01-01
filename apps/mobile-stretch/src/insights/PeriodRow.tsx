import { count as formatCount } from '@/today/count';
import { BarRow } from './BarRow';
import { type Period } from './getInsights';
import { formatLength, getShare } from './words';

type Properties = {
  /** Such as "Last week" or "December". */
  readonly name: string;
  readonly period: Period;
};

export const PeriodRow = ({ name, period }: Properties) => {
  const { average, count } = period;

  return average === undefined ? (
    <BarRow
      label={name}
      value="No answers"
    />
  ) : (
    <BarRow
      detail={formatCount(count, 'time')}
      label={name}
      share={getShare(average)}
      value={formatLength(average)}
    />
  );
};
