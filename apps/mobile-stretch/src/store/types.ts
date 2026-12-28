import { type StateCreator } from 'zustand';
import { type Choices } from '@/challenges/types';
import { type SavedAccess } from '@/rules/access';
import { type Payment } from '@/rules/payment';
import { type Entry, type Rating } from '@/types';

export type Actions = DraftActions &
  EntryActions &
  FinishAction &
  ProfileActions &
  StartActions &
  SwapActions &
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

/** An answer about a day that is not saved yet, so closing the app keeps it. */
export type Draft = {
  longer?: Rating;
  note?: string;
  /** The name of a photo the app already keeps. `getPhotoUri` says where. */
  photo?: string;
};

export type DraftActions = {
  /** Deletes a draft, with its photo. */
  discardDraft: (id: string) => void;
  /**
  Changes the parts of a draft that are given, and removes those given as
  `undefined`. A photo is where the picked one is now: the app keeps a copy, and
  the draft its name. An empty change starts a draft, so a screen can tell that
  someone began. From then on it can be finished here, also when another phone
  swaps it.
  */
  saveDraft: (id: string, change: Draft) => 'done' | 'missing' | 'photoFailed';
};

export type EntryActions = {
  /**
  Deletes a memory and all the person said about it. Its day and challenge stay,
  so other phones learn of it and the challenge rests.
  */
  removeEntry: (id: string) => void;
  /**
  Changes the note of a memory. After `notSaved` the memory is as it was, and the
  new words are its draft.
  */
  saveNote: (id: string, text: string) => 'done' | 'missing' | 'notSaved';
  /** Chooses the easier version of a challenge, or the first one. */
  setEasier: (id: string, easier: boolean) => void;
  /** Changes how long a memory felt. After `notSaved` it is as it was. */
  setRating: (id: string, longer: Rating) => 'done' | 'missing' | 'notSaved';
};

export type FinishAction = {
  /**
  Finishes a challenge. What is not given comes from the draft. After `notSaved`
  or `photoFailed` it is still open, with the answer as its draft.

  One that another phone swapped or put back can still be finished while it has a
  draft here. Another phone can finish the same day first. What was written here is then added
  to it, and the result is `joined`. `again` means there was nothing to add.
  */
  finish: (
    id: string,
    answer: {
      easier?: boolean;
      longer?: Rating;
      note?: string;
      /** Where a photo is that the app does not keep yet. */
      photo?: string;
    },
  ) => 'again' | 'done' | 'joined' | 'missing' | 'notSaved' | 'photoFailed';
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
  'choices' | 'journey' | 'paces' | 'prefersEasier' | 'reminder' | 'seed'
> & {
  /** When they finished onboarding, so another phone can skip it. */
  finishedAt?: number;
  updatedAt: number;
};

export type ProfileActions = {
  /** Remembers why someone left Stretch+. */
  answerLapse: (reason: string) => void;
  /** Answers how fast a recap's week went. The week is its Monday. */
  answerRecap: (week: string, pace: Rating) => void;
  finishOnboarding: () => void;
  goToStep: (step: OnboardingStep) => void;
  /** Keeps a payment for Stretch+ in mind until the store opens it. */
  rememberPayment: (payment: Payment) => void;
  setChoices: (choices: Choices) => void;
  /** Shows the easier version of every challenge that has one, on all phones. */
  setPrefersEasier: (prefersEasier: boolean) => void;
  /** Turns the daily reminder on or off, and forgets the time being picked. */
  setReminder: (reminder: Reminder | undefined) => void;
  /** Keeps a time someone picked before they said yes to a reminder. */
  setReminderDraft: (reminder: Reminder) => void;
  setStartingPace: (pace: Rating) => void;
  setStatistics: (statistics: boolean) => void;
  /** Remembers that this end of Stretch+ was shown, with its question. */
  showLapse: () => void;
  /** Remembers that the offer was shown, and why. */
  showOffer: (trigger: 'feature' | 'onboarding' | 'recap') => void;
  /** Remembers that a week's recap was shown. The week is its Monday. */
  showRecap: (week: string) => void;
};

export type Reminder = { hour: number; minute: number };

/** Receives an error that never holds anything a person wrote. */
export type Report = (error: Error) => void;

/** What is written to the phone. */
export type SavedState = Omit<StretchState, 'hidden'>;

export type StartActions = {
  /** Returns today's challenge, and chooses it the first time. */
  openToday: (isPlus: boolean) => Entry;
  /**
  Puts an extra back that nobody finished, so another can take its place today.
  A draft is only lost with `discardDraft`.
  */
  putBack: (
    id: string,
    options?: { discardDraft?: boolean },
  ) => 'done' | 'hasDraft' | 'missing';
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
};

export type StretchState = {
  /** What the store last said about Stretch+, and when. */
  access?: SavedAccess;
  choices: Choices;
  drafts: Record<string, Draft>;
  entries: Record<string, Entry>;
  /** Entries only a newer version of the app can show. */
  hidden: Record<string, unknown>;
  journey?: { id: string; startedOn: string };
  /** Why someone left Stretch+. */
  lapse?: string;
  offers: {
    /** When the plan ended whose end was shown last. */
    lapseShownFor?: number;
    lastShownOn?: string;
    recapShown: boolean;
  };
  onboarding: { finishedAt?: number; step: OnboardingStep };
  /** The account this data belongs to. */
  owner?: string;
  /** The first is the starting point. The rest answer a weekly recap. */
  paces: Pace[];
  /** A payment for Stretch+ that the store did not confirm yet. */
  payment?: Payment;
  /** Whether the easier version of a challenge shows first. */
  prefersEasier: boolean;
  /** When something in the profile last changed. */
  profileUpdatedAt: number;
  /** The Monday of the last week whose recap was shown. */
  recapWeek?: string;
  reminder?: Reminder;
  /** A time that was picked before the reminder is on. */
  reminderDraft?: Reminder;
  /** Makes this person's daily challenges their own. */
  seed: string;
  /** Statistics are undecided, and off, until this person answers. */
  settings: { statistics?: boolean };
  /** What the account already has, so only changes are sent. */
  synced: Synced;
  /** The newest version of the app that saved this. */
  version: number;
};

export type StretchStore = StretchState & { actions: Actions };

export type SwapActions = {
  /**
  Gives another challenge. A draft is only lost with `discardDraft`. After an
  undone swap it gives the same other one again, so undoing is no way to browse.
  */
  swap: (
    id: string,
    isPlus: boolean,
    options?: { discardDraft?: boolean },
  ) => 'done' | 'hasDraft' | 'limit' | 'missing' | 'needsPlus';
  /**
  Brings back the challenge that was swapped last, as if it never was. Its ID
  comes from `selectLastSwap`, and any other one is `missing`.
  */
  undoSwap: (id: string) => 'done' | 'missing';
};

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
