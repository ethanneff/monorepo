import { type Subscription } from '@shared/services';
import { now } from '@shared/time';
import { getAppDay } from '@/rules/day';
import { type Profile, type ReviewChoice } from '@/types';
import { createBlockActions } from './blockActions';
import { getTime, putLibraryBlock, touch } from './rows';
import { type Draft, type Get, ME, type Set, type State } from './state';
import { createStepActions } from './stepActions';
import { createSyncActions } from './syncActions';
import { clean, NAME_LENGTH } from './text';

export type Actions = ReturnType<typeof createActions>;

export const createActions = (get: Get, set: Set) => {
  type Picked = Pick<ReviewChoice, 'blockId' | 'choice' | 'stepId'>;
  const blocks = createBlockActions(get, set);
  const steps = createStepActions(get, set);

  const carryOut = ({ blockId, choice, stepId = '' }: Picked): void => {
    const work: Record<ReviewChoice['choice'], () => void> = {
      add_step: () => {
        steps.joinStep(stepId);
      },
      change_start: () => {
        blocks.startEarlier(blockId);
      },
      core_only: () => {
        steps.onlyCore(blockId);
      },
      keep: () => undefined,
      move_step_first: () => {
        steps.moveFirst(stepId);
      },
      remove_step: () => {
        steps.removeStep(stepId);
      },
    };

    work[choice]();
  };

  return {
    ...blocks,
    ...steps,
    ...createSyncActions(set),
    /** Names the pet and starts the first block. */
    begin: (petName: string, blockId = 'morning'): void => {
      // A backup can arrive while the first visit is still open.
      if (Object.hasOwn(get().profiles, ME)) {
        return;
      }

      set((state) => {
        state.arrival = undefined;
        state.profiles[ME] = {
          hasPet: true,
          petName: clean(petName, NAME_LENGTH) ?? 'Sunny',
          updatedAt: 0,
        };
        touch(state, 'profiles', ME);
        putLibraryBlock(state, blockId);
      });
    },
    /** Carries out what someone picked for a block in a review, and keeps it. */
    choose: (week: string, picked: Picked): void => {
      carryOut(picked);
      set((state) => {
        const key = `${week} ${picked.blockId}`;

        if (!Object.hasOwn(state.reviews, week)) {
          state.reviews[week] = { updatedAt: 0, week };
          touch(state, 'reviews', week);
        }

        state.choices[key] = {
          ...picked,
          updatedAt: getTime(state, 'choices', key),
          week,
        };
        touch(state, 'choices', key);
      });
    },
    editPet: (change: Partial<Pick<Profile, 'hasPet' | 'petName'>>): void => {
      set((state) => {
        const profile = state.profiles[ME];

        profile.hasPet = change.hasPet ?? profile.hasPet;
        profile.petName = clean(change.petName, NAME_LENGTH) ?? profile.petName;
        touch(state, 'profiles', ME);
      });
    },
    finishReview: (week: string): void => {
      set((state) => {
        state.reviews[week] = {
          finishedAt: now(),
          updatedAt: getTime(state, 'reviews', week),
          week,
        };
        touch(state, 'reviews', week);
      });
    },
    /** Keeps what someone picks on the first page, until they start. */
    keepArrival: (arrival: State['arrival']): void => {
      set((state) => {
        state.arrival = { ...state.arrival, ...arrival };
      });
    },
    /** Keeps what someone types, until their block starts. */
    keepDraft: (draft: Draft | undefined): void => {
      set((state) => {
        state.draft = draft;
      });
    },
    /** Keeps what the store said about Plus. */
    rememberPlus: (subscription: Subscription, checkedAt: number): void => {
      set((state) => {
        const since = state.plus?.trialSince ?? getAppDay(checkedAt);

        state.plus = {
          checkedAt,
          subscription,
          ...(subscription.isTrial && { trialSince: since }),
        };
      });
    },
  };
};
