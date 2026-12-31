import { now } from '@/clock';
import { addDays, getDay } from '@/rules/days';
import { changeSettings } from './settings';
import { type Creator, type ProfileActions } from './types';

export const createProfileActions: Creator<ProfileActions> = (set) => ({
  answerLapse: (reason) => {
    set((state) => {
      state.lapse = reason;
    });
  },
  answerRecap: (week, pace) => {
    const day = addDays(week, 6);

    set((state) => {
      const place = state.paces.findIndex(
        (old, index) => old.day === day && (index > 0 || old.isAnswer),
      );

      changeSettings(state, {
        paces:
          place === -1
            ? [
                ...state.paces,
                state.paces.length > 0
                  ? { day, pace }
                  : { day, isAnswer: true, pace },
              ]
            : state.paces.with(place, { ...state.paces[place], pace }),
      });
    });
  },
  finishOnboarding: () => {
    set((state) => {
      if (state.onboarding.finishedAt !== undefined) {
        return;
      }

      changeSettings(state, {
        onboarding: { ...state.onboarding, finishedAt: now() },
      });
      // From now on this person's challenges come from it, on every phone.
      state.changedAt.seed = state.changedAt.finishedAt;
    });
  },
  goToStep: (step) => {
    set((state) => {
      state.onboarding.step = step;
    });
  },
  rememberPayment: (payment) => {
    set({ payment });
  },
  setChoices: (choices) => {
    set((state) => {
      changeSettings(state, { choices });
    });
  },
  setReminder: (reminder) => {
    set((state) => {
      changeSettings(state, { reminder });
      state.reminderDraft = undefined;
    });
  },
  setReminderDraft: (reminder) => {
    set({ reminderDraft: reminder });
  },
  setStartingPace: (pace) => {
    set((state) => {
      // Their days can arrive during the question, with the start they gave then.
      if (state.onboarding.finishedAt !== undefined) {
        return;
      }

      const start = { day: getDay(now()), pace };

      changeSettings(state, {
        paces: [
          start,
          ...state.paces.slice(state.paces.at(0)?.isAnswer ? 0 : 1),
        ],
      });
    });
  },
  setStatistics: (statistics) => {
    set((state) => {
      state.settings.statistics = statistics;
    });
  },
  showLapse: () => {
    set((state) => {
      state.offers.lapseShownFor = state.access?.subscription.endsAt;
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
