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
  /**
  Changes the note of a memory. After `notSaved` the memory is as it was, and the
  new words are its draft.
  */
  saveNote: (id: string, text: string) => 'done' | 'missing' | 'notSaved';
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

/** What an account keeps besides entries. With the seed and the journey, every phone picks the same challenge. */
export type Profile = Pick<
  StretchState,
  'choices' | 'journey' | 'paces' | 'reminder' | 'seed'
> & {
  /** When they finished onboarding, so another phone can skip it. */
  finishedAt?: number;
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

/** What is written to the phone. */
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
  access?: {
    checkedAt: number;
    /** The latest time the phone has shown since that answer. */
    seenAt?: number;
    subscription: Subscription;
  };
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
  /** Statistics are undecided, and off, until the person answers. */
  settings: { statistics?: boolean };
  /** What the account already has, so only changes are sent. */
  synced: Synced;
  /** The newest version of the app that saved this. */
  version: number;
};

export type StretchStore = StretchState & { actions: Actions };

export type SyncActions = {
  /**
  Puts what is on the phone away for its owner, and starts empty. Nothing
  changes when it `failed`.
  */
  closeAccount: () => 'done' | 'failed';
  /** Remembers that the account now has these. */
  markSent: (sent: { entries: Entry[]; profile?: Profile }) => void;
  /**
  Takes what changed later in the account than on the phone. Photos and drafts
  stay as they are.
  */
  mergeRemote: (remote: {
    /** The last row that arrived, to ask for the ones after it. */
    after?: Cursor;
    entries: Entry[];
    profile?: Profile;
  }) => void;
  /**
  Shows this account's data. What nobody owns becomes theirs, and what someone
  else owns is put away until they are back.
  */
  openAccount: (owner: string) => 'done' | 'failed';
};

export type Synced = {
  after?: Cursor;
  /** The time of the change the account has, by entry. */
  entries: Record<string, number>;
  /** The same for the profile. Missing until this phone has met the account. */
  profile?: number;
};

/** The place of a row in the account, by the server's time. */
type Cursor = { id: string; time: string };
