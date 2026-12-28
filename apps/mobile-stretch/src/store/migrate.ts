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

const isRating = isOneOf(1, 2, 3, 4, 5);

const values: Shape = {
  access: isMaybe(
    isShaped({
      checkedAt: isTime,
      seenAt: isMaybe(isTime),
      subscription: isShaped({
        answeredAt: isMaybe(isTime),
        endsAt: isMaybe(isTime),
        isActive: isFlag,
        isTrial: isFlag,
        packageId: isMaybe(isText),
        willRenew: isFlag,
      }),
    }),
  ),
  lapse: isMaybe(isText),
  owner: isMaybe(isText),
  profileUpdatedAt: isTime,
  recapWeek: isMaybe(isDay),
  seed: isText,
};

const shapes: Record<string, Shape> = {
  choices: {
    comfort: isOneOf(1, 2, 3),
    exclusions: isTexts,
    interests: isTexts,
  },
  journey: { id: isText, startedOn: isDay },
  offers: {
    lapseAsked: isFlag,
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
  reminder: { hour: isTime, minute: isTime },
  settings: { statistics: isMaybe(isFlag) },
  synced: {
    after: isMaybe(isShaped({ id: isText, time: isText })),
    entries: (value) =>
      isFields(value) && Object.values(value).every((time) => isTime(time)),
    profile: isMaybe(isTime),
  },
};

const entryShape: Shape = {
  challengeId: isText,
  day: isDay,
  deletedAt: isMaybe(isTime),
  finishedAt: isMaybe(isTime),
  id: isText,
  journeyId: isMaybe(isText),
  longer: isMaybe(isRating),
  note: isMaybe(isText),
  photo: isMaybe(isText),
  photoElsewhere: isMaybe(isFlag),
  source: isText,
  status: isText,
  updatedAt: isTime,
};

const isKnownSource = isOneOf('daily', 'extra', 'first', 'journey');
const isKnownStatus = isOneOf('active', 'done', 'swapped');

/** Whether a newer version of the app wrote an entry this one can't show. */
export const isFromLater: Check = (value) =>
  isFields(value) &&
  isText(value.source) &&
  isText(value.status) &&
  !(isKnownSource(value.source) && isKnownStatus(value.status));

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
  const drafts = isFields(saved) ? Object.entries(saved) : [];
  const good = drafts.filter(([, text]) => isText(text));

  return {
    isDamaged: !isFields(saved) || good.length < drafts.length,
    value: Object.fromEntries(good),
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
  const saved: Fields = { ...usual, ...state };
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

  return {
    isDamaged:
      isDamaged || Object.values(checked).some((part) => part.isDamaged),
    state: {
      ...saved,
      ...Object.fromEntries(
        Object.entries(checked).map(([key, { value }]) => [key, value]),
      ),
      entries,
      hidden,
      version,
    } as StretchState,
  };
};
