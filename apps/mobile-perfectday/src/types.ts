/** A short checklist that starts at one moment of the day. */
export type Block = {
  /** From the library, such as "morning", or made on the phone. */
  id: string;
  /** Left out when the library's own text applies. The same for the others. */
  name?: string;
  position: number;
  remindAt?: Clock;
  startedOn: string;
  startsWhen?: string;
  /** `learned` once it was done on 10 of 14 days, and from then on. */
  state: 'learned' | 'learning' | 'paused' | 'removed';
  updatedAt: number;
  /** The days it comes up, with Monday as 0. Without them, as the library says. */
  weekdays?: number[];
  /** Why the person does it, in their words. */
  why?: string;
};

export type Choice =
  | 'add_step'
  | 'change_start'
  | 'core_only'
  | 'keep'
  | 'move_step_first'
  | 'remove_step';

/** What a clock on the wall shows. */
export type Clock = { hour: number; minute: number };

export type Profile = {
  hasPet: boolean;
  /** Someone who said "not yet" to a new block is asked again from this day. */
  nextBlockFrom?: string;
  petName: string;
  updatedAt: number;
};

export type Review = {
  finishedAt?: number;
  updatedAt: number;
  /** The Monday of the week it looks back on. */
  week: string;
};

/** What the person picked for a block in a review. */
export type ReviewChoice = {
  blockId: string;
  choice: Choice;
  stepId?: string;
  updatedAt: number;
  week: string;
};

/** The rows an account keeps, each under the key that names it. */
export type Rows = {
  blocks: Record<string, Block>;
  choices: Record<string, ReviewChoice>;
  profiles: Record<string, Profile>;
  reviews: Record<string, Review>;
  steps: Record<string, Step>;
  ticks: Record<string, Tick>;
};

export type Step = {
  blockId: string;
  id: string;
  /** Whether the block needs it to count. */
  isCore: boolean;
  name?: string;
  position: number;
  state: 'active' | 'removed' | 'waiting';
  updatedAt: number;
  why?: string;
};

/** A step that was in use on a day its block was started, ticked or not. */
export type Tick = {
  day: string;
  isDone: boolean;
  stepId: string;
  updatedAt: number;
  /** Whether the block needed it that day. The step itself can change later. */
  wasCore: boolean;
};
