import { attempt } from './attempt';
import { type Fields, isFields } from './checks';
import { getSum } from './getSum';

export type Save = {
  /** False when the text is not exactly what was written. */
  isWhole: boolean;
  state: Fields;
  /** Counts the saves, so the newest one can be found. */
  turn: number;
  version: number;
};

const getNumber = (value: unknown, instead: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : instead;

/** Turns a save into text that shows whether all of it was written. */
export const pack = (state: { version: number }, turn: number): string => {
  const body = JSON.stringify({ state, turn, version: state.version });

  return `${getSum(body)} ${body}`;
};

/** Reads saved text. The first format was the JSON alone, and spaces can follow. */
export const unpack = (filled: string): Save | undefined => {
  const text = filled.trimEnd();
  const start = text.indexOf('{');
  const body = text.slice(Math.max(start, 0));
  const parsed = attempt((): unknown => JSON.parse(body));
  const saved = parsed.hasFailed ? undefined : parsed.value;

  if (!isFields(saved) || !isFields(saved.state)) {
    return undefined;
  }

  return {
    isWhole: start === 0 || text === `${getSum(body)} ${body}`,
    state: saved.state,
    turn: getNumber(saved.turn, 0),
    version: Math.max(
      1,
      getNumber(saved.version, 1),
      getNumber(saved.state.version, 1),
    ),
  };
};
