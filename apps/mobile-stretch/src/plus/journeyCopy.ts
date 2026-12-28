import { type Fact } from './FactList';
import { type JourneyView } from './getJourneyView';

type Context = {
  isPlus: boolean;
  /** The journey under way, when it is another one. */
  other?: string;
};

type Copy = {
  /** What the main button says. */
  action: string;
  facts: Fact[];
  /** What starting it would cost. */
  warning?: string;
};

const getFacts = (
  { adapted, before, done, length, renewed, status, when }: JourneyView,
  { isPlus, other }: Context,
): Fact[] => {
  const changed: Fact[] = [
    {
      count: adapted,
      icon: 'tune-variant' as const,
      text:
        adapted === 1
          ? 'One day is changed to fit your choices.'
          : `${adapted} of the ${length} days are changed to fit your choices.`,
    },
    {
      count: renewed,
      icon: 'autorenew' as const,
      text:
        renewed === 1
          ? 'One day is new, because you did its challenge lately.'
          : `${renewed} days are new, because you did their challenges lately.`,
    },
  ]
    .filter(({ count }) => count > 0)
    .map(({ icon, text }) => ({ icon, text }));

  switch (status) {
    case 'active': {
      return [
        {
          icon: 'calendar-check',
          text:
            when === 'today'
              ? `Day ${done + 1} is today’s challenge.`
              : `Day ${done + 1} comes tomorrow.`,
        },
        {
          icon: 'heart-outline',
          text: 'A day you miss isn’t lost. The journey waits for you.',
        },
        ...changed,
      ];
    }
    case 'locked': {
      return [
        {
          icon: 'lock-outline',
          text: 'The free plan has the first three days of one journey, and you’ve started another one. With Stretch+ you can take all three.',
        },
        ...changed,
      ];
    }
    case 'paused': {
      return [
        {
          icon: 'lock-outline',
          text: `You’ve done your ${done} free days. Day ${done + 1} waits here and opens with Stretch+.`,
        },
        {
          icon: 'white-balance-sunny',
          text: 'Until then you get a daily challenge as usual, and your memories stay.',
        },
        ...changed,
      ];
    }
    default: {
      const past: Fact = {
        icon: 'history',
        text: `You’ve done ${before} days of it before.`,
      };
      const free: Fact = {
        icon: 'lock-open-outline',
        text: 'On the free plan you get the first three days. After that the journey waits, and your daily challenges go on.',
      };
      const underWay: Fact = {
        icon: 'map-marker-path',
        text: `You’re on ${other} right now.`,
      };

      return [
        ...(before > 0 ? [past] : []),
        {
          icon: 'white-balance-sunny',
          text: 'One challenge a day, in place of your daily one. A day you miss isn’t lost.',
        },
        ...(isPlus ? [] : [free]),
        ...(other ? [underWay] : []),
        ...changed,
      ];
    }
  }
};

/** What the journeys screen says about the chosen one. */
export const getJourneyCopy = (view: JourneyView, context: Context): Copy => {
  const { status, when } = view;
  const { isPlus, other } = context;
  const start = isPlus ? 'Start this journey' : 'Start the free three days';
  const actions: Record<JourneyView['status'], string> = {
    active: when === 'today' ? 'Go to today’s challenge' : 'Go to today',
    locked: 'See Stretch+',
    open: other ? 'Switch to this journey' : start,
    paused: 'See Stretch+',
  };

  return {
    action: actions[status],
    facts: getFacts(view, context),
    ...(status === 'open' &&
      other && {
        warning: `Switching starts ${other} over. Your memories stay.`,
      }),
  };
};
