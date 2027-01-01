import { type Ability, type Challenge } from './types';

export type Version = Pick<Challenge, 'minutes' | 'text' | 'trip' | 'why'>;

/** Whether the first version relies on something this person finds hard. */
export const needsEasier = (
  { asks = [] }: Pick<Challenge, 'asks'>,
  hard: Ability[] = [],
): boolean => asks.some((ability) => hard.includes(ability));

/** Whether one of the two versions relies on nothing this person finds hard. */
export const canDo = (
  challenge: Pick<Challenge, 'asks' | 'easier'>,
  hard: Ability[] = [],
): boolean =>
  !needsEasier(challenge, hard) ||
  hard.every((ability) => challenge.easier?.helps.includes(ability));

/** The words, the time, and the reason of the version someone does. */
export const getVersion = (
  { easier, minutes, text, trip, why }: Challenge,
  isEasier: boolean,
): Version =>
  isEasier && easier
    ? {
        minutes: easier.minutes ?? minutes,
        text: easier.text,
        why: easier.why ?? why,
      }
    : { minutes, text, trip, why };
