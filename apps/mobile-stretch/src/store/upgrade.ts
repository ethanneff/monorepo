import { type Ability } from '@/challenges/types';
import {
  type Check,
  type Fields,
  isFields,
  isOneOf,
  isText,
  isTime,
} from './checks';
import { omit } from './omit';
import { getTimesAt } from './settings';
import { type StretchState } from './types';

const isKnownSource = isOneOf(
  'daily',
  'errand',
  'extra',
  'first',
  'journey',
);
const isKnownStatus = isOneOf('active', 'done', 'swapped');

/** Whether a newer version of the app wrote an entry this one can't show. */
export const isFromLater: Check = (value) =>
  isFields(value) &&
  isText(value.source) &&
  isText(value.status) &&
  !(isKnownSource(value.source) && isKnownStatus(value.status));

const mapFields = (
  value: unknown,
  change: (item: unknown) => unknown,
): unknown =>
  isFields(value)
    ? Object.fromEntries(
        Object.entries(value).map(([key, item]) => [key, change(item)]),
      )
    : value;

const ABILITIES: Ability[] = ['hearing', 'moving', 'seeing', 'standing'];

const said = new Set(['finishedAt', 'journeyId', 'longer']);

/** Before version 2, a deleted memory kept what the person said about it. */
const forgetDeleted = (entry: unknown): unknown =>
  !isFields(entry) || entry.deletedAt === undefined || isFromLater(entry)
    ? entry
    : Object.fromEntries(
        Object.entries(entry).filter(([key]) => !said.has(key)),
      );

/** Before version 3, all settings had one time together. */
export const splitTimes = (
  state: StretchState,
  saved: Fields,
): StretchState => {
  const { profileUpdatedAt: time, synced } = saved;
  const hasMet = isFields(synced) && synced.profile !== undefined;

  return {
    ...omit(state as Fields & StretchState, 'profileUpdatedAt'),
    changedAt:
      time !== 0 && isTime(time) ? getTimesAt(state, Number(time)) : {},
    synced: {
      after: state.synced.after,
      entries: state.synced.entries,
      ...(hasMet && { settings: {} }),
    },
  } as StretchState;
};

/**
Before version 4, one switch showed easier versions first. It stood for all four
things that can be hard, and keeps the time at which someone turned it on.
*/
const splitEasier = ({ prefersEasier, ...state }: Fields): Fields => {
  const { changedAt, choices } = state;
  const { prefersEasier: time, ...times } = isFields(changedAt)
    ? changedAt
    : {};
  const isOn = prefersEasier === true && isFields(choices);

  return {
    ...state,
    ...(isFields(changedAt) && {
      changedAt: {
        ...times,
        ...(isOn &&
          time !== undefined &&
          Object.fromEntries(ABILITIES.map((name) => [`hard.${name}`, time]))),
      },
    }),
    ...(isOn && { choices: { ...choices, hard: ABILITIES } }),
  };
};

// Before version 2, a draft was the text of a note, and the end of Stretch+ was
// shown only once ever. One that was shown is the one the phone still knows.
const splitDrafts = (state: Fields): Fields => {
  const { access, drafts, entries, offers } = state;
  const { endsAt, isActive } =
    isFields(access) && isFields(access.subscription)
      ? access.subscription
      : {};
  const { lapseAsked, ...shown } = isFields(offers) ? offers : {};

  return {
    ...state,
    ...(drafts !== undefined && {
      drafts: mapFields(drafts, (draft) =>
        isText(draft) ? { note: draft } : draft,
      ),
    }),
    ...(entries !== undefined && {
      entries: mapFields(entries, forgetDeleted),
    }),
    ...(isFields(offers) && {
      offers: {
        ...shown,
        ...(lapseAsked === true &&
          isActive === false &&
          endsAt !== undefined && { lapseShownFor: endsAt }),
      },
    }),
  };
};

/** What an older version saved, in the format of this one, not yet checked. */
export const upgrade = (state: Fields, version: number): Fields => {
  const drafted = version < 2 ? splitDrafts(state) : state;

  return version < 4 ? splitEasier(drafted) : drafted;
};
