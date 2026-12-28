import { type Subscription } from '@shared/services';
import { type StateCreator } from 'zustand';
import { type Choices } from '@/challenges/types';
import { type Entry, type Rating } from '@/types';

export type Actions = EntryActions &
  ProfileActions &
  StartActions &
  SyncActions & {
    /** Deletes everything this app holds about the person from the phone. */
    removeAll: () => 'done' | 'failed';
  };

export type Creator<Result> = StateCreator<
  StretchStore,
  [['zustand/persist', unknown], ['zustand/immer', never]],
  [],
  Result
>;

export type EntryActions = {
  /**
  Finishes a challenge once. Uses the draft when no note is given. After
  `notSaved` or `photoFailed` it is still open, with the note as its draft.
  */
  finish: (
    id: string,
    answer: { longer?: Rating; note?: string; photo?: string },
  ) => 'done' | 'missing' | 'notSaved' | 'photoFailed';
  /** Deletes a memory with its note and photo. Its day still counts as used. */
  removeEntry: (id: string) => void;
  saveDraft: (id: string, text: string) => void;
};

export type OnboardingStep =
  | 'challenge'
  | 'comfort'
  | 'interests'
  | 'offer'
  | 'pace'
  | 'reminder'
  | 'welcome';

export type Pace = {
  day: string;
  /** Set on a first pace that answers a recap, so there is no starting point. */
  isAnswer?: boolean;
  pace: Rating;
};

/** What an account keeps besides entries. */
export type Profile = Pick<StretchState, 'choices' | 'paces' | 'reminder'> & {
  updatedAt: number;
};

export type ProfileActions = {
  /** Answers why someone left Stretch+, or nothing when they skip it. */
  answerLapse: (reason: string | undefined) => void;
  /** Answers how fast a recap's week went. The week is its Monday. */
  answerRecap: (week: string, pace: Rating) => void;
  finishOnboarding: () => void;
  goToStep: (step: OnboardingStep) => void;
  setChoices: (choices: Choices) => void;
  setReminder: (reminder: StretchState['reminder']) => void;
  setStartingPace: (pace: Rating) => void;
  setStatistics: (statistics: boolean) => void;
  /** Remembers that the offer was shown, and why. */
  showOffer: (trigger: 'feature' | 'onboarding' | 'recap') => void;
  /** Remembers that a week's recap was shown. The week is its Monday. */
  showRecap: (week: string) => void;
};

/** Receives an error that never holds anything a person wrote. */
export type Report = (error: Error) => void;

/** What is written to the phone. Hidden entries go back among the others. */
export type SavedState = Omit<StretchState, 'hidden'>;

export type StartActions = {
  /** Returns today's challenge, and chooses it the first time. */
  openToday: (isPlus: boolean) => Entry;
  startExtra: (
    challengeId: string,
    isPlus: boolean,
  ) => 'done' | 'limit' | 'missing' | 'needsPlus';
  /** Starts the one-minute challenge of the first visit. */
  startFirst: (challengeId: string) => Entry;
  /** Starts today, or tomorrow when today's challenge is already in use. */
  startJourney: (
    id: string,
    isPlus: boolean,
  ) => 'done' | 'missing' | 'needsPlus';
  /** Gives another challenge. A draft is only lost with `discardDraft`. */
  swap: (
    id: string,
    isPlus: boolean,
    options?: { discardDraft?: boolean },
  ) => 'done' | 'hasDraft' | 'limit' | 'missing' | 'needsPlus';
};

export type StretchState = {
  /** What the store last said about Stretch+, and when. */
  access?: { checkedAt: number; subscription: Subscription };
  choices: Choices;
  drafts: Record<string, string>;
  entries: Record<string, Entry>;
  /** Entries only a newer version of the app can show. */
  hidden: Record<string, unknown>;
  journey?: { id: string; startedOn: string };
  /** Why someone left Stretch+. */
  lapse?: string;
  offers: { lapseAsked: boolean; lastShownOn?: string; recapShown: boolean };
  onboarding: { finishedAt?: number; step: OnboardingStep };
  /** The account this data belongs to. */
  owner?: string;
  /** The first is the starting point. The rest answer a weekly recap. */
  paces: Pace[];
  /** When choices, paces, or the reminder last changed. */
  profileUpdatedAt: number;
  /** The Monday of the last week whose recap was shown. */
  recapWeek?: string;
  reminder?: { hour: number; minute: number };
  /** Makes this person's daily challenges their own. */
  seed: string;
  settings: { statistics: boolean };
  /** The newest version of the app that saved this. */
  version: number;
};

export type StretchStore = StretchState & { actions: Actions };

export type SyncActions = {
  /**
  Takes each entry, and the profile, that changed later than the phone's own.
  Photos and drafts stay as they are.
  */
  mergeRemote: (remote: { entries: Entry[]; profile?: Profile }) => void;
  /** Sets the account this data belongs to, or none. */
  setOwner: (owner?: string) => void;
};
