import { useCallback } from 'react';
import Animated, { FadeIn } from 'react-native-reanimated';
import { getChallenge } from '@/challenges/library';
import { useAppNavigation } from '@/navigation/routes';
import { getEntryText } from '@/store/entries';
import { useStretch } from '@/store/store';
import { type Entry } from '@/types';
import { ActionButton } from '@/ui/ActionButton';
import { ChangeAnnouncement } from '@/ui/ChangeAnnouncement';
import { Notice } from '@/ui/Notice';
import { Page } from '@/ui/Page';
import { ChallengePanel } from './ChallengePanel';
import { type Moment } from './getMoment';
import { Greeting } from './Greeting';
import { Invitation } from './Invitation';
import { MomentPart } from './MomentPart';
import { PaymentRow } from './PaymentRow';
import { SwapActions } from './SwapActions';
import { ThisWeek } from './ThisWeek';
import { TrialNote } from './TrialNote';
import { useDayLines } from './useDayLines';
import { useEndingTrial } from './useEndingTrial';
import { useSwap } from './useSwap';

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
  const prefersEasier = useStretch((state) => state.prefersEasier);
  const text = entry && getEntryText(entry, prefersEasier);
  const trial = useEndingTrial(day);
  const id = entry?.id;
  const challenge = entry && getChallenge(entry.challengeId);
  // Someone who just did the first one owes nothing more today.
  const isExtra = moment?.kind === 'first' && moment.entry !== undefined;

  const lines = useDayLines({ day, entry, hasMoment: moment !== undefined });
  const { handleSwap, handleUndo, left, swappedId } = useSwap({
    day,
    entry,
    isPlus,
    onSwapped,
  });

  const handleDone = useCallback(() => {
    if (!id) {
      return;
    }

    // Having begun keeps it open here if another phone swaps it now.
    useStretch.getState().actions.saveDraft(id, {});
    navigation.navigate('Reflect', { entryId: id });
  }, [id, navigation]);

  return (
    <Page
      footer={
        <ActionButton
          onPress={handleDone}
          title="Done it"
        />
      }
      second={
        <SwapActions
          isPlus={isPlus}
          left={left}
          onSwap={handleSwap}
          onUndo={handleUndo}
        />
      }
    >
      <Greeting
        day={day}
        lines={lines}
        moment={moment}
      />
      <PaymentRow />
      {trial ? <TrialNote trial={trial} /> : <Invitation time={time} />}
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
            closedTitle={isExtra ? 'One more, if you like' : undefined}
            entry={entry}
            isOpen={isOpen}
          />
        </Animated.View>
      )}
      {/* The reveal, a swap, and another version each bring new words. */}
      <ChangeAnnouncement text={isOpen ? text : undefined} />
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
