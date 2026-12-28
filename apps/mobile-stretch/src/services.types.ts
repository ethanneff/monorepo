import { type OnboardingStep } from '@/store/types';
import { type Category, type Entry } from '@/types';

/**
Everything Stretch counts. Only ids, categories, counts, and plan names belong
here: never a note, a photo, or an answer.
*/
export type Events = {
  challenge_finished: Challenge & { source: Entry['source'] };
  challenge_swapped: Challenge;
  lapse_answered: Record<string, never>;
  offer_closed: { trigger: Trigger };
  offer_viewed: { trigger: Trigger };
  onboarding_step_finished: { step: OnboardingStep };
  purchase_failed: Sale;
  purchase_finished: Sale;
  recap_shared: { active_days: number };
  recap_viewed: { active_days: number };
  reflection_answered: Challenge;
  restore_finished: { plan: 'none' | Plan };
  trial_started: Sale;
};

/** Every name this app may send, so a typo fails type checking. */
export type ServiceNames = {
  email: 'welcome';
  entitlement: 'premium';
  event: 'services_checked' | keyof Events;
};
type Challenge = { category: Category; challenge_id: string };
type Plan = 'month' | 'year';
type Sale = { plan: Plan; trigger: Trigger };

type Trigger = 'feature' | 'onboarding' | 'recap';
