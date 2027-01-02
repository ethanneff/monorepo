import { addDays, now } from '@shared/time';
import { randomUUID } from 'expo-crypto';
import { getLibraryBlock } from '@/library/blocks';
import { getBlocks } from '@/rules/blocks';
import { getAppDay, getMinutes } from '@/rules/day';
import { getEarlier } from '@/rules/due';
import { getPace } from '@/rules/pace';
import {
  countLately,
  countLearning,
  hasSettled,
  MOST_LEARNING,
} from '@/rules/ramp';
import { type Block, type Clock } from '@/types';
import {
  dropStep,
  GAP,
  getPlace,
  putBlock,
  putLibraryBlock,
  putStep,
  touch,
} from './rows';
import { type Get, ME, type Set } from './state';
import { clean, NAME_LENGTH, WHY_LENGTH } from './text';

export type Texts = {
  name?: string;
  remindAt?: Clock;
  startsWhen?: string;
  why?: string;
};

const WEEK = 7;
const CORE = 2;

/** A block that was done often enough has settled, and stays so. */
export const settle = (get: Get, set: Set, blockId: string): void => {
  const isReady =
    get().blocks[blockId].state === 'learning' &&
    countLately(get(), blockId, getAppDay(now())) >=
      getPace(get().blocks[blockId]).enough;

  if (isReady) {
    set((state) => {
      state.blocks[blockId].state = 'learned';
      touch(state, 'blocks', blockId);
    });
  }
};

export const createBlockActions = (get: Get, set: Set) => {
  const changeBlock = (id: string, change: (block: Block) => void): void => {
    set((state) => {
      // Another phone can have removed it while its page was open here.
      if (state.blocks[id].state === 'removed') {
        return;
      }

      change(state.blocks[id]);
      touch(state, 'blocks', id);
    });
  };

  return {
    /** Takes a block from the library. Its first two steps start. */
    addLibraryBlock: (id: string): void => {
      set((state) => {
        putLibraryBlock(state, id);
        state.addedOn = getAppDay(now());
      });
    },
    /**
    Makes a block of the person's own. Nothing without a name and a step. Without a
    reminder it stands at its `usualTime`.
    */
    addOwnBlock: ({
      steps,
      usualTime,
      weekdays,
      ...texts
    }: Texts & {
      steps: string[];
      usualTime?: Clock;
      weekdays?: number[];
    }): string | undefined => {
      const name = clean(texts.name, NAME_LENGTH);
      const names = steps
        .map((step) => clean(step, NAME_LENGTH))
        .filter((step) => step !== undefined);

      if (name === undefined || names.length === 0) {
        return undefined;
      }

      const id = randomUUID();

      set((state) => {
        putBlock(state, {
          id,
          name,
          remindAt: texts.remindAt,
          startsWhen: clean(texts.startsWhen, NAME_LENGTH),
          weekdays,
          why: clean(texts.why, WHY_LENGTH),
        });

        if (usualTime && !texts.remindAt) {
          state.blocks[id].position = getMinutes(usualTime);
        }

        for (const [index, step] of names.entries()) {
          putStep(state, {
            blockId: id,
            id: randomUUID(),
            isCore: index < CORE,
            name: step,
            position: index * GAP,
            state: 'active',
          });
        }

        state.addedOn = getAppDay(now());
      });

      return id;
    },
    /** Changes what a block says, or when it starts. Empty texts are forgotten. */
    editBlock: (id: string, texts: Texts): void => {
      changeBlock(id, (block) => {
        const name = clean(texts.name, NAME_LENGTH);

        block.name = name ?? (getLibraryBlock(id) ? undefined : block.name);
        block.startsWhen = clean(texts.startsWhen, NAME_LENGTH);
        block.why = clean(texts.why, WHY_LENGTH);
        block.remindAt = texts.remindAt;
        // Without a reminder it stays where it stood.
        block.position = texts.remindAt
          ? getPlace(id, texts.remindAt)
          : block.position;
      });
    },
    /** Pauses every other block, once Plus has ended. Their days stay. */
    keepOnly: (id: string): void => {
      const others = getBlocks(get()).filter((block) => block.id !== id);

      for (const other of others) {
        changeBlock(other.id, (block) => {
          block.state = 'paused';
        });
      }
    },
    /**
    Stops a block for now, or starts it again. One that is still being learned stays
    paused while three others are, and the answer is `full`.
    */
    pauseBlock: (id: string, isPaused: boolean): 'done' | 'full' => {
      const isLearned = hasSettled(get(), id);

      if (!isPaused && !isLearned && countLearning(get()) >= MOST_LEARNING) {
        return 'full';
      }

      changeBlock(id, (block) => {
        const running = isLearned ? 'learned' : 'learning';

        block.state = isPaused ? 'paused' : running;
      });

      return 'done';
    },
    /** Takes a block out. Its days stay, and nothing that was written does. */
    removeBlock: (id: string): void => {
      set((state) => {
        const steps = Object.values(state.steps).filter(
          (step) => step.blockId === id && step.state !== 'removed',
        );

        for (const step of steps) {
          dropStep(state, step.id);
        }
      });
      changeBlock(id, (block) => {
        delete block.name;
        delete block.remindAt;
        delete block.startsWhen;
        delete block.why;
        block.state = 'removed';
      });
    },
    /** The days of the week a block comes up. None means every day. */
    setDays: (id: string, weekdays: number[] | undefined): void => {
      changeBlock(id, (block) => {
        // Said out loud, or the library's own days would apply again.
        block.weekdays = weekdays ?? [0, 1, 2, 3, 4, 5, 6];
      });
    },
    /** Moves a block without a reminder to another time of the day. */
    setUsualTime: (id: string, time: Clock): void => {
      changeBlock(id, (block) => {
        block.position = getMinutes(time);
      });
    },
    /** Half an hour earlier, or the usual time for a block that had none. */
    startEarlier: (id: string): void => {
      changeBlock(id, (block) => {
        block.remindAt = getEarlier(block);
        block.position = getPlace(id, block.remindAt);
      });
    },
    /** "Not yet" to a new block. It is offered again in a week. */
    waitWithBlock: (): void => {
      set((state) => {
        state.profiles[ME].nextBlockFrom = addDays(getAppDay(now()), WEEK);
        touch(state, 'profiles', ME);
      });
    },
  };
};
