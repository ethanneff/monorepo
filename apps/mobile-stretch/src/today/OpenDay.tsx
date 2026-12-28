import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { Fragment, useCallback, useState } from 'react';
import Animated, { FadeIn } from 'react-native-reanimated';
import { track } from '@/analytics';
import { getChallenge } from '@/challenges/library';
import { useAppNavigation } from '@/navigation/routes';
import { selectToday } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { type Entry } from '@/types';
import { ActionButton } from '@/ui/ActionButton';
import { Announcement } from '@/ui/Announcement';
import { Notice } from '@/ui/Notice';
import { Page } from '@/ui/Page';
import { Words } from '@/ui/Words';
import { askBeforeLosing } from './askBeforeLosing';
import { ChallengePanel } from './ChallengePanel';
import { getJourneyLine } from './getJourneyLine';
import { type Moment } from './getMoment';
import { getSwapsLeft } from './getSwapsLeft';
import { Greeting } from './Greeting';
import { Invitation } from './Invitation';
import { MomentPart } from './MomentPart';
import { ThisWeek } from './ThisWeek';

type Properties = {
  readonly day: string;
  readonly entry?: Entry;
  readonly isOpen: boolean;
  readonly isPlus: boolean;
  readonly moment?: Moment;
  readonly onSwapped: (id: string) => void;
  readonly time: number;
};

/** Today, while its challenge is still to do. */
export const OpenDay = ({
  day,
  entry,
  isOpen,
  isPlus,
  moment,
  onSwapped,
  time,
}: Properties) => {
  const navigation = useAppNavigation();
  const entries = useStretch((state) => state.entries);
  const journey = useStretch((state) => state.journey);
  // Announced when it appears while someone is here, not on every visit.
  const [isNew, setIsNew] = useState(!isOpen);
  const [swappedId, setSwappedId] = useState<string>();
  const id = entry?.id;
  const challenge = entry && getChallenge(entry.challengeId);
  const swapsLeft = getSwapsLeft(Object.values(entries), day, isPlus);

  const journeyLine = entry
    ? getJourneyLine({ entries, journey }, entry)
    : undefined;

  const handleDone = useCallback(() => {
    if (id) {
      navigation.navigate('Reflect', { entryId: id });
    }
  }, [id, navigation]);

  const handleSwap = useCallback(() => {
    const swap = (discardDraft: boolean): void => {
      const { actions } = useStretch.getState();

      if (!id || !challenge) {
        return;
      }

      const result = actions.swap(id, isPlus, { discardDraft });

      if (result === 'hasDraft') {
        askBeforeLosing({
          keep: 'Keep this one',
          lose: 'Swap and delete the note',
          onLose: () => {
            swap(true);
          },
          text: 'You started a note about it. Swapping deletes the note.',
          title: 'Swap this challenge?',
        });
      }

      const fresh = selectToday(useStretch.getState(), day);

      if (!(result === 'done' && fresh)) {
        return;
      }

      track('challenge_swapped', {
        category: challenge.category,
        challenge_id: challenge.id,
      });
      setIsNew(true);
      setSwappedId(fresh.id);
      onSwapped(fresh.id);
    };

    swap(false);
  }, [challenge, day, id, isPlus, onSwapped]);

  const handleOffer = useCallback(() => {
    navigation.navigate('Offer', { feature: 'swaps', trigger: 'feature' });
  }, [navigation]);

  const swapPart = (() => {
    if (swapsLeft > 0) {
      return (
        <ActionButton
          kind="quiet"
          onPress={handleSwap}
          title="Swap it for another"
        />
      );
    }

    return isPlus ? (
      <View
        justifyContent="center"
        minHeight={spacing.$48}
      >
        <Words
          size="detail"
          textAlign="center"
          title="That was the last swap for today"
        />
      </View>
    ) : (
      <ActionButton
        kind="quiet"
        onPress={handleOffer}
        title="Swap again with Stretch+"
      />
    );
  })();

  return (
    <Page
      footer={
        <Fragment>
          <ActionButton
            onPress={handleDone}
            title="Done it"
          />
          {swapPart}
        </Fragment>
      }
    >
      <Greeting
        day={day}
        detail={journeyLine}
        moment={moment}
      />
      <Invitation time={time} />
      {entry && !challenge ? (
        <Notice text="This challenge needs a newer version of Stretch. Update the app to see it." />
      ) : (
        <Animated.View
          entering={
            id !== undefined && id === swappedId
              ? FadeIn.duration(300)
              : undefined
          }
          key={id === swappedId ? id : 'first'}
          style={{ flexGrow: 1 }}
        >
          <ChallengePanel
            challenge={challenge}
            isOpen={isOpen}
          />
        </Animated.View>
      )}
      {isNew && isOpen && challenge ? (
        <Announcement text={challenge.text} />
      ) : null}
      {moment ? (
        <MomentPart
          day={day}
          moment={moment}
        />
      ) : null}
      <ThisWeek day={day} />
    </Page>
  );
};
