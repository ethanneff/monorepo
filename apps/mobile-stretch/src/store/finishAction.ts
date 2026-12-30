import { type Ability } from '@/challenges/types';
import { now } from '@/clock';
import { getDay } from '@/rules/days';
import { type Entry } from '@/types';
import { attempt } from './attempt';
import {
  canFinish,
  findDraft,
  findEntry,
  getNextTime,
  hasDraft,
  isEasier,
} from './entries';
import {
  addToMemory,
  createEntryTools,
  dropDraft,
  forgetPicked,
  type Input,
  isBlank,
  isMemory,
} from './entryTools';
import { getProgress } from './journey';
import { keepPhoto } from './photos';
import { changeSettings } from './settings';
import {
  type Creator,
  type Draft,
  type FinishAction,
  type StretchState,
} from './types';

type Answer = Parameters<FinishAction['finish']>[1];

const finishOpen = (
  entry: Entry,
  { longer, note, photo }: Draft,
  hard?: Ability[],
): Entry => {
  const easier = isEasier(entry, hard);

  return {
    ...entry,
    ...(entry.deletedAt !== undefined && { deletedAt: undefined }),
    ...((easier || entry.easier) && { easier }),
    // Both can wait: one for a day out, the other while someone is away.
    ...((entry.source === 'errand' || entry.source === 'first') && {
      day: getDay(now()),
    }),
    finishedAt: now(),
    longer,
    note: isBlank(note) ? undefined : note,
    photo,
    status: 'done',
    updatedAt: getNextTime(entry.updatedAt),
  };
};

/** Ends the journey whose last day this was. */
const endJourney = (state: StretchState): void => {
  if (!(state.journey && getProgress(state, true).isFinished)) {
    return;
  }

  changeSettings(state, { journey: undefined });
};

const addAnswer = (
  draft: Draft | undefined,
  { longer = draft?.longer, note = draft?.note }: Answer,
): Draft => ({
  ...draft,
  ...(longer !== undefined && { longer }),
  ...(note !== undefined && { note }),
});

export const createFinishAction =
  (input: Input): Creator<FinishAction> =>
  (set, get) => {
    const { change, forgetPhoto, setDraft } = createEntryTools(set, get, input);

    return {
      finish: (id, answer) => {
        const entry = findEntry(get(), id);

        if (!entry || !(canFinish(get(), id) || isMemory(entry))) {
          return 'missing';
        }

        // Finishing it here deletes its draft, so this one is not from here.
        const isJoining = entry.status === 'done';
        const draft = findDraft(get(), id);

        if (isJoining && !hasDraft(get(), id)) {
          return 'again';
        }

        const { easier = entry.easier, photo: picked } = answer;
        const unsaved = addAnswer(draft, answer);
        const copy = attempt(() =>
          picked === undefined ? undefined : keepPhoto(picked),
        );

        if (copy.hasFailed) {
          setDraft(id, unsaved);
          input.report(new Error('Oddquest could not keep a photo'));

          return 'photoFailed';
        }

        const all = { ...unsaved, photo: copy.value ?? draft?.photo };
        const next = isJoining
          ? addToMemory(entry, all)
          : finishOpen(
              { ...entry, ...(easier !== undefined && { easier }) },
              all,
              get().choices.hard,
            );
        const isKept = change((state) => {
          state.entries[id] = next;
          dropDraft(state, id);
          endJourney(state);
        });

        if (!isKept) {
          setDraft(id, unsaved);
          forgetPhoto(copy.value);

          return 'notSaved';
        }

        forgetPicked(picked);

        // A photo that another one took the place of.
        for (const old of [entry.photo, draft?.photo]) {
          if (old !== next.photo) {
            forgetPhoto(old);
          }
        }

        return isJoining ? 'joined' : 'done';
      },
    };
  };
