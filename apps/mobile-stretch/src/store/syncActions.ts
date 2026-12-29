import { mergeEntries } from '@/data/entries';
import { isSameRow } from '@/data/rows';
import { type Entry } from '@/types';
import { attempt } from './attempt';
import { findEntry, hasDraft } from './entries';
import { addToMemory, isBlank } from './entryTools';
import { getPhotoNames, removePhoto } from './photos';
import {
  getSettings,
  joinSettings,
  meetSettings,
  openSettings,
  type Settings,
} from './settings';
import { type Shelf } from './shelf';
import {
  type Creator,
  type Draft,
  type Report,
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

/**
What becomes of words, a photo, or an answer that waits here when the account's
copy of the day arrives.
*/
const meetDraft = (
  draft: Draft,
  old: Entry | undefined,
  entry: Entry | undefined,
): { draft?: Draft; entry?: Entry } => {
  // About a day that was only let go elsewhere, it can still be saved here.
  if (entry?.status !== 'done') {
    return { draft, entry };
  }

  // What was about a memory that was deleted elsewhere goes with it.
  if (entry.deletedAt !== undefined) {
    return { entry };
  }

  const { longer, note, photo, ...rest } = draft;
  const hasWords = !isBlank(note);
  const words: Draft | undefined = hasWords
    ? { ...rest, note, ...(entry.note !== old?.note && { joins: true }) }
    : undefined;

  if (old?.status === 'done') {
    return { draft: { ...draft, ...words }, entry };
  }

  // Another phone finished a day that was begun here. A photo and an answer have
  // a place in it at once. Words wait until the person sees both notes.
  return {
    draft: words,
    entry:
      longer === undefined && photo === undefined
        ? entry
        : addToMemory(entry, {
            longer: entry.longer ?? longer,
            photo: entry.photo ?? photo,
          }),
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
      const { actions, payment } = get();

      // It is made with the phone's own store account, whoever is signed in.
      set({ ...makeState(), ...state, actions, payment }, true);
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
        report(new Error('Stretch could not put its data away'));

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
      openAccount: (owner) => {
        const state = get();

        if (state.owner === owner) {
          // The account can have been emptied since, so everything is sent again.
          set({
            synced: { entries: {}, settings: state.synced.settings && {} },
          });

          return 'done';
        }

        const kept = attempt(() => shelf.read(owner));

        if (kept.hasFailed) {
          report(new Error('Stretch could not read what it put away'));
        }

        const theirs = kept.hasFailed ? undefined : kept.value;

        if (state.owner !== undefined && !putAway()) {
          return 'failed';
        }

        const found = state.owner === undefined ? state : undefined;

        if (theirs) {
          show({
            ...theirs,
            drafts: { ...theirs.drafts, ...found?.drafts },
            entries: { ...theirs.entries, ...found?.entries },
            hidden: { ...theirs.hidden, ...found?.hidden },
            // What they answered last on this phone, before they signed in.
            settings: {
              statistics:
                found?.settings.statistics ?? theirs.settings.statistics,
            },
            synced: { entries: {}, settings: theirs.synced.settings && {} },
          });
        } else {
          show({ ...found, owner, synced: { entries: {} } });
        }

        if (theirs && isSaved()) {
          attempt(() => {
            shelf.drop(owner);
          });
        }

        return 'done';
      },
    };
  };
