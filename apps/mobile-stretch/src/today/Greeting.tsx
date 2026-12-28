import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { categories } from '@/ui/categories';
import { formatDay } from '@/ui/formatDay';
import { Heading } from '@/ui/Heading';
import { Words } from '@/ui/Words';
import { count } from './count';
import { type Moment } from './getMoment';

type Properties = {
  readonly day: string;
  /** Shown on a day that has no words of its own. */
  readonly detail?: string;
  readonly moment?: Moment;
};

const getWords = (moment: Moment): { detail: string; title: string } => {
  // Every kind has its words, which the types check.
  // eslint-disable-next-line default-case
  switch (moment.kind) {
    case 'first': {
      return {
        detail: 'This challenge was picked to fit your choices.',
        title: 'Your first day',
      };
    }
    case 'fortnight': {
      return {
        detail: moment.category
          ? `${categories[moment.category].title} challenges have felt longest to you, so you’ll see a few more of them.`
          : 'Two weeks of days you can tell apart.',
        title: 'Two weeks in',
      };
    }
    case 'month': {
      return {
        detail: 'Your whole month is below, each day as long as it felt.',
        title: 'One month in',
      };
    }
    case 'return': {
      return {
        detail:
          moment.total === 1
            ? 'The day you saved is still here.'
            : `All ${count(moment.total, 'day')} you saved are still here.`,
        title: 'Welcome back',
      };
    }
    case 'second': {
      return {
        detail: 'It’s already a memory. Here is something new.',
        title: 'Day one is saved',
      };
    }
    case 'week': {
      return {
        detail: moment.entry
          ? 'The day that felt longest so far is below.'
          : 'Your first week is saved.',
        title: 'One week in',
      };
    }
  }
};

/** The quiet lines above the challenge, and the screen's name when read out. */
export const Greeting = ({ day, detail, moment }: Properties) => {
  const words = moment ? getWords(moment) : { detail, title: formatDay(day) };

  return (
    <View gap={spacing.$4}>
      <Heading
        size="section"
        title={words.title}
      />
      {words.detail ? (
        <Words
          color="mutedForeground"
          title={words.detail}
        />
      ) : null}
    </View>
  );
};
