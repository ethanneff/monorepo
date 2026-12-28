import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { formatWeek } from '@/memories/formatWeek';
import { Page } from '@/ui/Page';
import { SectionTitle } from '@/ui/SectionTitle';
import { Words } from '@/ui/Words';
import { CategoryRow } from './CategoryRow';
import { Finding } from './Finding';
import { describeAll } from './findings';
import { type Insights } from './getInsights';
import { PeriodRow } from './PeriodRow';
import { formatMonth, SCALE } from './words';

type Properties = { readonly insights: Insights; readonly today: string };

export const AllInsights = ({ insights, today }: Properties) => {
  const { categories, longest, months, weeks } = insights;
  const { detail, title } = describeAll(insights);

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
            insight={insight}
            key={insight.category}
          />
        ))}
      </View>
      <View gap={spacing.$20}>
        <SectionTitle title="Week by week" />
        {weeks.map((week) => (
          <PeriodRow
            key={week.start}
            name={formatWeek(week.start, today)}
            period={week}
          />
        ))}
      </View>
      {months.length > 1 ? (
        <View gap={spacing.$20}>
          <SectionTitle title="Month by month" />
          {months.map((month) => (
            <PeriodRow
              key={month.start}
              name={formatMonth(month.start, today)}
              period={month}
            />
          ))}
        </View>
      ) : null}
    </Page>
  );
};
