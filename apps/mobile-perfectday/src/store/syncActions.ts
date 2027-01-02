import { type Rows } from '@/types';
import {
  getKey,
  makeState,
  type Set,
  type State,
  type Table,
  tables,
} from './state';

type Row = { updatedAt: number };

/** What someone chose in their account wins over what a new phone starts with. */
const chosen: ReadonlySet<Table> = new Set(['blocks', 'profiles', 'steps']);

const getRows = (
  rows: Rows,
  table: Table,
): (readonly [id: string, row: Row])[] => Object.entries<Row>(rows[table]);

const withoutKeys = (
  unsent: State['unsent'],
  gone: ReadonlySet<string>,
): State['unsent'] =>
  Object.fromEntries(Object.entries(unsent).filter(([key]) => !gone.has(key)));

export const createSyncActions = (set: Set) => ({
  /** Forgets everything on this phone. */
  forget: (): void => {
    set((state) => {
      // The store adds a change to what it has, so a field that is only left out
      // would stay.
      Object.assign(state, makeState(), {
        addedOn: undefined,
        owner: undefined,
        ownerEmail: undefined,
      });
    });
  },
  /** What was sent and has not changed since is no longer waiting. */
  markSent: (sent: State['unsent']): void => {
    set((state) => {
      const gone = Object.keys(sent).filter(
        (key) => state.unsent[key] === sent[key],
      );

      state.unsent = withoutKeys(state.unsent, new Set(gone));
    });
  },
  /**
  Takes rows from the account. The newest change of each wins, and on a tie the
  account's.
  */
  mergeRemote: (
    rows: Rows,
    { isLast, revision }: { isLast: boolean; revision: number },
  ): void => {
    set((state) => {
      const { hasMet } = state.synced;
      const taken = new Set<string>();

      for (const table of tables) {
        const mine: Record<string, Row> = state[table];
        const newer = getRows(rows, table).filter(
          ([id, { updatedAt }]) =>
            !Object.hasOwn(mine, id) ||
            updatedAt >= mine[id].updatedAt ||
            (!hasMet && chosen.has(table)),
        );

        for (const [id, row] of newer) {
          mine[id] = row;
          taken.add(getKey(table, id));
        }
      }

      state.unsent = withoutKeys(state.unsent, taken);
      state.synced = { hasMet: hasMet || isLast, revision };
    });
  },
  /** Links this phone's data to an account. All of it is then sent there. */
  openAccount: (owner: string, email?: string): void => {
    set((state) => {
      state.ownerEmail = email;

      if (state.owner === owner) {
        return;
      }

      state.owner = owner;
      state.synced = { hasMet: false, revision: 0 };
      state.unsent = Object.fromEntries(
        tables.flatMap((table) =>
          getRows(state, table).map(([id, { updatedAt }]) => [
            getKey(table, id),
            updatedAt,
          ]),
        ),
      );
    });
  },
});
