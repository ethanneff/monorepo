import { type Category, type Comfort, type Exclusion } from '@/types';

export type Challenge = {
  category: Category;
  comfort: Comfort;
  cost: 'free' | 'small';
  /** A version for someone with limited mobility. */
  easier?: string;
  exclusions: Exclusion[];
  id: string;
  minutes: number;
  season?: 'summer' | 'winter';
  text: string;
  why: string;
};

export type Choices = {
  comfort: Comfort;
  exclusions: Exclusion[];
  interests: Category[];
};
