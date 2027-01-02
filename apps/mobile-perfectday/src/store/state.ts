import { type PlusAnswer } from '@/rules/access';
import { type Rows } from '@/types';

export type Get = () => State;

export type Set = (change: (state: State) => void) => void;
export type State = Rows & {
  /** The last day a new step joined. Only one may in a week. */
  addedOn?: string;
  /** The account that this data belongs to. */
  owner?: string;
  ownerEmail?: string;
  /** What the store said last about Plus. It stays on this phone. */
  plus?: PlusAnswer;
  synced: {
    /** Whether this phone has seen all the account had when it signed in. */
    hasMet: boolean;
    /** The last push that this phone has seen. */
    revision: number;
  };
  /** When each row changed that the account lacks, by table and key. */
  unsent: Record<string, number>;
  version: number;
};

export const VERSION = 1;

/** The only profile on a phone. */
export const ME = 'me';

export const makeState = (): State => ({
  blocks: {},
  choices: {},
  profiles: {},
  reviews: {},
  steps: {},
  synced: { hasMet: false, revision: 0 },
  ticks: {},
  unsent: {},
  version: VERSION,
});

export const tables = [
  'profiles',
  'blocks',
  'steps',
  'ticks',
  'reviews',
  'choices',
] as const;

export type Table = (typeof tables)[number];

export const getKey = (table: Table, id: string): string => `${table}/${id}`;
