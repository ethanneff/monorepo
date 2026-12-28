import { addDays } from '@/rules/days';
import { attempt } from './attempt';
import { type StretchState } from './types';

type Check = (value: unknown) => boolean;
type Fields = Record<string, unknown>;

const isText: Check = (value) => typeof value === 'string';
const isTime: Check = (value) => Number.isFinite(value);
const isFlag: Check = (value) => typeof value === 'boolean';
const isDay: Check = (value) =>
  typeof value === 'string' && addDays(value, 0) === value;

const isFields = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isOneOf =
  (...options: unknown[]): Check =>
  (value) =>
    options.includes(value);

const isMaybe =
  (check: Check): Check =>
  (value) =>
    value === undefined || check(value);

const isTexts: Check = (value) =>
  Array.isArray(value) && value.every((item) => isText(item));

const isShaped =
  (shape: Record<string, Check>): Check =>
  (value) =>
    isFields(value) &&
    Object.entries(shape).every(([key, check]) => check(value[key]));

const isRating = isOneOf(1, 2, 3, 4, 5);

const checks: Record<
  Exclude<keyof StretchState, 'drafts' | 'entries' | 'paces' | 'version'>,
  Check
> = {
  access: isShaped({
    checkedAt: isTime,
    subscription: isShaped({
      endsAt: isMaybe(isTime),
      isActive: isFlag,
      isTrial: isFlag,
      packageId: isMaybe(isText),
      willRenew: isFlag,
    }),
  }),
  choices: isShaped({
    comfort: isOneOf(1, 2, 3),
    exclusions: isTexts,
    interests: isTexts,
  }),
  journey: isShaped({ id: isText, startedOn: isDay }),
  lapse: isText,
  offers: isShaped({
    lapseAsked: isFlag,
    lastShownOn: isMaybe(isDay),
    recapShown: isFlag,
  }),
  onboarding: isShaped({
    finishedAt: isMaybe(isTime),
    step: isOneOf(
      'challenge',
      'comfort',
      'interests',
      'offer',
      'pace',
      'reminder',
      'welcome',
    ),
  }),
  owner: isText,
  profileUpdatedAt: isTime,
  recapWeek: isDay,
  reminder: isShaped({ hour: isTime, minute: isTime }),
  seed: isText,
  settings: isShaped({ statistics: isFlag }),
};

const isEntry = isShaped({
  challengeId: isText,
  day: isDay,
  deletedAt: isMaybe(isTime),
  finishedAt: isMaybe(isTime),
  id: isText,
  longer: isMaybe(isRating),
  note: isMaybe(isText),
  photo: isMaybe(isText),
  source: isOneOf('daily', 'extra', 'first', 'journey'),
  status: isOneOf('active', 'done', 'swapped'),
  updatedAt: isTime,
});

const isPace = isShaped({ day: isDay, pace: isRating });

type Opened = { isDamaged: boolean; state?: Partial<StretchState> };

// Version 0 lacked some parts. They are left out here, so they start at their
// defaults. Damaged parts are left out too, and everything around them is kept.
export const openSaved = (text: string): Opened => {
  const parsed = attempt((): unknown => JSON.parse(text));
  const saved = parsed.hasFailed ? undefined : parsed.value;

  if (!isFields(saved) || !isFields(saved.state)) {
    return { isDamaged: true };
  }

  const state: Fields = { ...saved.state, version: 1 };
  let isDamaged = false;

  const drop = (key: string): void => {
    isDamaged = true;
    Reflect.deleteProperty(state, key);
  };

  for (const [key, check] of Object.entries(checks)) {
    if (state[key] !== undefined && !check(state[key])) {
      drop(key);
    }
  }

  for (const [key, check] of [
    ['drafts', isText],
    ['entries', isEntry],
  ] as const) {
    const items = state[key];

    if (isFields(items)) {
      const good = Object.entries(items).filter(([, item]) => check(item));

      isDamaged ||= good.length < Object.keys(items).length;
      state[key] = Object.fromEntries(good);
    } else if (items !== undefined) {
      drop(key);
    }
  }

  if (Array.isArray(state.paces)) {
    const good = state.paces.filter((pace) => isPace(pace));

    isDamaged ||= good.length < state.paces.length;
    state.paces = good;
  } else if (state.paces !== undefined) {
    drop('paces');
  }

  return { isDamaged, state };
};
