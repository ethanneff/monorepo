import { now } from '@/clock';
import { addDays, getDay } from '@/rules/days';
import { type Creator, type ProfileActions } from './types';

export const createProfileActions: Creator<ProfileActions> = (set) => ({
  answerLapse: (reason) => {
    set((state) => {
      state.lapse = reason;
      state.offers.lapseAsked = true;
    });
  },
  answerRecap: (week, pace) => {
    const day = addDays(week, 6);

    set((state) => {
      state.paces = [
        ...state.paces.filter(
          (answer, index) => index === 0 || answer.day !== day,
        ),
        { day, pace },
      ];
      state.profileUpdatedAt = now();
    });
  },
  finishOnboarding: () => {
    set((state) => {
      state.onboarding.finishedAt ??= now();
    });
  },
  goToStep: (step) => {
    set((state) => {
      state.onboarding.step = step;
    });
  },
  setChoices: (choices) => {
    set((state) => {
      state.choices = choices;
      state.profileUpdatedAt = now();
    });
  },
  setReminder: (reminder) => {
    set((state) => {
      state.reminder = reminder;
      state.profileUpdatedAt = now();
    });
  },
  setStartingPace: (pace) => {
    set((state) => {
      state.paces[0] = { day: getDay(now()), pace };
      state.profileUpdatedAt = now();
    });
  },
  setStatistics: (statistics) => {
    set((state) => {
      state.settings.statistics = statistics;
    });
  },
  showOffer: (trigger) => {
    set((state) => {
      state.offers.lastShownOn = getDay(now());
      state.offers.recapShown ||= trigger === 'recap';
    });
  },
  showRecap: (week) => {
    set((state) => {
      state.recapWeek = week;
    });
  },
});
