import { icons } from '@/ui/icons';
import { describeMinutes } from '@/words';
import { type Fact } from './FactList';
import { type JourneyView } from './getJourneyView';
import { type WaitingDay } from './getWaitingDay';

type Context = {
  isPlus: boolean;
  /** The journey under way, when it is another one. */
  other?: { done: number; title: string };
  /** The day that waits for Oddquest+, of the one under way. */
  waiting?: WaitingDay;
};

type Copy = {
  /** What the main button says. */
  action: string;
  facts: Fact[];
};

const getOpenFacts = (
  { done, takesToday, wasFinished }: JourneyView,
  { isPlus, other }: Context,
): Fact[] => [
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
  ...(takesToday
    ? [
        {
          icon: icons.someDay,
          text: `Day ${done + 1} takes the place of today’s challenge.`,
        },
      ]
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
          text:
            done > 0
              ? 'The free plan has its first three days. After that it waits, and your daily challenges go on.'
              : 'On the free plan you get the first three days of one journey, so pick the one you like most. After that it waits, and your daily challenges go on.',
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

const getStatusFacts = (view: JourneyView, context: Context): Fact[] => {
  const { done, status, when } = view;
  const { waiting } = context;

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
          text:
            done > 0
              ? `The free plan has the first three days of one journey. Day ${done + 1} of this one opens with Oddquest+.`
              : 'The free plan has the first three days of one journey, and you’ve started another one. With Oddquest+ you can take all three.',
        },
      ];
    }
    case 'paused': {
      return [
        {
          icon: icons.locked,
          text: `Day ${done + 1} waits here, and opens with Oddquest+.${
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
      return getOpenFacts(view, context);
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
          ? 'One day is changed, because you did its challenge lately.'
          : `${renewed} days are changed, because you did their challenges lately.`,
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
    locked: 'See Oddquest+',
    open: getOpenAction(view, context),
    paused: 'See Oddquest+',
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

/** What to ask before the one under way stops. */
export const getStopQuestion = ({
  canReturn,
  done,
  title,
}: {
  /** Whether it can be started again on this person's plan. */
  canReturn: boolean;
  done: number;
  title: string;
}) => {
  const again =
    done === 0
      ? 'You can start it again any time.'
      : 'You can start again any time, and it goes on where you left off.';

  return {
    action: 'Stop',
    detail: [
      ...(done === 0
        ? ['Today’s challenge stays, and tomorrow is an ordinary day again.']
        : [
            'What you’ve done stays in your memories.',
            'Today’s challenge stays too, and tomorrow is an ordinary day again.',
          ]),
      canReturn ? again : 'Going on with it later is part of Oddquest+.',
    ].join(' '),
    keep: 'Keep going',
    title: `Stop ${title}?`,
  };
};
