import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { CardNotice } from '@/plus/CardNotice';
import { useStretch } from '@/store/store';
import { type Entry } from '@/types';
import { Page } from '@/ui/Page';
import { SectionTitle } from '@/ui/SectionTitle';
import { EntryRow } from './EntryRow';
import { ErrandCard } from './ErrandCard';
import { getJourneyLine } from './getJourneyLine';
import { type Moment } from './getMoment';
import { Invitation } from './Invitation';
import { LeftOpenPart } from './LeftOpenPart';
import { MomentPart } from './MomentPart';
import { More } from './More';
import { PaymentRow } from './PaymentRow';
import { ThisWeek } from './ThisWeek';
import { TomorrowCard } from './TomorrowCard';
import { TrialNote } from './TrialNote';
import { useEndingTrial } from './useEndingTrial';
import { useLeftOpen } from './useLeftOpen';

type Properties = {
  readonly day: string;
  readonly entry: Entry;
  readonly isPlus: boolean;
  readonly moment?: Moment;
  readonly time: number;
};

/** Today, once its challenge is done. Nothing here asks for more. */
export const DoneDay = ({ day, entry, isPlus, moment, time }: Properties) => {
  const entries = useStretch((state) => state.entries);
  const journey = useStretch((state) => state.journey);
  const trial = useEndingTrial(day);
  const leftOpen = useLeftOpen(time);

  return (
    <Page
      lead={getJourneyLine({ entries, journey }, entry)}
      title="Today is done"
    >
      <PaymentRow />
      <CardNotice />
      {trial ? <TrialNote trial={trial} /> : null}
      <LeftOpenPart
        leftOpen={leftOpen}
        showsRun
      />
      <Invitation
        mayRecap={!leftOpen}
        time={time}
      />
      <TomorrowCard
        day={day}
        isPlus={isPlus}
      />
      <View gap={spacing.$4}>
        <SectionTitle title="Today’s memory" />
        <EntryRow entry={entry} />
      </View>
      <ErrandCard day={day} />
      {moment ? (
        <MomentPart
          day={day}
          moment={moment}
        />
      ) : null}
      <ThisWeek day={day} />
      <More isPlus={isPlus} />
    </Page>
  );
};
