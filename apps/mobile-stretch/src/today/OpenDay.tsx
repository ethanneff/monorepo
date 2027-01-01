import { View } from '@shared/components';
import { getChallenge } from '@/challenges/library';
import { CardNotice } from '@/plus/CardNotice';
import { getEntryText } from '@/store/entries';
import { useStretch } from '@/store/store';
import { type Entry } from '@/types';
import { ActionButton } from '@/ui/ActionButton';
import { ChangeAnnouncement } from '@/ui/ChangeAnnouncement';
import { Notice } from '@/ui/Notice';
import { Page } from '@/ui/Page';
import { useTextSize } from '@/ui/useTextSize';
import { BySize } from './BySize';
import { ErrandCard } from './ErrandCard';
import { type Moment } from './getMoment';
import { Greeting } from './Greeting';
import { Invitation } from './Invitation';
import { LeftOpenPart } from './LeftOpenPart';
import { MomentPart } from './MomentPart';
import { More } from './More';
import { PaymentRow } from './PaymentRow';
import { SwapAction } from './SwapAction';
import { SwapLink } from './SwapLink';
import { SwapOffer } from './SwapOffer';
import { ThisWeek } from './ThisWeek';
import { TodayPanel } from './TodayPanel';
import { TrialNote } from './TrialNote';
import { useDayLines } from './useDayLines';
import { useDoneIt } from './useDoneIt';
import { useEarlierDay } from './useEarlierDay';
import { useEndingTrial } from './useEndingTrial';
import { useJourneyLine } from './useJourneyLine';
import { useSwap } from './useSwap';
import { useWaiting } from './useWaiting';
import { WaitingRow } from './WaitingRow';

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
  const handleDone = useDoneIt(entry?.id);
  const { isLarge } = useTextSize();
  const hard = useStretch(({ choices }) => choices.hard);
  const journeyLine = useJourneyLine(entry);
  const text = entry && getEntryText(entry, hard);
  const trial = useEndingTrial(day);
  const id = entry?.id;
  const challenge = entry && getChallenge(entry.challengeId);
  // Someone who just did the first one owes nothing more today.
  const closedTitle =
    moment?.kind === 'first' && moment.entry
      ? 'One more, if you like'
      : undefined;
  const waiting = useWaiting(isPlus);
  const news = waiting?.isNews ? waiting : undefined;

  const { card, doneTitle, finish, hasLeftOpen, runPlace } =
    useEarlierDay(time);

  // At most one thing comes between the greeting and the challenge.
  const isFree = !trial && !hasLeftOpen;

  const lines = useDayLines({
    day,
    entry,
    hasMoment: moment !== undefined,
    runPlace,
    waiting: news,
  });
  const { handleSwap, handleUndo, left, swappedId } = useSwap({
    day,
    entry,
    isPlus,
    onSwapped,
  });

  return (
    <Page
      footer={
        <ActionButton
          onPress={handleDone}
          title={doneTitle}
        />
      }
      second={
        isLarge ? undefined : (
          <SwapAction
            left={left}
            onSwap={handleSwap}
          />
        )
      }
    >
      <Greeting
        action={finish}
        category={challenge?.category}
        day={day}
        journeyLine={journeyLine}
        lines={lines}
        moment={moment}
      />
      <BySize place="above">
        <PaymentRow />
        <CardNotice />
      </BySize>
      {trial ? <TrialNote trial={trial} /> : null}
      <Invitation
        isFree={isFree}
        place="above"
        time={time}
      />
      {entry && !challenge ? (
        <Notice text="This challenge needs a newer version of Oddquest. Update the app to see it." />
      ) : (
        <View flexGrow={1}>
          <TodayPanel
            closedTitle={closedTitle}
            entry={entry}
            isOpen={isOpen}
            onUndo={handleUndo}
            swappedId={swappedId}
          />
          {/* At large text it stays in reach of the challenge it changes. */}
          {isLarge ? (
            <SwapLink
              left={left}
              onSwap={handleSwap}
            />
          ) : null}
          <SwapOffer
            isPlus={isPlus}
            left={left}
          />
        </View>
      )}
      {/* The reveal and another version bring new words. A swapped one gets the focus. */}
      <ChangeAnnouncement
        key={id}
        text={isOpen ? text : undefined}
      />
      {/* Under today's, so the button is not taken for this one's. */}
      <LeftOpenPart
        leftOpen={card}
        showsRun={runPlace === 'below'}
      />
      <BySize place="below">
        <PaymentRow />
        <CardNotice />
      </BySize>
      <Invitation
        isFree={isFree}
        place="below"
        time={time}
      />
      {news ? <WaitingRow waiting={news} /> : null}
      <ErrandCard
        day={day}
        mayOffer={!moment && !news && !trial}
      />
      {moment ? (
        <MomentPart
          day={day}
          moment={moment}
        />
      ) : null}
      <ThisWeek day={day} />
      <More
        isOpen
        isPlus={isPlus}
        journeyLine={journeyLine}
      />
    </Page>
  );
};
