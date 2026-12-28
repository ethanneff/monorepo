import { type Category, type Comfort, type Exclusion } from '@/types';

export type Challenge = {
  category: Category;
  comfort: Comfort;
  cost: 'free' | 'small';
  /** The same idea with less to do: less walking, standing, sight, or hearing. */
  easier?: string;
  exclusions: Exclusion[];
  id: string;
  /** The doing alone, without the trip there. */
  minutes: number;
  needs?: Need[];
  season?: 'summer' | 'winter';
  text: string;
  /** Most people would go there specially. */
  trip?: true;
  why: string;
};

export type Choices = {
  comfort: Comfort;
  exclusions: Exclusion[];
  /** "I work with others." Off when missing, as in what was saved before. */
  hasJob?: boolean;
  interests: Category[];
  /** "I'm up early." Off when missing. */
  isEarly?: boolean;
};

/**
What a day may not have. `company`, other people in the same place, is left
out by the exclusion of that name; `early` and `job` until switched on.
*/
export type Need = 'company' | 'early' | 'job';
