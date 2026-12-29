import { pickErrand } from '@/challenges/pickErrand';
import { type Challenge } from '@/challenges/types';
import { selectErrand } from '@/store/selectors';
import { type StretchState } from '@/store/types';

/**
A challenge for the next errand that someone may keep. There is none on most days,
while one is kept, or on a day that already had one.
*/
export const getErrandOffer = (
  state: Pick<StretchState, 'choices' | 'entries' | 'seed'>,
  today: string,
): Challenge | undefined => {
  const { choices, seed } = state;
  const entries = Object.values(state.entries);
  const hadOne =
    selectErrand(state, today) !== undefined ||
    entries.some(({ day, source }) => source === 'errand' && day === today);

  return hadOne ? undefined : pickErrand({ choices, entries, seed, today });
};
