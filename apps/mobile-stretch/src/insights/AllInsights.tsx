import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { formatWeek } from '@/memories/formatWeek';
import { Page } from '@/ui/Page';
import { SectionTitle } from '@/ui/SectionTitle';
import { Words } from '@/ui/Words';
import { CategoryRow } from './CategoryRow';
import { ComparisonBars } from './ComparisonBars';
import { Finding } from './Finding';
import {
  describeAll,
  describeEven,
  describeMonths,
  describeTrend,
} from './findings';
import { type Insights } from './getInsights';
import { Periods } from './Periods';
import {
  formatMonth,
  formatShortMonth,
  formatShortWeek,
  SCALE,
  TALLER,
} from './words';

type Properties = { readonly insights: Insights; readonly today: string };

export const AllInsights = ({ insights, today }: Properties) => {
  const { categories, comparisons, isApart, longest, months, weeks } = insights;
  const { detail, title } = describeAll(insights);
  const clear = comparisons.filter((comparison) => comparison.isClear);
  const even = describeEven(comparisons);
  // Bars that all end in one place would only look like a result.
  const hasBars = longest !== undefined || isApart;

  return (
    <Page>
      <Finding
        category={longest?.category}
        detail={detail}
        title={title}
      />
      <View gap={spacing.$20}>
        <View gap={spacing.$4}>
          <SectionTitle title="How long each kind felt" />
          <Words
            size="detail"
            title={SCALE}
          />
        </View>
        {categories.map((insight) => (
          <CategoryRow
            hasBar={hasBars}
            insight={insight}
            isQuiet={
              longest !== undefined && insight.category !== longest.category
            }
            key={insight.category}
          />
        ))}
      </View>
      {comparisons.length === 0 ? null : (
        <View gap={clear.length === 0 ? spacing.$8 : spacing.$20}>
          <SectionTitle title="What else your answers say" />
          {clear.map((comparison) => (
            <ComparisonBars
              comparison={comparison}
              key={comparison.id}
            />
          ))}
          {even === undefined ? null : <Words title={even} />}
        </View>
      )}
      {weeks.length > 1 ? (
        <Periods
          detail={describeTrend(insights) ?? TALLER}
          getName={formatWeek}
          getShort={formatShortWeek}
          periods={weeks}
          title="Week by week"
          today={today}
        />
      ) : null}
      {months.length > 1 ? (
        <Periods
          detail={describeMonths(months)}
          getName={formatMonth}
          getShort={formatShortMonth}
          periods={months}
          title="Month by month"
          today={today}
        />
      ) : null}
    </Page>
  );
};
