import { getTickKey } from '@/rules/blocks';
import { ME, type State, type Table } from '@/store/state';
import {
  type Block,
  type Profile,
  type Review,
  type ReviewChoice,
  type Rows,
  type Step,
  type Tick,
} from '@/types';

/** What each table is called in the database. */
export const names = {
  blocks: 'blocks',
  choices: 'review_choices',
  profiles: 'profiles',
  reviews: 'reviews',
  steps: 'steps',
  ticks: 'ticks',
} satisfies Record<Table, string>;

/** What `perfectday_pull` gives. */
export type Pulled = {
  blocks: BlockRow[];
  is_last: boolean;
  profiles: ProfileRow[];
  review_choices: ChoiceRow[];
  reviews: ReviewRow[];
  revision: number;
  steps: StepRow[];
  ticks: TickRow[];
};

type BlockRow = {
  id: string;
  name: null | string;
  position: number;
  remind_at: null | string;
  started_on: string;
  starts_when: null | string;
  state: Block['state'];
  updated_at: string;
  /** Missing from a server that doesn't know it yet. */
  weekdays?: null | number[];
  why: null | string;
};

type ChoiceRow = {
  block_id: string;
  choice: ReviewChoice['choice'];
  step_id: null | string;
  updated_at: string;
  week: string;
};

type ProfileRow = {
  has_pet: boolean;
  next_block_from: null | string;
  pet_name: string;
  updated_at: string;
};

type ReviewRow = {
  finished_at: null | string;
  updated_at: string;
  week: string;
};

type StepRow = {
  block_id: string;
  id: string;
  is_core: boolean;
  name: null | string;
  position: number;
  state: Step['state'];
  updated_at: string;
  why: null | string;
};

type TickRow = {
  day: string;
  is_done: boolean;
  step_id: string;
  updated_at: string;
  was_core: boolean;
};

const toText = (time: number): string => new Date(time).toISOString();

const two = (value: number): string => String(value).padStart(2, '0');

const senders: {
  [Name in Table]: (row: Rows[Name][string]) => Record<string, unknown>;
} = {
  blocks: (row) =>
    ({
      id: row.id,
      name: row.name ?? null,
      position: row.position,
      remind_at: row.remindAt
        ? `${two(row.remindAt.hour)}:${two(row.remindAt.minute)}:00`
        : null,
      started_on: row.startedOn,
      starts_when: row.startsWhen ?? null,
      state: row.state,
      updated_at: toText(row.updatedAt),
      weekdays: row.weekdays ?? null,
      why: row.why ?? null,
    }) satisfies BlockRow,
  choices: (row) =>
    ({
      block_id: row.blockId,
      choice: row.choice,
      step_id: row.stepId ?? null,
      updated_at: toText(row.updatedAt),
      week: row.week,
    }) satisfies ChoiceRow,
  profiles: (row) =>
    ({
      has_pet: row.hasPet,
      next_block_from: row.nextBlockFrom ?? null,
      pet_name: row.petName,
      updated_at: toText(row.updatedAt),
    }) satisfies ProfileRow,
  reviews: (row) =>
    ({
      finished_at: row.finishedAt === undefined ? null : toText(row.finishedAt),
      updated_at: toText(row.updatedAt),
      week: row.week,
    }) satisfies ReviewRow,
  steps: (row) =>
    ({
      block_id: row.blockId,
      id: row.id,
      is_core: row.isCore,
      name: row.name ?? null,
      position: row.position,
      state: row.state,
      updated_at: toText(row.updatedAt),
      why: row.why ?? null,
    }) satisfies StepRow,
  ticks: (row) =>
    ({
      day: row.day,
      is_done: row.isDone,
      step_id: row.stepId,
      updated_at: toText(row.updatedAt),
      was_core: row.wasCore,
    }) satisfies TickRow,
};

/** A row of the phone as the database keeps it, with `null` for what is empty. */
export const toRow = (
  state: State,
  table: Table,
  id: string,
): Record<string, unknown> =>
  // Each sender gets a row of its own table, which the types can't follow.
  (senders[table] as (row: unknown) => Record<string, unknown>)(
    state[table][id],
  );

const toBlock = (row: BlockRow): Block => {
  const [hour = 0, minute = 0] = (row.remind_at ?? '').split(':').map(Number);

  return {
    id: row.id,
    ...(row.name !== null && { name: row.name }),
    position: row.position,
    ...(row.remind_at !== null && { remindAt: { hour, minute } }),
    startedOn: row.started_on,
    ...(row.starts_when !== null && { startsWhen: row.starts_when }),
    state: row.state,
    updatedAt: Date.parse(row.updated_at),
    ...(row.weekdays && { weekdays: row.weekdays }),
    ...(row.why !== null && { why: row.why }),
  };
};

const toStep = (row: StepRow): Step => ({
  blockId: row.block_id,
  id: row.id,
  isCore: row.is_core,
  ...(row.name !== null && { name: row.name }),
  position: row.position,
  state: row.state,
  updatedAt: Date.parse(row.updated_at),
  ...(row.why !== null && { why: row.why }),
});

const toTick = (row: TickRow): Tick => ({
  day: row.day,
  isDone: row.is_done,
  stepId: row.step_id,
  updatedAt: Date.parse(row.updated_at),
  wasCore: row.was_core,
});

const toReview = (row: ReviewRow): Review => ({
  ...(row.finished_at !== null && { finishedAt: Date.parse(row.finished_at) }),
  updatedAt: Date.parse(row.updated_at),
  week: row.week,
});

const toChoice = (row: ChoiceRow): ReviewChoice => ({
  blockId: row.block_id,
  choice: row.choice,
  ...(row.step_id !== null && { stepId: row.step_id }),
  updatedAt: Date.parse(row.updated_at),
  week: row.week,
});

const toProfile = (row: ProfileRow): Profile => ({
  hasPet: row.has_pet,
  ...(row.next_block_from !== null && { nextBlockFrom: row.next_block_from }),
  petName: row.pet_name,
  updatedAt: Date.parse(row.updated_at),
});

const keyBy = <Row>(rows: Row[], getId: (row: Row) => string) =>
  Object.fromEntries(rows.map((row) => [getId(row), row]));

export const fromPulled = (pulled: Pulled): Rows => ({
  blocks: keyBy(
    pulled.blocks.map((row) => toBlock(row)),
    ({ id }) => id,
  ),
  choices: keyBy(
    pulled.review_choices.map((row) => toChoice(row)),
    ({ blockId, week }) => `${week} ${blockId}`,
  ),
  profiles: keyBy(
    pulled.profiles.map((row) => toProfile(row)),
    () => ME,
  ),
  reviews: keyBy(
    pulled.reviews.map((row) => toReview(row)),
    ({ week }) => week,
  ),
  steps: keyBy(
    pulled.steps.map((row) => toStep(row)),
    ({ id }) => id,
  ),
  ticks: keyBy(
    pulled.ticks.map((row) => toTick(row)),
    ({ day, stepId }) => getTickKey(day, stepId),
  ),
});
