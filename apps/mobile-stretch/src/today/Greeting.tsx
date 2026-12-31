import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { useStretch } from '@/store/store';
import { type Category } from '@/types';
import { categories } from '@/ui/categories';
import { formatDay } from '@/ui/formatDay';
import { Heading } from '@/ui/Heading';
import { type Action, TextAction } from '@/ui/TextAction';
import { useTextSize } from '@/ui/useTextSize';
import { Words } from '@/ui/Words';
import { count } from './count';
import { type Moment } from './getMoment';

type Properties = {
  /** What the last of the lines asks for. */
  readonly action?: Action;
  /** Today's kind, which the first day speaks of. */
  readonly category?: Category;
  readonly day: string;
  /** The one of the lines that opens the journeys. */
  readonly journeyLine?: string;
  /** What to know before the challenge, after the words of a special day. */
  readonly lines: (string | undefined)[];
  readonly moment?: Moment;
};

type Setting = {
  /** Whether today's is a day of a journey. */
  isJourney: boolean;
  isLarge: boolean;
  /** Today's kind, if someone asked for it. */
  picked?: Category;
};

const getFirstWords = (
  hasDone: boolean,
  { isJourney, isLarge, picked }: Setting,
): string | undefined => {
  // Nobody picked it for them, and the line about the journey says what it is.
  if (isJourney) {
    return hasDone
      ? 'What you just did counts. This is one more, only if you like.'
      : undefined;
  }

  // Large words would push the challenge off a small screen.
  if (isLarge) return hasDone ? 'One more, if you like.' : 'Picked for you.';

  if (!hasDone) {
    return picked
      ? `This is something ${picked}, as you picked.`
      : 'This challenge was picked to fit your choices.';
  }

  return picked
    ? `What you just did counts. If you’d like one more today, here is something ${picked}, as you picked.`
    : 'What you just did counts. Here is one more for today, only if you like.';
};

const getWords = (
  moment: Moment,
  setting: Setting,
): { detail?: string; title: string } => {
  // Every kind has its words, which the types check.
  // eslint-disable-next-line default-case
  switch (moment.kind) {
    case 'first': {
      return {
        detail: getFirstWords(moment.entry !== undefined, setting),
        title: moment.entry ? 'Your first day is saved' : 'Your first day',
      };
    }
    case 'fortnight': {
      return {
        detail: moment.category
          ? `${categories[moment.category].title} challenges have felt longest to you, so you’ll see a few more of them.`
          : moment.line,
        title: 'Two weeks in',
      };
    }
    case 'month': {
      return {
        detail:
          'Further down is your whole month, each day as long as it felt.',
        title: 'One month in',
      };
    }
    case 'return': {
      return {
        detail:
          moment.total === 1
            ? 'The day you saved is still here, and today can be the next one.'
            : `All ${count(moment.total, 'day')} you saved are still here, and today can be the next one.`,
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
          ? 'Further down is the day that felt longest so far.'
          : 'Your first week is saved.',
        title: 'One week in',
      };
    }
  }
};

/** The quiet lines above the challenge, and the screen's name when read out. */
export const Greeting = ({
  action,
  category,
  day,
  journeyLine,
  lines,
  moment,
}: Properties) => {
  const isPicked = useStretch(
    ({ choices }) =>
      category !== undefined && choices.interests.includes(category),
  );
  const { isLarge } = useTextSize();
  const navigation = useAppNavigation();
  const picked = isPicked ? category : undefined;
  const isJourney = journeyLine !== undefined;
  const words = moment
    ? getWords(moment, { isJourney, isLarge, picked })
    : undefined;
  const said = lines.filter((line) => line !== undefined);
  // The challenge has to stay in view, and the journey matters more.
  const hasRoom = !isJourney || (said.length < 2 && !isLarge);

  const handleAction = action?.onPress;

  const handleJourney = useCallback(() => {
    navigation.navigate('Journeys');
  }, [navigation]);

  return (
    <View gap={spacing.$4}>
      <Heading
        size="section"
        title={words?.title ?? formatDay(day)}
      />
      {hasRoom && words?.detail ? (
        <Words
          color="mutedForeground"
          title={words.detail}
        />
      ) : null}
      {said.map((line) =>
        line === journeyLine ? (
          <TextAction
            key={line}
            onPress={handleJourney}
            title={line}
          />
        ) : (
          <Words
            color="mutedForeground"
            key={line}
            title={line}
          />
        ),
      )}
      {action && handleAction ? (
        <TextAction
          onPress={handleAction}
          title={action.title}
        />
      ) : null}
    </View>
  );
};
