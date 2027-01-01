import { type Feature } from '@/navigation/routes';
import { type OnboardingStep } from '@/store/types';
import { type Category, type Entry } from '@/types';

/**
Everything Oddquest counts. Only ids, categories, counts, and plan names belong
here: never a note, a photo, or an answer someone wrote. `track` adds the day.
*/
export type Events = {
  challenge_finished: Challenge & { source: Entry['source'] };
  challenge_swapped: Challenge;
  lapse_answered: { reason?: LapseReason };
  offer_closed: Offer;
  offer_viewed: Offer;
  onboarding_step_finished: { step: OnboardingStep };
  purchase_cancelled: Sale;
  purchase_failed: Sale;
  purchase_finished: Sale;
  /** It waits for a bank, a parent, or cash. RevenueCat hears how it ends. */
  purchase_pending: Sale;
  /** Someone tapped the button. One of the others follows. */
  purchase_started: Sale;
  recap_shared: { active_days: number };
  recap_viewed: { active_days: number };
  reflection_answered: Challenge;
  restore_finished: { plan: 'none' | Plan };
  trial_started: Sale;
};

/** The fixed answers to why someone left Oddquest+. */
export type LapseReason =
  'broken' | 'challenges' | 'curious' | 'price' | 'unused';

/** Every name this app may send, so a typo fails type checking. */
export type ServiceNames = {
  email: 'welcome';
  entitlement: 'premium';
  event: 'services_checked' | keyof Events;
};

/** The id is one of the library's. `track` sends no other. */
type Challenge = { category: Category; challenge_id: string };

type Offer = {
  /** What someone tapped to get here. */
  feature?: Feature;
  /** The plan that is picked, or none while the store gave no prices. */
  plan?: 'none' | Plan;
  trigger: Trigger;
};

type Plan = 'month' | 'year';
type Sale = { plan: Plan; trigger: Trigger };
type Trigger = 'feature' | 'onboarding' | 'recap';
