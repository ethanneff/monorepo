import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { SectionTitle } from '@/ui/SectionTitle';
import { EntryRow } from './EntryRow';
import { type Moment } from './getMoment';
import { MonthPart } from './MonthPart';
import { TwoWeeksLine } from './TwoWeeksLine';

type Properties = { readonly day: string; readonly moment: Moment };

const FELT_LONGER = 4;

const getTitle = (moment: Moment): string | undefined => {
  switch (moment.kind) {
    case 'fortnight': {
      return (moment.entry.longer ?? 0) >= FELT_LONGER
        ? 'The longest day of this past week'
        : 'From this past week';
    }
    case 'return': {
      return 'Where you left off';
    }
    case 'second': {
      return 'Your first day';
    }
    case 'week': {
      return 'Your longest day so far';
    }
    default: {
      return undefined;
    }
  }
};

/** What a special day shows under the challenge. */
export const MomentPart = ({ day, moment }: Properties) => {
  if (moment.kind === 'month') {
    return <MonthPart day={day} />;
  }

  const title = getTitle(moment);
  const { entry } = moment;

  return title && entry ? (
    <View gap={spacing.$8}>
      <SectionTitle title={title} />
      {moment.kind === 'fortnight' ? <TwoWeeksLine day={day} /> : null}
      <EntryRow entry={entry} />
    </View>
  ) : null;
};
