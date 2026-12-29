import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback } from 'react';
import { formatWeek } from '@/memories/formatWeek';
import { useAppNavigation } from '@/navigation/routes';
import { count as formatCount } from '@/today/count';
import { ActionButton } from '@/ui/ActionButton';
import { icons } from '@/ui/icons';
import { ListRow } from '@/ui/ListRow';
import { Page } from '@/ui/Page';
import { SectionTitle } from '@/ui/SectionTitle';
import { Words } from '@/ui/Words';
import { Finding } from './Finding';
import { describeOne } from './findings';
import { type Insights } from './getInsights';
import { PeriodRow } from './PeriodRow';
import { SCALE } from './words';

type Properties = { readonly insights: Insights; readonly today: string };

const FREE_WEEKS = 2;

/** Someone's own answers, cut short, and what the rest of them would say. */
export const InsightsPreview = ({ insights, today }: Properties) => {
  const { answers, categories, weeks } = insights;
  const navigation = useAppNavigation();
  const [most] = [...categories].sort((a, b) => b.count - a.count);
  const { detail, title } = describeOne(most);
  const kinds = categories.length;
  const older = weeks.length - FREE_WEEKS;

  const handleOffer = useCallback(() => {
    navigation.navigate('Offer', { feature: 'insights', trigger: 'feature' });
  }, [navigation]);

  return (
    <Page
      footer={
        <ActionButton
          onPress={handleOffer}
          title="See Stretch+"
        />
      }
    >
      <Finding
        category={most.category}
        detail={detail}
        title={title}
      />
      <View gap={spacing.$20}>
        <View gap={spacing.$4}>
          <SectionTitle title="Your last two weeks" />
          <Words
            size="detail"
            title={SCALE}
          />
        </View>
        {weeks.slice(0, FREE_WEEKS).map((week) => (
          <PeriodRow
            key={week.start}
            name={formatWeek(week.start, today)}
            period={week}
          />
        ))}
      </View>
      <View gap={spacing.$8}>
        <SectionTitle title="With Stretch+" />
        <ListRow
          detail={
            kinds > 1
              ? `Your ${formatCount(answers, 'answer')} compared across the ${kinds} kinds you’ve tried`
              : 'Every kind of challenge compared, as you try them'
          }
          icon={icons.kinds}
          title="Which kind feels longest"
        />
        <ListRow
          detail="Weekends, bolder challenges, longer ones, and days with a note, each beside the others"
          icon={icons.insights}
          title="What your longest days share"
        />
        <ListRow
          detail={
            older > 0
              ? `${formatCount(older, 'earlier week')} you already have, and every month from here`
              : 'Every week and month from here, side by side'
          }
          icon={icons.past}
          title="How it changes over time"
        />
      </View>
    </Page>
  );
};
