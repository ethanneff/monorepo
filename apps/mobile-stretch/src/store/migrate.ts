import {
  type Check,
  type Fields,
  isDay,
  isFields,
  isFlag,
  isMaybe,
  isOneOf,
  isShaped,
  isText,
  isTexts,
  isTime,
  type Shape,
} from './checks';
import { type Save } from './pack';
import { type StretchState } from './types';
import { isFromLater, splitTimes, upgrade } from './upgrade';

/** The format this version of the app saves. */
export const VERSION = 4;

const isRating = isOneOf(1, 2, 3, 4, 5);
const isTimes: Check = (value) =>
  isFields(value) && Object.values(value).every((time) => isTime(time));

const values: Shape = {
  access: isMaybe(
    isShaped({
      checkedAt: isTime,
      seenAt: isMaybe(isTime),
      subscription: isShaped({
        answeredAt: isMaybe(isTime),
        endsAt: isMaybe(isTime),
        isActive: isFlag,
        isRefunded: isMaybe(isFlag),
        isTrial: isFlag,
        packageId: isMaybe(isText),
        paymentFailed: isMaybe(isFlag),
        willRenew: isFlag,
      }),
    }),
  ),
  changedAt: isTimes,
  lapse: isMaybe(isText),
  owner: isMaybe(isText),
  ownerEmail: isMaybe(isText),
  payment: isMaybe(isShaped({ isPaid: isMaybe(isFlag), startedAt: isTime })),
  picking: isMaybe(isText),
  recapWeek: isMaybe(isDay),
  remindedOn: isMaybe(isDay),
  seed: isText,
};

const reminderShape: Shape = { hour: isTime, minute: isTime };

const shapes: Record<string, Shape> = {
  choices: {
    comfort: isOneOf(1, 2, 3),
    exclusions: isTexts,
    hard: isMaybe(isTexts),
    hasJob: isMaybe(isFlag),
    interests: isTexts,
    isEarly: isMaybe(isFlag),
  },
  journey: { id: isText, startedOn: isDay },
  offers: {
    lapseShownFor: isMaybe(isTime),
    lastShownOn: isMaybe(isDay),
    recapShown: isFlag,
  },
  onboarding: {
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
  },
  plannedFor: { ...reminderShape, day: isDay },
  reminder: reminderShape,
  reminderDraft: reminderShape,
  settings: { statistics: isMaybe(isFlag) },
  synced: {
    after: isMaybe(isShaped({ id: isText, time: isText })),
    entries: isTimes,
    settings: isMaybe(isTimes),
  },
};

const entryShape: Shape = {
  challengeId: isText,
  clearedAt: isMaybe(isTime),
  day: isDay,
  deletedAt: isMaybe(isTime),
  easier: isMaybe(isFlag),
  finishedAt: isMaybe(isTime),
  id: isText,
  journeyId: isMaybe(isText),
  longer: isMaybe(isRating),
  longerAt: isMaybe(isTime),
  note: isMaybe(isText),
  noteAt: isMaybe(isTime),
  photo: isMaybe(isText),
  photoElsewhere: isMaybe(isFlag),
  source: isText,
  status: isText,
  updatedAt: isTime,
};

const draftShape: Shape = {
  joins: isMaybe(isFlag),
  longer: isMaybe(isRating),
  note: isMaybe(isText),
  photo: isMaybe(isText),
};

const isPace = isShaped({ day: isDay, pace: isRating });

type Repaired = { isDamaged: boolean; value?: Fields };

// A bad field gets its default. Without one it is left out, or takes the whole
// value with it when the value makes no sense without it.
const repair = (value: unknown, shape: Shape, defaults?: Fields): Repaired => {
  if (!isFields(value)) {
    return { isDamaged: true };
  }

  const bad = Object.keys(shape).filter((key) => !shape[key](value[key]));

  if (bad.some((key) => !defaults && !shape[key](undefined))) {
    return { isDamaged: true };
  }

  return {
    isDamaged: bad.length > 0,
    value: {
      ...value,
      ...Object.fromEntries(bad.map((key) => [key, defaults?.[key]])),
    },
  };
};

/** Splits saved entries into those this version can show and the rest. */
const openEntries = (
  saved: unknown,
): { entries: Fields; hidden: Fields; isDamaged: boolean } => {
  const entries: Fields = {};
  const hidden: Fields = {};
  const items = isFields(saved) ? Object.entries(saved) : [];
  let isDamaged = !isFields(saved);

  for (const [id, item] of items) {
    if (isFromLater(item)) {
      hidden[id] = item;
      continue;
    }

    const entry = repair(item, entryShape);

    isDamaged ||= entry.isDamaged;

    if (entry.value) {
      entries[id] = entry.value;
    }
  }

  return { entries, hidden, isDamaged };
};

const openDrafts = (saved: unknown): Repaired => {
  const drafts = Object.entries(isFields(saved) ? saved : {}).map(
    ([id, draft]) => [id, repair(draft, draftShape)] as const,
  );

  return {
    isDamaged: !isFields(saved) || drafts.some(([, draft]) => draft.isDamaged),
    value: Object.fromEntries(
      drafts.flatMap(([id, { value }]) => (value ? [[id, value]] : [])),
    ),
  };
};

const openPaces = (
  saved: unknown,
): { isDamaged: boolean; value: unknown[] } => {
  const paces: unknown[] = Array.isArray(saved) ? saved : [];
  const value = paces.filter((pace) => isPace(pace));

  return {
    isDamaged: !Array.isArray(saved) || value.length < paces.length,
    value,
  };
};

type Opened = { isDamaged: boolean; state: StretchState };

/**
Checks what was saved. What is missing or damaged starts at its default, except
that statistics are then off: someone may have said no.
*/
export const openSaved = (
  { state, version }: Pick<Save, 'state' | 'version'>,
  defaults: StretchState,
): Opened => {
  const usual: Fields = { ...defaults, settings: { statistics: false } };
  const saved: Fields = { ...usual, ...upgrade(state, version) };
  const { entries, hidden, isDamaged } = openEntries(saved.entries);
  const checked: Record<string, { isDamaged: boolean; value?: unknown }> = {
    drafts: openDrafts(saved.drafts),
    paces: openPaces(saved.paces),
  };

  for (const [key, check] of Object.entries(values)) {
    checked[key] = check(saved[key])
      ? { isDamaged: false, value: saved[key] }
      : { isDamaged: true, value: usual[key] };
  }

  for (const [key, shape] of Object.entries(shapes)) {
    const start = isFields(usual[key]) ? usual[key] : undefined;
    const { isDamaged: isBad, value = start } =
      saved[key] === undefined
        ? { isDamaged: false }
        : repair(saved[key], shape, start);

    checked[key] = { isDamaged: isBad, value };
  }

  const opened = {
    ...saved,
    ...Object.fromEntries(
      Object.entries(checked).map(([key, { value }]) => [key, value]),
    ),
    entries,
    hidden,
    version: Math.max(version, VERSION),
  } as StretchState;

  return {
    isDamaged:
      isDamaged || Object.values(checked).some((part) => part.isDamaged),
    state: version < 3 ? splitTimes(opened, saved) : opened,
  };
};
