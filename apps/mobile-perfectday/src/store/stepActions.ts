import { addDays, now } from '@shared/time';
import { randomUUID } from 'expo-crypto';
import { getBlockDay, getSteps, getTickKey } from '@/rules/blocks';
import { getAppDay } from '@/rules/day';
import { canAdd } from '@/rules/ramp';
import { type Step } from '@/types';
import { settle, type Texts } from './blockActions';
import {
  beginDay,
  dropStep,
  GAP,
  getLastPlace,
  keepCore,
  putStep,
  releaseToday,
  touch,
} from './rows';
import { type Get, type Set, type State } from './state';
import { clean, NAME_LENGTH, WHY_LENGTH } from './text';

const setTick = (state: State, key: string, isDone: boolean): void => {
  if (state.ticks[key].isDone === isDone) {
    return;
  }

  state.ticks[key].isDone = isDone;
  touch(state, 'ticks', key);
};

export const createStepActions = (get: Get, set: Set) => {
  const changeStep = (id: string, change: (step: Step) => void): void => {
    set((state) => {
      // Another phone can have removed it while its page was open here.
      if (state.steps[id].state === 'removed') {
        return;
      }

      change(state.steps[id]);
      touch(state, 'steps', id);
      keepCore(state, state.steps[id].blockId);
    });
  };

  return {
    /**
    Adds a step of the person's own. Once this week's new step is used, it `waits`
    for a later review.
    */
    addOwnStep: (
      blockId: string,
      texts: Pick<Texts, 'name' | 'why'>,
    ): 'empty' | 'joined' | 'waits' => {
      const name = clean(texts.name, NAME_LENGTH);

      if (name === undefined) {
        return 'empty';
      }

      const today = getAppDay(now());
      const joins = canAdd(get().addedOn, today);

      set((state) => {
        putStep(state, {
          blockId,
          id: randomUUID(),
          isCore: false,
          name,
          position: getLastPlace(state, blockId),
          state: joins ? 'active' : 'waiting',
          why: clean(texts.why, WHY_LENGTH),
        });
        keepCore(state, blockId);

        if (joins) {
          state.addedOn = today;
        }
      });

      return joins ? 'joined' : 'waits';
    },
    editStep: (
      id: string,
      texts: Pick<Texts, 'name' | 'why'> & { isCore: boolean },
    ): void => {
      changeStep(id, (step) => {
        step.name = clean(texts.name, NAME_LENGTH) ?? step.name;
        step.why = clean(texts.why, WHY_LENGTH);
        step.isCore = texts.isCore;
      });

      if (!get().steps[id].isCore) {
        set((state) => {
          releaseToday(state, id);
        });
      }
    },
    /** Lets a waiting step join. It uses this week's one addition. */
    joinStep: (id: string): void => {
      changeStep(id, (step) => {
        step.state = 'active';
      });
      set((state) => {
        state.addedOn = getAppDay(now());
      });
    },
    moveFirst: (id: string): void => {
      const [first] = getSteps(get(), get().steps[id].blockId);

      changeStep(id, (step) => {
        step.position = first.position - GAP;
      });
    },
    /** Moves a step up or down among those in use. */
    moveStep: (id: string, by: -1 | 1): void => {
      const order = getSteps(get(), get().steps[id].blockId).map(
        (step) => step.id,
      );
      const index = order.indexOf(id);
      const place = index + by;

      if (place < 0 || place >= order.length) {
        return;
      }

      order.splice(index, 1);
      order.splice(place, 0, id);
      set((state) => {
        const moved = order
          .map((stepId, turn) => ({ position: turn * GAP, stepId }))
          .filter(
            ({ position, stepId }) => state.steps[stepId].position !== position,
          );

        for (const { position, stepId } of moved) {
          state.steps[stepId].position = position;
          touch(state, 'steps', stepId);
        }
      });
    },
    onlyCore: (blockId: string): void => {
      const extra = getSteps(get(), blockId).filter(({ isCore }) => !isCore);

      for (const { id } of extra) {
        changeStep(id, (step) => {
          step.state = 'waiting';
        });
      }
    },
    removeStep: (id: string): void => {
      set((state) => {
        dropStep(state, id);
        keepCore(state, state.steps[id].blockId);
      });
    },
    /** "I do this": a step that is no new habit joins right away. */
    startStep: (id: string): void => {
      changeStep(id, (step) => {
        step.state = 'active';
      });
    },
    /** Ticks a step today, or takes the tick back. */
    tick: (stepId: string): void => {
      const today = getAppDay(now());
      const { blockId } = get().steps[stepId];

      set((state) => {
        const key = getTickKey(today, stepId);

        beginDay(state, blockId, today);
        setTick(state, key, !state.ticks[key].isDone);
      });
      settle(get, set, blockId);
    },
    tickAll: (blockId: string): void => {
      const today = getAppDay(now());

      set((state) => {
        beginDay(state, blockId, today);

        for (const { id } of getSteps(state, blockId)) {
          setTick(state, getTickKey(today, id), true);
        }
      });
      settle(get, set, blockId);
    },
    /** The one step after some days away. It makes today a good day by itself. */
    tickFirst: (stepId: string): void => {
      const today = getAppDay(now());
      const { blockId } = get().steps[stepId];

      set((state) => {
        beginDay(state, blockId, today);
        setTick(state, getTickKey(today, stepId), true);

        for (const { id } of getSteps(state, blockId)) {
          releaseToday(state, id);
        }
      });
      settle(get, set, blockId);
    },
    /**
    Ticks a step on a day that is over, or takes it back. Only yesterday, for what was
    done and forgotten. A step that joined since is no part of that day.
    */
    tickOn: (day: string, stepId: string): void => {
      const today = getAppDay(now());
      const { blockId } = get().steps[stepId];
      const isNear = day === today || day === addDays(today, -1);

      if (!isNear || get().blocks[blockId].startedOn > day) {
        return;
      }

      set((state) => {
        const key = getTickKey(day, stepId);

        if (getBlockDay(state, blockId, day) === undefined) {
          beginDay(state, blockId, day);
        }

        if (Object.hasOwn(state.ticks, key)) {
          setTick(state, key, !state.ticks[key].isDone);
        }
      });
      settle(get, set, blockId);
    },
  };
};
