import { useCallback } from 'react';
import { useAccess } from '@/access';
import { now } from '@/clock';
import { type Feature, type Routes } from '@/navigation/routes';
import { getDay } from '@/rules/days';
import { useStretch } from '@/store/store';
import { ActionButton } from '@/ui/ActionButton';
import { formatDay } from '@/ui/formatDay';
import { Page } from '@/ui/Page';
import { BenefitList } from './BenefitList';
import { Hero } from './Hero';
import { getOfferCopy } from './offerCopy';
import { TrialReminder } from './TrialReminder';

type Properties = Routes['Offer'] & {
  readonly onOpen: (feature: Feature) => void;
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

/** What is open now, right after someone got Stretch+. */
export const PlusWelcome = ({ feature, onOpen, trigger }: Properties) => {
  const { subscription } = useAccess();
  const next = feature ?? firsts[trigger];
  const { endsAt } = subscription;
  const trialEnd =
    endsAt !== undefined && subscription.isTrial
      ? formatDay(getDay(endsAt))
      : undefined;
  const { benefits } = getOfferCopy({
    feature: next,
    state: useStretch.getState(),
    today: getDay(now()),
    trigger: 'feature',
  });

  const handleOpen = useCallback(() => {
    onOpen(next);
  }, [next, onOpen]);

  return (
    <Page
      footer={
        <ActionButton
          onPress={handleOpen}
          title={actions[next]}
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
        title="Welcome to Stretch+"
      >
        <BenefitList benefits={benefits} />
      </Hero>
      {trialEnd === undefined ? null : <TrialReminder trialEnd={trialEnd} />}
    </Page>
  );
};
