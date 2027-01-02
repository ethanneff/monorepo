/** `early` is a link or a few small studies. The `why` says so too. */
export type Evidence = 'comfort' | 'early' | 'good' | 'strong';

export type LibraryBlock = {
  /** What to know before starting, such as when to ask a doctor first. */
  care?: string;
  /** The hours it is due between. Without an end, until the day ends. */
  from: number;
  id: string;
  name: string;
  /** What the pet asks for. */
  need: Need;
  part: Part;
  /** The time to suggest for a reminder. */
  remindAt: { hour: number; minute: number };
  startsWhen: string;
  steps: LibraryStep[];
  until?: number;
  /** The days it comes up, with Monday as 0. Without them, every day. */
  weekdays?: number[];
  /** Why someone would want it, in a list of blocks. */
  why: string;
};

export type LibraryStep = {
  evidence: Evidence;
  id: string;
  isCore: boolean;
  name: string;
  /** Where the evidence comes from. Comfort needs none. */
  source?: string;
  time?: string;
  why: string;
};

export type Need =
  | 'air'
  | 'food'
  | 'friends'
  | 'home'
  | 'play'
  | 'quiet'
  | 'rest'
  | 'wash'
  | 'water';

/** Where a block stands in the list of all blocks. */
export type Part = 'daytime' | 'evening' | 'morning' | 'weekly';
