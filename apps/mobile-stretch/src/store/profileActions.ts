import { now } from '@/clock';
import { addDays, getDay } from '@/rules/days';
import { getNextTime } from './entries';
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
      const answer = state.paces.find(
        (old, index) => old.day === day && (index > 0 || old.isAnswer),
      );

      if (answer) {
        answer.pace = pace;
      } else {
        state.paces.push(
          state.paces.length > 0
            ? { day, pace }
            : { day, isAnswer: true, pace },
        );
      }

      state.profileUpdatedAt = getNextTime(state.profileUpdatedAt);
    });
  },
  finishOnboarding: () => {
    set((state) => {
      if (state.onboarding.finishedAt !== undefined) {
        return;
      }

      state.onboarding.finishedAt = now();
      state.profileUpdatedAt = getNextTime(state.profileUpdatedAt);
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
      state.profileUpdatedAt = getNextTime(state.profileUpdatedAt);
    });
  },
  setReminder: (reminder) => {
    set((state) => {
      state.reminder = reminder;
      state.profileUpdatedAt = getNextTime(state.profileUpdatedAt);
    });
  },
  setStartingPace: (pace) => {
    set((state) => {
      const start = { day: getDay(now()), pace };

      state.paces.splice(0, state.paces.at(0)?.isAnswer ? 0 : 1, start);
      state.profileUpdatedAt = getNextTime(state.profileUpdatedAt);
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
