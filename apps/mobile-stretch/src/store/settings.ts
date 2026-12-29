import { compareText } from './compareText';
import { getNextTime } from './entries';
import { type Pace, type StretchState } from './types';

/**
What an account keeps besides entries. Each setting has a value and the time it
last changed, so changes made on two phones both survive. Every item of a list
is a setting of its own, such as `exclusions.physical`. `null` is no value.
*/
export type Settings = Record<string, { at: number; value: unknown }>;

type Source = Pick<
  StretchState,
  | 'changedAt'
  | 'choices'
  | 'journey'
  | 'onboarding'
  | 'paces'
  | 'prefersEasier'
  | 'reminder'
  | 'seed'
>;

const lists = ['exclusions', 'hard', 'interests'] as const;

const START = 'paces.start';
const PACE = 'paces.';

type Values = Record<string, unknown>;

const isListed = (key: string): boolean =>
  lists.some((list) => key.startsWith(`${list}.`));

const isStart = (pace: Pace, index: number): boolean =>
  index === 0 && pace.isAnswer !== true;

const listValues = (state: Source): Values =>
  Object.fromEntries<unknown>(
    lists.flatMap((list) => {
      const items: readonly string[] = state.choices[list] ?? [];
      const known = Object.keys(state.changedAt)
        .filter((key) => key.startsWith(`${list}.`))
        .map((key) => [key, false] as const);

      return [
        ...known,
        ...items.map((item) => [`${list}.${item}`, true] as const),
      ];
    }),
  );

const paceValues = ({ paces }: Source): Values =>
  Object.fromEntries<unknown>(
    paces.map((pace, index) =>
      isStart(pace, index)
        ? [START, { day: pace.day, pace: pace.pace }]
        : [`${PACE}${pace.day}`, pace.pace],
    ),
  );

const getValues = (state: Source): Values => ({
  comfort: state.choices.comfort,
  finishedAt: state.onboarding.finishedAt ?? null,
  hasJob: state.choices.hasJob ?? null,
  isEarly: state.choices.isEarly ?? null,
  journey: state.journey ?? null,
  prefersEasier: state.prefersEasier,
  reminder: state.reminder ?? null,
  seed: state.seed,
  ...listValues(state),
  ...paceValues(state),
});

/** A value as the database writes it, which has the shortest keys first. */
const toText = (value: unknown): string => {
  if (typeof value !== 'object' || value === null) {
    return JSON.stringify(value ?? null);
  }

  if (Array.isArray(value)) {
    return `[${value.map((item) => toText(item)).join(', ')}]`;
  }

  const fields = Object.entries(value)
    .filter(([, field]) => field !== undefined)
    .sort(([a], [b]) => a.length - b.length || compareText(a, b))
    .map(([key, field]) => `${JSON.stringify(key)}: ${toText(field)}`);

  return `{${fields.join(', ')}}`;
};

/** All settings that someone chose, or that have a value without them. */
export const getSettings = (state: Source): Settings =>
  Object.fromEntries(
    Object.entries(getValues(state))
      .map(
        ([key, value]) =>
          [key, { at: state.changedAt[key] ?? 0, value }] as const,
      )
      .filter(([, { at, value }]) => at > 0 || value !== null),
  );

/** Gives every setting that has a value the same time. */
export const getTimesAt = (
  state: Omit<Source, 'changedAt'>,
  time: number,
): StretchState['changedAt'] =>
  Object.fromEntries(
    Object.entries(getValues({ ...state, changedAt: {} }))
      .filter(([, value]) => value !== null)
      .map(([key]) => [key, time]),
  );

/**
Changes settings that an account keeps, and marks when. Always use it for those:
what only `set` changes never reaches the person's other phones.
*/
export const changeSettings = (
  state: StretchState,
  change: Partial<
    Pick<
      StretchState,
      | 'choices'
      | 'journey'
      | 'onboarding'
      | 'paces'
      | 'prefersEasier'
      | 'reminder'
    >
  >,
): void => {
  const before = getValues(state);

  Object.assign(state, change);

  const after = getValues(state);

  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);

  for (const key of keys) {
    // An item that is gone was `true`, and one that never was is `false`.
    const missing = isListed(key) ? false : null;

    if (toText(before[key] ?? missing) !== toText(after[key] ?? missing)) {
      state.changedAt[key] = getNextTime(state.changedAt[key] ?? 0);
    }
  }
};

