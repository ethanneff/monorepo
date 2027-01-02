import { attempt, type Report } from '@shared/storage';
import { mergeEntries } from '@/data/entries';
import { isSameRow } from '@/data/rows';
import { type Entry } from '@/types';
import { findEntry, hasDraft } from './entries';
import { meetDraft } from './meetDraft';
import { getPhotoNames, removePhoto } from './photos';
import {
  getSettings,
  joinSettings,
  meetSettings,
  openSettings,
} from './settings';
import { isSameEmail, type Shelf } from './shelf';
import {
  type Creator,
  type Settings,
  type StretchState,
  type SyncActions,
  type Synced,
} from './types';
import { isFromLater } from './upgrade';

export type Input = {
  clearDisk: () => void;
  isSaved: () => boolean;
  makeState: () => StretchState;
  report: Report;
  shelf: Shelf;
};

/** A pick nobody used yet. Another phone's pick for the day can replace it. */
const isUntouched = (state: StretchState, entry: Entry): boolean =>
  entry.status === 'active' &&
  entry.updatedAt <= 0 &&
  !hasDraft(state, entry.id);

const getTimes = (entries: Entry[]): Synced['entries'] =>
  Object.fromEntries(entries.map(({ id, updatedAt }) => [id, updatedAt]));

const getSettingTimes = (settings: Settings): Record<string, number> =>
  Object.fromEntries(
    Object.entries(settings).map(([key, { at }]) => [key, at]),
  );

/** Settings after hearing from the account. Without news they stay as they are. */
const hearSettings = (
  state: StretchState,
  theirs: Settings | undefined,
): Partial<StretchState> => {
  if (!theirs) {
    return {};
  }

  const join = state.synced.settings ? joinSettings : meetSettings;

  return openSettings(join(getSettings(state), theirs), state);
};

/** Which days the account has just as they are here, and which it lacks. */
const getSynced = (
  { entries: old }: Synced,
  theirs: Entry[],
  merged: Map<string, Entry>,
): Synced['entries'] => {
  const same = theirs.filter((entry) => {
    const mine = merged.get(entry.id);

    return mine !== undefined && isSameRow(mine, entry);
  });
  const news = new Set(theirs.map(({ id }) => id));

  return {
    ...Object.fromEntries(Object.entries(old).filter(([id]) => !news.has(id))),
    ...getTimes(same),
  };
};

export const createSyncActions =
  ({
    clearDisk,
    isSaved,
    makeState,
    report,
    shelf,
  }: Input): Creator<SyncActions> =>
  (set, get) => {
    const show = (state: Partial<StretchState>): void => {
      const { actions, payment, plannedFor, remindedOn } = get();

      set(
        {
          ...makeState(),
          ...state,
          actions,
          // It is made with the phone's own store account, whoever is signed in.
          payment,
          // What this phone showed today is not about who is signed in either.
          plannedFor,
          remindedOn,
        },
        true,
      );
    };

    /** Puts the owner's data away, so the phone can show someone else's. */
    const putAway = (): boolean => {
      const { owner } = get();
      const { hasFailed } = attempt(() => {
        if (owner === undefined) {
          throw new Error('Nobody owns this');
        }

        shelf.put(owner, get());
      });

      if (hasFailed) {
        report(new Error('Oddquest could not put its data away'));

        return false;
      }

      attempt(clearDisk);

      return true;
    };

    return {
      closeAccount: () => {
        if (!putAway()) {
          return 'failed';
        }

        show({});

        return 'done';
      },
      markSent: ({ entries, settings }) => {
        set((state) => {
          Object.assign(state.synced.entries, getTimes(entries));
          state.synced.settings = {
            ...state.synced.settings,
            ...getSettingTimes(settings),
          };
        });
      },
      mergeRemote: ({ after, entries, settings }) => {
        const state = get();
        const { synced } = state;
        const heard = hearSettings(state, settings);
        const hasNewSeed = (heard.seed ?? state.seed) !== state.seed;
        const mine = [
          ...Object.values(state.entries),
          ...(Object.values(state.hidden) as Entry[]),
        ].filter((entry) => !hasNewSeed || !isUntouched(state, entry));
        const all = mergeEntries(mine, entries).map(
          (entry) => [entry.id, entry] as const,
        );

        const next = Object.fromEntries(
          all.filter(([, entry]) => !isFromLater(entry)),
        );
        const drafts: StretchState['drafts'] = {};

        for (const [id, draft] of Object.entries(state.drafts)) {
          const meeting = meetDraft(
            draft,
            findEntry(state, id),
            findEntry({ entries: next }, id),
          );

          if (meeting.entry) next[id] = meeting.entry;
          if (meeting.draft) drafts[id] = meeting.draft;
        }

        set({
          ...heard,
          drafts,
          entries: next,
          hidden: Object.fromEntries(
            all.filter(([, entry]) => isFromLater(entry)),
          ),
          synced: {
            after: after ?? synced.after,
            entries: getSynced(synced, entries, new Map(all)),
            settings: settings ? getSettingTimes(settings) : synced.settings,
          },
        });

        if (!isSaved()) {
          return;
        }

        const kept = new Set(getPhotoNames(get()));

        for (const name of getPhotoNames(state)) {
          if (!kept.has(name)) {
            attempt(() => {
              removePhoto(name);
            });
          }
        }
      },
      openAccount: (owner, email) => {
        const state = get();

        if (state.owner === owner) {
          // The account can have been emptied since, so everything is sent again.
          set({
            ownerEmail: email ?? state.ownerEmail,
            synced: { entries: {}, settings: state.synced.settings && {} },
          });

          return 'done';
        }

        const kept = attempt(() => {
          const name = shelf.find(owner, email).at(0);

          return name === undefined
            ? undefined
            : { name, state: shelf.read(name) };
        });

        if (kept.hasFailed) {
          report(new Error('Oddquest could not read what it put away'));
        }

        const { name = owner, state: theirs } =
          (kept.hasFailed ? undefined : kept.value) ?? {};
        // Deleting an account elsewhere gives the same address a new one.
        const isTheirs =
          state.owner === undefined || isSameEmail(state.ownerEmail, email);

        if (!isTheirs && !putAway()) {
          return 'failed';
        }

        const found = isTheirs ? state : undefined;

        if (theirs) {
          show({
            ...theirs,
            drafts: { ...theirs.drafts, ...found?.drafts },
            entries: { ...theirs.entries, ...found?.entries },
            hidden: { ...theirs.hidden, ...found?.hidden },
            owner,
            ownerEmail: email ?? theirs.ownerEmail,
            // What they answered last on this phone, before they signed in.
            settings: {
              statistics:
                found?.settings.statistics ?? theirs.settings.statistics,
            },
            // A new account has not met these settings yet.
            synced: {
              entries: {},
              settings:
                name === owner ? theirs.synced.settings && {} : undefined,
            },
          });
        } else {
          show({
            ...found,
            owner,
            ownerEmail: email,
            synced: { entries: {} },
          });
        }

        if (theirs && isSaved()) {
          attempt(() => {
            shelf.drop(name);
          });
        }

        return 'done';
      },
    };
  };
