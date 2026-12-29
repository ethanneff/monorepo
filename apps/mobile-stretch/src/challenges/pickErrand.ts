import { getOrder, hash, type Input } from './pickOrder';
import { type Challenge } from './types';

/** How long one stays open once someone takes it. */
export const ERRAND_DAYS = 7;

/** One is offered on a day in this many. */
const EVERY = 4;

/**
A challenge for the next errand, to offer beside the day's own one. Most days
have none.
*/
export const pickErrand = (input: Input): Challenge | undefined =>
  hash(`errand ${input.seed} ${input.today}`) % EVERY === 0
    ? getOrder({ ...input, seed: `errand ${input.seed}` }, [
        'errand',
      ]).fresh.find(({ needs }) => needs?.includes('errand'))
    : undefined;
