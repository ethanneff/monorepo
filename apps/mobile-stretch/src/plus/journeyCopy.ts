import { icons } from '@/ui/icons';
import { describeMinutes } from '@/words';
import { type Fact } from './FactList';
import { type JourneyView } from './getJourneyView';
import { type WaitingDay } from './getWaitingDay';

type Context = {
  isPlus: boolean;
  /** The journey under way, when it is another one. */
  other?: { done: number; title: string };
  /** The day that waits for Stretch+, of the one under way. */
  waiting?: WaitingDay;
};

type Copy = {
  /** What the main button says. */
  action: string;
  facts: Fact[];
};

const getStatusFacts = (
  { done, status, wasFinished, when }: JourneyView,
  { isPlus, other, waiting }: Context,
): Fact[] => {
  switch (status) {
    case 'active': {
      return [
        {
          icon: icons.someDay,
          text:
            when === 'today'
              ? `Day ${done + 1} is today’s challenge.`
              : `Day ${done + 1} comes tomorrow.`,
        },
        {
          icon: icons.kindness,
          text: 'A day you miss isn’t lost. The journey waits for you.',
        },
      ];
    }
    case 'locked': {
      return [
        {
          icon: icons.locked,
          text: 'The free plan has the first three days of one journey, and you’ve started another one. With Stretch+ you can take all three.',
        },
      ];
    }
    case 'paused': {
      return [
        {
          icon: icons.locked,
          text: `Day ${done + 1} waits here, and opens with Stretch+.${
            waiting
              ? ` It’s something ${waiting.challenge.category}, ${describeMinutes(waiting.challenge)}.`
              : ''
          }`,
        },
        {
          icon: icons.today,
          text: 'Until then you get a daily challenge as usual, and your memories stay.',
        },
      ];
    }
    default: {
      return [
        ...(wasFinished
          ? [
              {
                icon: icons.past,
                text: 'You’ve done all of it before. It begins again with day 1.',
              },
            ]
          : []),
        ...(done > 0
          ? [{ icon: icons.past, text: `It goes on with day ${done + 1}.` }]
          : []),
        {
          icon: icons.today,
          text: 'One challenge a day, in place of your daily one. A day you miss isn’t lost.',
        },
        ...(isPlus
          ? []
          : [
              {
                icon: icons.opened,
                text: 'On the free plan you get the first three days of one journey, so pick the one you like most. After that it waits, and your daily challenges go on.',
              },
            ]),
        ...(other
          ? [
              {
                icon: icons.journeys,
                text: `You’re on ${other.title} right now.`,
              },
            ]
          : []),
      ];
    }
  }
};

const getChangeFacts = ({ adapted, length, renewed }: JourneyView): Fact[] =>
  [
    {
      count: adapted,
      icon: icons.choices,
      text:
        adapted === 1
          ? 'One day is changed to fit your choices.'
          : `${adapted} of the ${length} days are changed to fit your choices.`,
    },
    {
      count: renewed,
      icon: icons.renewed,
      text:
        renewed === 1
          ? 'One day is new, because you did its challenge lately.'
          : `${renewed} days are new, because you did their challenges lately.`,
    },
  ]
    .filter(({ count }) => count > 0)
    .map(({ icon, text }) => ({ icon, text }));

const getOpenAction = (
  { done }: JourneyView,
  { isPlus, other }: Context,
): string => {
  if (other) {
    return 'Switch to this journey';
  }

  if (done > 0) {
    return `Go on with day ${done + 1}`;
  }

  return isPlus ? 'Start this journey' : 'Start the free three days';
};

/** What the journeys screen says about the chosen one. */
export const getJourneyCopy = (view: JourneyView, context: Context): Copy => {
  const { status, when } = view;
  const actions: Record<JourneyView['status'], string> = {
    active: when === 'today' ? 'Go to today’s challenge' : 'Go to today',
    locked: 'See Stretch+',
    open: getOpenAction(view, context),
    paused: 'See Stretch+',
  };

  return {
    action: actions[status],
    facts: [...getStatusFacts(view, context), ...getChangeFacts(view)],
  };
};

/** What one says under its name, among the others. */
export const getJourneyDetail = (
  { done, isCurrent, length, status }: JourneyView,
  isPlus: boolean,
): string | undefined => {
  if (status === 'paused') {
    return `Day ${done + 1} is waiting`;
  }

  if (isCurrent) {
    return 'Under way';
  }

  if (done > 0) {
    return `${done} of ${length} days done`;
  }

  return status === 'open' && !isPlus ? 'Pick one to try free' : undefined;
};

/** What to ask before another journey takes the place of the one under way. */
export const getSwitchQuestion = ({
  isPlus,
  other,
  title,
}: {
  isPlus: boolean;
  other: { done: number; title: string };
  title: string;
}) => {
  const kept =
    other.done === 0
      ? `You haven’t done a day of ${other.title} yet, so nothing is lost.`
      : `${other.title} keeps its place. Go back to it any time, and day ${other.done + 1} comes next.`;

  return {
    action: 'Switch',
    detail: isPlus
      ? kept
      : `${kept} The free plan has the first three days of one journey.`,
    keep: 'Stay',
    title: `Switch to ${title}?`,
  };
};
