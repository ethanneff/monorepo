import { type Category, type Comfort, type Exclusion } from '@/types';

/** What can be hard for someone. `moving` is walking, stairs, lifting, or both hands. */
export type Ability = 'hearing' | 'moving' | 'seeing' | 'standing';

export type Challenge = {
  /** The journey it ends. It comes only there, so an ending is never a repeat. */
  arrival?: string;
  /** What `text` can't be done without. Reading and writing on the phone is not `seeing`. */
  asks?: Ability[];
  category: Category;
  comfort: Comfort;
  cost: 'free' | 'small';
  easier?: Easier;
  exclusions: Exclusion[];
  id: string;
  /** The doing alone, without the trip there. */
  minutes: number;
  needs?: Need[];
  /** When it works outdoors in a cold state. Always, when missing. */
  seasons?: Season[];
  text: string;
  /** Most people would go there specially. */
  trip?: true;
  why: string;
};

export type Choices = {
  comfort: Comfort;
  exclusions: Exclusion[];
  /** What to make easier. Nothing picked relies on these. */
  hard?: Ability[];
  /** "I work with others." Off when missing, as in what was saved before. */
  hasJob?: boolean;
  interests: Category[];
  /** "I'm up early." Off when missing. */
  isEarly?: boolean;
};

/**
What a day may not have. `company`, anyone else at all, also by phone or
message, is left out by the exclusion of that name; `early` and `job` until switched on. An
`errand` one only works when out for something else, and is never the day's
challenge. `daylight` comes only while enough of the day is left.
*/
export type Need = 'company' | 'daylight' | 'early' | 'errand' | 'job';

export type Season = 'fall' | 'spring' | 'summer' | 'winter';

/** The same idea with less to do. It never needs a trip. */
type Easier = {
  /** Every ability it does without, so someone who finds these hard can do it. */
  helps: Ability[];
  /** Left out when it takes as long. */
  minutes?: number;
  text: string;
  /** Left out when the first reason is true of it too. */
  why?: string;
};
