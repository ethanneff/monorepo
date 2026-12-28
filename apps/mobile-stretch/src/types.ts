export type Category =
  'adventurous' | 'creative' | 'mindful' | 'reflective' | 'social';

export type Comfort = 1 | 2 | 3;

export type Entry = {
  challengeId: string;
  day: string;
  deletedAt?: number;
  /** They did the easier version. While it is open, whether that one shows. */
  easier?: boolean;
  finishedAt?: number;
  id: string;
  /** The journey this was a day of. */
  journeyId?: string;
  longer?: Rating;
  note?: string;
  photo?: string;
  /** Its photo is on the phone it was added on. */
  photoElsewhere?: boolean;
  source: 'daily' | 'extra' | 'first' | 'journey';
  status: 'active' | 'done' | 'swapped';
  updatedAt: number;
};

export type Exclusion =
  'company' | 'goingOut' | 'physical' | 'spending' | 'strangers';

export type Rating = 1 | 2 | 3 | 4 | 5;

export type Recap = {
  activeDays: number;
  bestEntry: Entry | undefined;
  categories: Record<Category, number>;
  change: number | undefined;
  week: string;
};
