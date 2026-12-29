export type Category =
  'adventurous' | 'creative' | 'mindful' | 'reflective' | 'social';

export type Comfort = 1 | 2 | 3;

export type Entry = {
  challengeId: string;
  /** The last time it was deleted, before another phone changed it once more. */
  clearedAt?: number;
  day: string;
  deletedAt?: number;
  /** They did the easier version. While it is open, whether that one shows. */
  easier?: boolean;
  finishedAt?: number;
  id: string;
  /** The journey this was a day of. */
  journeyId?: string;
  longer?: Rating;
  /** When `longer` was given, if something else changed since. */
  longerAt?: number;
  note?: string;
  /** The same for `note`. */
  noteAt?: number;
  photo?: string;
  /** Its photo is on the phone it was added on. */
  photoElsewhere?: boolean;
  source: 'daily' | 'errand' | 'extra' | 'first' | 'journey';
  status: 'active' | 'done' | 'swapped';
  /** When it last changed. A pick that nobody used yet counts as before all changes. */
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
