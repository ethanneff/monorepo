import { type Subscription } from '@shared/services';
import { type StateCreator } from 'zustand';
import { type Choices } from '@/challenges/types';
import { type Entry, type Rating } from '@/types';

export type Actions = EntryActions &
  ProfileActions &
  StartActions & {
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
  /** Finishes a challenge once. Uses the draft when no note is given. */
  finish: (
    id: string,
    answer: { longer?: Rating; note?: string; photo?: string },
  ) => 'done' | 'missing' | 'photoFailed';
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
  swap: (
    id: string,
    isPlus: boolean,
  ) => 'done' | 'limit' | 'missing' | 'needsPlus';
};

export type StretchState = {
  /** What the store last said about Stretch+, and when. */
  access?: { checkedAt: number; subscription: Subscription };
  choices: Choices;
  drafts: Record<string, string>;
  entries: Record<string, Entry>;
  journey?: { id: string; startedOn: string };
  /** Why someone left Stretch+. */
  lapse?: string;
  offers: { lapseAsked: boolean; lastShownOn?: string; recapShown: boolean };
  onboarding: { finishedAt?: number; step: OnboardingStep };
  /** The account this data belongs to. */
  owner?: string;
  /** The first is the starting point. The rest answer a weekly recap. */
  paces: { day: string; pace: Rating }[];
  /** When choices, paces, or the reminder last changed. */
  profileUpdatedAt: number;
  /** The Monday of the last week whose recap was shown. */
  recapWeek?: string;
  reminder?: { hour: number; minute: number };
  /** Makes this person's daily challenges their own. */
  seed: string;
  settings: { statistics: boolean };
  version: 1;
};

export type StretchStore = StretchState & { actions: Actions };