/** The value of a setting, or nothing when nobody set it. */
const getValue = (settings: Settings, key: string): unknown =>
  Object.hasOwn(settings, key) ? (settings[key].value ?? undefined) : undefined;

const isLater = (
  a: Settings[string],
  b: Settings[string] | undefined,
): boolean =>
  b === undefined ||
  (a.at === b.at
    ? compareText(toText(a.value), toText(b.value)) > 0
    : a.at > b.at);

/**
Joins two phones' settings one by one. The latest change of each wins, in
whatever order they meet. `stretch_join_settings` in the database does the same.
*/
export const joinSettings = (mine: Settings, theirs: Settings): Settings => ({
  ...mine,
  ...Object.fromEntries(
    Object.entries(theirs).filter(([key, setting]) =>
      isLater(setting, Object.hasOwn(mine, key) ? mine[key] : undefined),
    ),
  ),
});

/**
Joins them when this phone meets the account for the first time. What someone
once chose there wins over what they just answered on a new phone, so signing in
never replaces a journey with a new phone's defaults.
*/
export const meetSettings = (mine: Settings, theirs: Settings): Settings => {
  if (typeof getValue(theirs, 'finishedAt') !== 'number') {
    return joinSettings(mine, theirs);
  }

  const chosen = Object.entries(theirs).filter(
    ([key, { at }]) => at > 0 || key === 'seed' || !Object.hasOwn(mine, key),
  );
  return {
    // Lists come whole, or things left out there would mix with those here.
    ...Object.fromEntries(
      Object.entries(mine).filter(([key]) => !isListed(key)),
    ),
    ...Object.fromEntries(chosen),
  };
};

const getList = (settings: Settings, list: string, old: string[]): string[] => {
  const items = Object.entries(settings)
    .filter(([key, { value }]) => key.startsWith(`${list}.`) && value === true)
    .map(([key]) => key.slice(list.length + 1));

  return [
    ...old.filter((item) => items.includes(item)),
    ...items.filter((item) => !old.includes(item)).sort(compareText),
  ];
};

const getPaces = (settings: Settings): Pace[] => {
  const start = getValue(settings, START) as Pace | undefined;
  const answers = Object.entries(settings)
    .filter(
      ([key, { value }]) =>
        key.startsWith(PACE) && key !== START && typeof value === 'number',
    )
    .map(([key, { value }]) => ({
      day: key.slice(PACE.length),
      pace: value as Pace['pace'],
    }))
    .sort((a, b) => a.day.localeCompare(b.day));

  return start
    ? [start, ...answers]
    : answers.map((answer, index) =>
        index === 0 ? { ...answer, isAnswer: true } : answer,
      );
};

/** What is there stays itself while nothing in it changed, so nothing redraws. */
const keep = <Value>(old: Value, next: Value): Value =>
  toText(old) === toText(next) ? old : next;

/** The parts of the state that settings stand for. */
export const openSettings = (settings: Settings, state: Source): Source => {
  const get = (key: string): unknown => getValue(settings, key);
  const { choices } = state;
  const hard = getList(settings, 'hard', choices.hard ?? []);
  const hasJob = get('hasJob');
  const isEarly = get('isEarly');

  return {
    changedAt: Object.fromEntries(
      Object.entries(settings)
        .filter(([, { at }]) => at > 0)
        .map(([key, { at }]) => [key, at]),
    ),
    choices: keep(choices, {
      comfort: get('comfort') ?? choices.comfort,
      exclusions: getList(settings, 'exclusions', choices.exclusions),
      ...((hard.length > 0 || choices.hard) && { hard }),
      ...(hasJob !== undefined && { hasJob }),
      interests: getList(settings, 'interests', choices.interests),
      ...(isEarly !== undefined && { isEarly }),
    } as Source['choices']),
    journey: keep(state.journey, get('journey') as Source['journey']),
    onboarding: keep(state.onboarding, {
      ...state.onboarding,
      finishedAt: get('finishedAt') as number | undefined,
    }),
    paces: keep(state.paces, getPaces(settings)),
    prefersEasier: get('prefersEasier') === true,
    reminder: keep(state.reminder, get('reminder') as Source['reminder']),
    seed: (get('seed') as string | undefined) ?? state.seed,
  };
};

/** Which settings the account has not heard of yet. */
export const getUnsentSettings = (
  state: Pick<StretchState, 'synced'> & Source,
): Settings => {
  const { settings: sent } = state.synced;

  return Object.fromEntries(
    Object.entries(getSettings(state)).filter(
      ([key, { at }]) => sent?.[key] !== at,
    ),
  );
};
