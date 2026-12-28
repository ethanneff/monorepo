import { mergeEntries } from '@/data/entries';
import { type Entry } from '@/types';
import { attempt } from './attempt';
import { hasDraft } from './entries';
import { isFromLater } from './migrate';
import { getPhotoNames, removePhoto } from './photos';
import { getProfile, mergeProfiles } from './profile';
import { type Shelf } from './shelf';
import {
  type Creator,
  type Report,
  type StretchState,
  type SyncActions,
  type Synced,
} from './types';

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
  entry.updatedAt === 0 &&
  !hasDraft(state, entry.id);

const getTimes = (entries: Entry[]): Synced['entries'] =>
  Object.fromEntries(entries.map(({ id, updatedAt }) => [id, updatedAt]));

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
      markSent: ({ entries, profile }) => {
        set((state) => {
          Object.assign(state.synced.entries, getTimes(entries));

          if (profile) {
            state.synced.profile = profile.updatedAt;
          }
        });
      },
      mergeRemote: ({ after, entries, profile }) => {
        const state = get();
        const { synced } = state;
        const merged = profile
          ? mergeProfiles(
              getProfile(state),
              profile,
              synced.profile !== undefined,
            )
          : getProfile(state);
        const hasNewSeed = merged.seed !== state.seed;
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
        // Words about a memory that was deleted elsewhere go with it. Those
        // about a day that was only let go there can still be saved here.
        const drafts = Object.fromEntries(
          Object.entries(state.drafts).filter(
            ([id]) =>
              !Object.hasOwn(next, id) ||
              next[id].status !== 'done' ||
              next[id].deletedAt === undefined,
          ),
        );

        set({
          choices: merged.choices,
          drafts,
          entries: next,
          hidden: Object.fromEntries(
            all.filter(([, entry]) => isFromLater(entry)),
          ),
          journey: merged.journey,
          onboarding: {
            ...state.onboarding,
            finishedAt: state.onboarding.finishedAt ?? merged.finishedAt,
          },
          paces: merged.paces,
          prefersEasier: merged.prefersEasier,
          profileUpdatedAt: merged.updatedAt,
          reminder: merged.reminder,
          seed: merged.seed,
          synced: {
            after: after ?? synced.after,
            entries: { ...synced.entries, ...getTimes(entries) },
            profile: profile?.updatedAt ?? synced.profile,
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
          set({ synced: { entries: {}, profile: state.synced.profile } });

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
            synced: { entries: {}, profile: theirs.synced.profile },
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
