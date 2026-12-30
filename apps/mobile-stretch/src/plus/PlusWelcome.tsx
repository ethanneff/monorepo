import { useCallback, useMemo } from 'react';
import { useAccess } from '@/access';
import { now } from '@/clock';
import { type Feature, type Routes } from '@/navigation/routes';
import { getDay } from '@/rules/days';
import { useStretch } from '@/store/store';
import { ActionButton } from '@/ui/ActionButton';
import { formatDay } from '@/ui/formatDay';
import { Page } from '@/ui/Page';
import { Words } from '@/ui/Words';
import { BenefitList } from './BenefitList';
import { getJourneyView } from './getJourneyView';
import { getWaitingDay } from './getWaitingDay';
import { Hero } from './Hero';
import { getOfferCopy } from './offerCopy';
import { TrialReminder } from './TrialReminder';

type Properties = Routes['Offer'] & {
  readonly onOpen: (feature?: Feature) => void;
};

const actions: Record<Feature, string> = {
  extras: 'Choose an extra challenge',
  insights: 'See your insights',
  journeys: 'Choose a journey',
  memories: 'See all your memories',
  search: 'Search your memories',
  swaps: 'Back to today’s challenge',
};

const firsts: Record<Routes['Offer']['trigger'], Feature> = {
  feature: 'extras',
  onboarding: 'journeys',
  recap: 'insights',
};

/** What is open now, right after someone got Oddquest+. */
export const PlusWelcome = ({ feature, onOpen, trigger }: Properties) => {
  const { subscription } = useAccess();
  const today = getDay(now());
  // Today's challenge changes once it is on, and this page stays as it opened.
  const waiting = useMemo(() => {
    const state = useStretch.getState();
    const day = getWaitingDay(state);

    return (
      day && {
        ...day,
        when: getJourneyView(state, { id: day.id, isPlus: true, today }).when,
      }
    );
  }, [today]);
  const next = feature ?? (waiting ? 'journeys' : firsts[trigger]);
  const isDayNext = next === 'journeys' && waiting?.when === 'today';
  const action =
    next === 'journeys' && waiting ? 'See your journey' : actions[next];
  const { endsAt } = subscription;
  const trialEnd =
    endsAt !== undefined && subscription.isTrial
      ? formatDay(getDay(endsAt))
      : undefined;
  const { benefits } = getOfferCopy({
    feature: next,
    state: useStretch.getState(),
    today,
    trigger: 'feature',
  });

  const handleOpen = useCallback(() => {
    onOpen(isDayNext ? undefined : next);
  }, [isDayNext, next, onOpen]);

  return (
    <Page
      footer={
        <ActionButton
          onPress={handleOpen}
          title={isDayNext ? `Go on with day ${waiting.day}` : action}
        />
      }
    >
      <Hero
        isNew
        lead={
          trialEnd === undefined
            ? 'Thank you. All of this is open now:'
            : `It’s free until ${trialEnd}. All of this is open now:`
        }
        title="Welcome to Oddquest+"
      >
        <BenefitList benefits={benefits} />
      </Hero>
      {waiting?.when === 'tomorrow' ? (
        <Words
          title={`Day ${waiting.day} of ${waiting.title} comes tomorrow, because you’ve already begun today’s challenge.`}
        />
      ) : null}
      {trialEnd === undefined ? null : <TrialReminder trialEnd={trialEnd} />}
    </Page>
  );
};
