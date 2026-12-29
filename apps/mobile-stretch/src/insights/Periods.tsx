import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { SectionTitle } from '@/ui/SectionTitle';
import { useTextSize } from '@/ui/useTextSize';
import { Words } from '@/ui/Words';
import { Columns } from './Columns';
import { type Period } from './getInsights';
import { PeriodRow } from './PeriodRow';
import { describePeriod, type ShortName } from './words';

type Properties = {
  /** What it shows, in words. */
  readonly detail: string;
  readonly getName: (start: string, today: string) => string;
  /** Newest first. */
  readonly periods: Period[];
  /** The few letters there is room for under a column, after the one before it. */
  readonly shorten: (start: string, before?: string) => ShortName;
  readonly title: string;
  readonly today: string;
};

/** More than this leave no room for their numbers. */
const MOST_NUMBERS = 8;

/** Weeks or months side by side, and one under the other for large text. */
export const Periods = ({
  detail,
  getName,
  periods,
  shorten,
  title,
  today,
}: Properties) => {
  const { isLarge } = useTextSize();

  return (
    <View gap={spacing.$20}>
      <View gap={spacing.$4}>
        <SectionTitle title={title} />
        <Words title={detail} />
      </View>
      {isLarge ? (
        periods.map((period) => (
          <PeriodRow
            key={period.start}
            name={getName(period.start, today)}
            period={period}
          />
        ))
      ) : (
        <Columns
          columns={periods.toReversed().map((period, index, all) => ({
            average: period.average,
            key: period.start,
            label: describePeriod(getName(period.start, today), period),
            ...shorten(
              period.start,
              index === 0 ? undefined : all[index - 1].start,
            ),
          }))}
          hasNumbers={periods.length <= MOST_NUMBERS}
        />
      )}
    </View>
  );
};
