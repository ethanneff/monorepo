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
  isTime,
  type Save,
  type Shape,
} from '@shared/storage';
import {
  type Block,
  type Review,
  type ReviewChoice,
  type Step,
  type Tick,
} from '@/types';
import { getKey, makeState, type State, tables, VERSION } from './state';

export type SavedState = Omit<State, 'ticks'> & { ticks: SavedTick[] };

/** A tick as it is saved. There are many, so they leave out their names. */
type SavedTick = [
  day: string,
  stepId: string,
  isDone: 0 | 1,
  wasCore: 0 | 1,
  updatedAt: number,
];

const isWeekdays: Check = (value) =>
  Array.isArray(value) &&
  value.length > 0 &&
  value.every((day) => isTime(day) && Number(day) < 7);

const isClock = isShaped({ hour: isTime, minute: isTime });

const shapes = {
  blocks: {
    id: isText,
    name: isMaybe(isText),
    position: isTime,
    remindAt: isMaybe(isClock),
    startedOn: isDay,
    startsWhen: isMaybe(isText),
    state: isOneOf('learned', 'learning', 'paused', 'removed'),
    updatedAt: isTime,
    weekdays: isMaybe(isWeekdays),
    why: isMaybe(isText),
  },
  choices: {
    blockId: isText,
    choice: isOneOf(
      'add_step',
      'change_start',
      'core_only',
      'keep',
      'move_step_first',
      'remove_step',
    ),
    stepId: isMaybe(isText),
    updatedAt: isTime,
    week: isDay,
  },
  profiles: {
    hasPet: isFlag,
    nextBlockFrom: isMaybe(isDay),
    petName: isText,
    updatedAt: isTime,
  },
  reviews: { finishedAt: isMaybe(isTime), updatedAt: isTime, week: isDay },
  steps: {
    blockId: isText,
    id: isText,
    isCore: isFlag,
    name: isMaybe(isText),
    position: isTime,
    state: isOneOf('active', 'removed', 'waiting'),
    updatedAt: isTime,
    why: isMaybe(isText),
  },
} satisfies Record<string, Shape>;

const isArrival = isShaped({
  blockId: isMaybe(isText),
  petName: isMaybe(isText),
});

const isDraft = isShaped({
  first: isText,
  name: isText,
  remindAt: isMaybe(isClock),
  second: isText,
  startsWhen: isText,
  usualTime: isMaybe(isClock),
  weekdays: isMaybe(isWeekdays),
  why: isText,
});

const isPlus = isShaped({
  checkedAt: isTime,
  subscription: isShaped({
    endsAt: isMaybe(isTime),
    isActive: isFlag,
    isTrial: isFlag,
    willRenew: isFlag,
  }),
  trialSince: isMaybe(isDay),
});

const isTick: Check = (value) =>
  Array.isArray(value) &&
  value.length === 5 &&
  isDay(value[0]) &&
  isText(value[1]) &&
  value.slice(2).every((item) => isTime(item));

/** What goes into the phone's files. Only known fields, and never a function. */
export const toSaved = (state: State): SavedState => ({
  addedOn: state.addedOn,
  arrival: state.arrival,
  blocks: state.blocks,
  choices: state.choices,
  draft: state.draft,
  owner: state.owner,
  ownerEmail: state.ownerEmail,
  plus: state.plus,
  profiles: state.profiles,
  reviews: state.reviews,
  steps: state.steps,
  synced: state.synced,
  ticks: Object.values(state.ticks).map(
    ({ day, isDone, stepId, updatedAt, wasCore }) => [
      day,
      stepId,
      isDone ? 1 : 0,
      wasCore ? 1 : 0,
      updatedAt,
    ],
  ),
  unsent: state.unsent,
  version: state.version,
});

const keepRows = <Row>(
  rows: Record<string, Row>,
  check: (row: Row) => boolean,
): Record<string, Row> =>
  Object.fromEntries(Object.entries(rows).filter(([, row]) => check(row)));

/** Opens what was saved. Parts that are damaged are left out. */
export const openSaved = ({
  state: saved,
}: Pick<Save, 'state' | 'version'>): { isDamaged: boolean; state: State } => {
  const start = makeState();
  const found = { isDamaged: false };
  const fields: Fields = isFields(saved) ? saved : {};

  const open = <Row>(name: keyof typeof shapes): Record<string, Row> => {
    const rows = fields[name] ?? {};

    if (!isFields(rows)) {
      found.isDamaged = true;

      return {};
    }

    const good = Object.entries(rows).filter(([, row]) =>
      isShaped(shapes[name])(row),
    );

    found.isDamaged ||= good.length < Object.keys(rows).length;

    return Object.fromEntries(good) as Record<string, Row>;
  };

  const ticks = Array.isArray(fields.ticks) ? fields.ticks : [];
  const goodTicks = ticks.filter((tick) => isTick(tick)) as SavedTick[];

  found.isDamaged ||=
    goodTicks.length < ticks.length || !Array.isArray(fields.ticks ?? []);

  const synced = isShaped({ hasMet: isFlag, revision: isTime })(fields.synced)
    ? (fields.synced as State['synced'])
    : start.synced;

  // The database refuses a row whose parent it doesn't know, and one refused row
  // would stop every backup.
  const blocks = open<Block>('blocks');
  const steps = keepRows(open<Step>('steps'), ({ blockId }) =>
    Object.hasOwn(blocks, blockId),
  );
  const reviews = open<Review>('reviews');
  const choices = keepRows(
    open<ReviewChoice>('choices'),
    ({ blockId, stepId, week }) =>
      Object.hasOwn(blocks, blockId) &&
      Object.hasOwn(reviews, week) &&
      (stepId === undefined || Object.hasOwn(steps, stepId)),
  );
  const state: State = {
    ...start,
    ...(isDay(fields.addedOn) && { addedOn: fields.addedOn as string }),
    ...(isText(fields.owner) && { owner: fields.owner as string }),
    ...(isText(fields.ownerEmail) && {
      ownerEmail: fields.ownerEmail as string,
    }),
    ...(isArrival(fields.arrival) && {
      arrival: fields.arrival as State['arrival'],
    }),
    ...(isDraft(fields.draft) && { draft: fields.draft as State['draft'] }),
    ...(isPlus(fields.plus) && { plus: fields.plus as State['plus'] }),
    blocks,
    choices,
    profiles: open('profiles'),
    reviews,
    steps,
    ticks: Object.fromEntries(
      goodTicks
        .filter(([, stepId]) => Object.hasOwn(steps, stepId))
        .map(([day, stepId, isDone, wasCore, updatedAt]) => [
          `${day} ${stepId}`,
          {
            day,
            isDone: isDone === 1,
            stepId,
            updatedAt,
            wasCore: wasCore === 1,
          } satisfies Tick,
        ]),
    ),
    version: VERSION,
  };
  const keys = new Set(
    tables.flatMap((table) =>
      Object.keys(state[table]).map((id) => getKey(table, id)),
    ),
  );

  return {
    isDamaged: found.isDamaged,
    state: {
      ...state,
      // What could not be read comes from the account again.
      synced: found.isDamaged ? start.synced : synced,
      unsent: Object.fromEntries(
        Object.entries(isFields(fields.unsent) ? fields.unsent : {}).filter(
          (item): item is [string, number] =>
            keys.has(item[0]) && isTime(item[1]),
        ),
      ),
    },
  };
};
