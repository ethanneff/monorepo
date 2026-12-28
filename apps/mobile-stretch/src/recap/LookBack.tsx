import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback } from 'react';
import { getAccess } from '@/access';
import { getChallenge } from '@/challenges/library';
import { now } from '@/clock';
import { BarRow } from '@/insights/BarRow';
import { MemoryItem } from '@/memories/MemoryItem';
import { useAppNavigation } from '@/navigation/routes';
import { canShowOffer } from '@/plus/canShowOffer';
import { getDay } from '@/rules/days';
import { useStretch } from '@/store/store';
import { ActionButton } from '@/ui/ActionButton';
import { Announcement } from '@/ui/Announcement';
import { FooterActions } from '@/ui/FooterActions';
import { GradientCard } from '@/ui/GradientCard';
import { Page } from '@/ui/Page';
import { SectionTitle } from '@/ui/SectionTitle';
import { Words } from '@/ui/Words';
import { describeRecap } from './describeRecap';
import { describeCategories, describeDays } from './describeWeek';
import { paceWords } from './paceWords';
import { type RecapWeek } from './useRecap';
import { WeekBars } from './WeekBars';

type Properties = {
  readonly onAskAgain: () => void;
  readonly recap: RecapWeek;
};

export const LookBack = ({ onAskAgain, recap }: Properties) => {
  const { activeDays, answer, bestEntry, categories, change, days } = recap;
  const { name, start, week } = recap;
  const navigation = useAppNavigation();
  const kinds = describeCategories(categories);
  const { lead, title } = describeRecap({ activeDays, change, name });

  const handleShare = useCallback(() => {
    navigation.push('Recap', { step: 'share', week });
  }, [navigation, week]);

  const handleDone = useCallback(() => {
    const { offers } = useStretch.getState();
    const trigger = 'recap';

    if (
      !getAccess().isPlus &&
      canShowOffer({ offers, today: getDay(now()), trigger })
    ) {
      navigation.replace('Offer', { trigger });
    } else {
      navigation.goBack();
    }
  }, [navigation]);

  return (
    <Page
      footer={
        <FooterActions
          main={
            <ActionButton
              onPress={handleShare}
              title="Share my week"
            />
          }
          second={
            <ActionButton
              kind="quiet"
              onPress={handleDone}
              title="Done"
            />
          }
        />
      }
      lead={lead}
      title={title}
    >
      <Announcement text={title} />
      <GradientCard hasRings>
        <View
          accessibilityLabel={`${describeDays(days)} ${kinds}`}
          accessible
          gap={spacing.$20}
        >
          <WeekBars days={days} />
          <View gap={spacing.$4}>
            <Words
              isOnGradient
              size="strong"
              title="The taller the day, the longer it felt"
            />
            <Words
              isOnGradient
              title={kinds}
            />
          </View>
        </View>
      </GradientCard>
      {answer && start && change !== undefined ? (
        <View gap={spacing.$16}>
          <SectionTitle
            action={{ onPress: onAskAgain, title: 'Change my answer' }}
            title="Then and now"
          />
          <BarRow
            color="mutedForeground"
            label="When you started"
            length={start.pace}
            value={paceWords[start.pace]}
          />
          <BarRow
            label={name}
            length={answer.pace}
            value={paceWords[answer.pace]}
          />
        </View>
      ) : null}
      {bestEntry && getChallenge(bestEntry.challengeId) ? (
        <View gap={spacing.$4}>
          <SectionTitle title="The one to remember" />
          <MemoryItem entry={bestEntry} />
        </View>
      ) : null}
    </Page>
  );
};
