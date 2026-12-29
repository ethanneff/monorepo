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
    /**
    How many people signed out here and kept their days on this phone. They are
    out of sight until that person signs in again.
    */
    countPutAway: () => number;
    /** How many finished days they have together, or nothing when it can't be read. */
    countPutAwayDays: () => number | undefined;
    /**
    Deletes everything this app holds about the person from the phone. What others
    put away stays, unless `withPutAway` asks for that too.
    */
    removeAll: (options?: { withPutAway?: boolean }) => 'done' | 'failed';
  };

export type Creator<Result> = StateCreator<
  StretchStore,
  [['zustand/persist', unknown], ['zustand/immer', never]],
  [],
  Result
>;

/** An answer about a day that is not saved yet, so closing the app keeps it. */
export type Draft = {
  /**
  Another phone changed the day's note since this was written. `findDraftNote`
  gives both, so saving loses neither.
  */
  joins?: boolean;
  longer?: Rating;
  note?: string;
  /** The name of a photo the app already keeps. `getPhotoUri` says where. */
  photo?: string;
};

export type DraftActions = {
  /** Deletes a draft, with its photo. */
  discardDraft: (id: string) => void;
  /**
  Puts a note that another phone wrote meanwhile into the draft, so an editor that
  shows `findDraftNote` can change all of it. Call it when that editor opens.
  */
  openDraft: (id: string) => void;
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
  so other phones learn of it and the challenge rests. Today's can then be done
  again. After `notSaved` the memory is as it was.
  */
  removeEntry: (id: string) => 'done' | 'missing' | 'notSaved';
  /**
  Changes the note of a memory. After `notSaved` the memory is as it was, and the
  new words are its draft. If another phone changed the note while these words
  were written, both are kept.
  */
  saveNote: (id: string, text: string) => 'done' | 'missing' | 'notSaved';
  /** Chooses the easier version of a challenge, or the first one. */
  setEasier: (id: string, easier: boolean) => void;
  /**
  Puts a picked photo in the place of a memory's own, or only removes that one.
  After anything but `done` the memory is as it was, and the picked photo is still
  where it was.
  */
  setPhoto: (
    id: string,
    picked?: string,
  ) => 'done' | 'missing' | 'notSaved' | 'photoFailed';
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

/**
What an account keeps besides entries. Each setting has a value and the time it
last changed, so changes made on two phones both survive. Every item of a list
is a setting of its own, such as `exclusions.physical`. `null` is no value.
*/
export type Settings = Record<string, { at: number; value: unknown }>;

export type StartActions = {
  /**
  Returns today's challenge, and chooses it the first time. A journey that waited
  for Stretch+ goes on in place of a daily one that nobody began.
  */
  openToday: (isPlus: boolean) => Entry;
  /**
  Puts an extra back that nobody finished, so another can take its place today,
  or lets go of a challenge for the next errand.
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
  /**
  Keeps a challenge for the next errand open for `ERRAND_DAYS`, beside each day's
  own one. It is one at a time, and `selectErrand` finds it.
  */
  takeErrand: (challengeId: string) => void;
};

export type StretchState = {
  /** What the store last said about Stretch+, and when. */
  access?: SavedAccess;
  /** When each setting that an account keeps last changed. See `settings.ts`. */
  changedAt: Record<string, number>;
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
  /** The day a photo is being picked for. Android can close the app meanwhile. */
  picking?: string;
  /** The first day this phone has a reminder planned for, and when. */
  plannedFor?: Reminder & { day: string };
  /** The Monday of the last week whose recap was shown. */
  recapWeek?: string;
  /** The last day this phone showed a reminder. Never two on one day. */
  remindedOn?: string;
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
  markSent: (sent: { entries: Entry[]; settings: Settings }) => void;
  /**
  Takes what changed later in the account than on the phone. Photos and drafts
  stay as they are.
  */
  mergeRemote: (remote: {
    /** The last row that arrived, to ask for the ones after it. */
    after?: Cursor;
    entries: Entry[];
    /** All that the account has. Left out when it has none. */
    settings?: Settings;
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
  /** The same for each setting. Missing until this phone has met the account. */
  settings?: Record<string, number>;
};

/** The place of a row in the account, by the server's time. */
type Cursor = { id: string; time: string };
