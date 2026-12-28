import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { Fragment, useMemo } from 'react';
import { useStretch } from '@/store/store';
import { formatDay } from '@/ui/formatDay';
import { SectionTitle } from '@/ui/SectionTitle';
import { Words } from '@/ui/Words';
import { count } from './count';
import { DayLetters } from './DayLetters';
import { DayRow } from './DayRow';
import { describeDays } from './describeDays';
import { EntryRow } from './EntryRow';
import { type Moment } from './getMoment';
import { getMonth } from './getWeek';

type Properties = { readonly day: string; readonly moment: Moment };

const titles: Partial<Record<Moment['kind'], string>> = {
  month: 'Your days so far',
  return: 'Where you left off',
  second: 'Your first day',
  week: 'Your longest day so far',
};

/** What a special day shows under the challenge. */
export const MomentPart = ({ day, moment }: Properties) => {
  const entries = useStretch((state) => state.entries);
  const weeks = useMemo(
    () =>
      moment.kind === 'month' ? getMonth(Object.values(entries), day) : [],
    [day, entries, moment.kind],
  );
  const saved = weeks.flat().filter(({ state }) => state === 'done').length;
  const title = titles[moment.kind];
  const entry = 'entry' in moment ? moment.entry : undefined;
  const hasContent = entry ?? moment.kind === 'month';

  return title && hasContent ? (
    <View gap={spacing.$8}>
      <SectionTitle title={title} />
      {entry ? <EntryRow entry={entry} /> : null}
      {moment.kind === 'month' ? (
        <Fragment>
          <Words
            color="mutedForeground"
            title={`${count(saved, 'day')} saved in ${count(weeks.length, 'week')}`}
          />
          <DayLetters />
          {weeks.map((days) => (
            <DayRow
              accessibilityLabel={`Week of ${formatDay(days[0].day)}. ${describeDays(days)}`}
              days={days}
              key={days[0].day}
            />
          ))}
        </Fragment>
      ) : null}
    </View>
  ) : null;
};
