import { beforeEach, describe, expect, it } from '@jest/globals';
import { secret } from '@shared/storage/testing';
import { Directory, File, Paths } from 'expo-file-system';
import { makeEntry } from '@/rules/testing';
import { getPhotoUri } from '../photos';
import { selectLapseShown } from '../selectors';
import { getUnsentSettings } from '../settings';
import { clearPhotos, makePhone } from '../testing';

const ended = {
  checkedAt: 20,
  subscription: {
    endsAt: 10,
    isActive: false,
    isTrial: true,
    willRenew: false,
  },
};

const save = (state: unknown, version = 1): Record<string, string> => ({
  'stretch/stretch': JSON.stringify({ state, version }),
});

const open = (state: object, version?: number) => {
  const phone = makePhone(save(state, version));

  return { phone, state: phone.open().getState() };
};

describe('what version 1 saved', () => {
  beforeEach(() => {
    clearPhotos();
  });

  it('keeps every draft, as the note it was', () => {
    const { phone, state } = open({ drafts: { a: 'Half a thought', b: '' } });

    expect(state.drafts).toStrictEqual({
      a: { note: 'Half a thought' },
      b: { note: '' },
    });
    expect(state).toMatchObject({ version: 4 });
    expect(phone.reports).toStrictEqual([]);

    state.actions.goToStep('interests');

    expect(phone.open().getState().drafts).toStrictEqual(state.drafts);
    expect(phone.reports).toStrictEqual([]);
  });

  it('forgets what was said about a memory that is deleted', () => {
    const kept = makeEntry('2026-12-20', { finishedAt: 5, longer: 4 });
    const deleted = makeEntry('2026-12-21', {
      deletedAt: 7,
      finishedAt: 5,
      journeyId: 'courage',
      longer: 1,
    });
    const { phone, state } = open({
      entries: { [deleted.id]: deleted, [kept.id]: kept },
    });

    expect(state.entries).toStrictEqual({
      [deleted.id]: makeEntry('2026-12-21', { deletedAt: 7 }),
      [kept.id]: kept,
    });
    expect(phone.reports).toStrictEqual([]);
  });

  it.each([
    { isActive: false, isShown: true, lapseAsked: true },
    { isActive: false, isShown: false, lapseAsked: false },
    // A plan that came after the one whose end was shown.
    { isActive: true, isShown: false, lapseAsked: true },
  ])('knows whether the end of Oddquest+ was shown: %j', (row) => {
    const { isActive, isShown, lapseAsked } = row;
    const { phone, state } = open({
      access: { ...ended, subscription: { ...ended.subscription, isActive } },
      offers: { lapseAsked, lastShownOn: '2026-12-01', recapShown: true },
    });

    expect(selectLapseShown(state)).toBe(isShown);
    expect(state.offers).toMatchObject({
      lastShownOn: '2026-12-01',
      recapShown: true,
    });
    expect(state.offers).not.toHaveProperty('lapseAsked');
    expect(phone.reports).toStrictEqual([]);
  });

  it('is read the same when it was put away for someone', () => {
    const body = JSON.stringify({
      state: { drafts: { a: 'Ann’s' }, owner: 'ann' },
      version: 1,
    });
    const phone = makePhone({
      'stretch-kept/ann': body,
      'stretch-kept/owners': '["ann"]',
    });
    const store = phone.open();

    store.getState().actions.openAccount('ann');

    expect(store.getState().drafts).toStrictEqual({ a: { note: 'Ann’s' } });
  });
});

describe('what version 2 saved', () => {
  const old = {
    choices: { comfort: 2, exclusions: ['spending'], interests: [] },
    journey: { id: 'courage', startedOn: '2026-12-20' },
    profileUpdatedAt: 50,
    seed: 'mine',
  };

  it('gives every setting the time they all had together', () => {
    const { phone, state } = open(
      { ...old, synced: { entries: { a: 1 }, profile: 50 } },
      2,
    );

    expect(state.changedAt).toMatchObject({
      comfort: 50,
      'exclusions.spending': 50,
      journey: 50,
      seed: 50,
    });
    expect(state.changedAt).not.toHaveProperty('reminder');
    // It has met the account, and sends each setting once more.
    expect(state.synced).toStrictEqual({
      after: undefined,
      entries: { a: 1 },
      settings: {},
    });
    expect(state).not.toHaveProperty('profileUpdatedAt');
    expect(phone.reports).toStrictEqual([]);
  });

  it('has not met an account when it never did', () => {
    const { state } = open({ ...old, synced: { entries: {} } }, 2);

    expect(state.synced.settings).toBeUndefined();
  });
});

describe('the old switch for easier versions', () => {
  const all = ['hearing', 'moving', 'seeing', 'standing'];
  const choices = { comfort: 2, exclusions: [], interests: [] };
  const synced = { entries: {}, settings: { comfort: 50, prefersEasier: 70 } };

  it('stood for all four things to make easier', () => {
    const { phone, state } = open(
      {
        changedAt: { comfort: 50, prefersEasier: 70 },
        choices,
        prefersEasier: true,
        synced,
      },
      3,
    );

    expect(state.choices.hard).toStrictEqual(all);
    expect(state.changedAt).toStrictEqual({
      comfort: 50,
      ...Object.fromEntries(all.map((ability) => [`hard.${ability}`, 70])),
    });
    expect(state).not.toHaveProperty('prefersEasier');
    // The account hears of them, as it has not yet.
    expect(Object.keys(getUnsentSettings(state))).toStrictEqual(
      expect.arrayContaining(all.map((ability) => `hard.${ability}`)),
    );
    expect(phone.reports).toStrictEqual([]);
  });

  it('gives them the time all settings had before version 3', () => {
    const { state } = open(
      { choices, prefersEasier: true, profileUpdatedAt: 50 },
      2,
    );

    expect(state.choices.hard).toStrictEqual(all);
    expect(state.changedAt['hard.seeing']).toBe(50);
  });

  it('leaves nothing behind when it was off', () => {
    const { state } = open(
      {
        changedAt: { comfort: 50, prefersEasier: 70 },
        choices,
        prefersEasier: false,
        synced,
      },
      3,
    );

    expect(state.choices).toStrictEqual(choices);
    expect(state.changedAt).toStrictEqual({ comfort: 50 });
  });
});

describe('what this version saved', () => {
  beforeEach(() => {
    clearPhotos();
  });

  it('keeps the good parts of a damaged draft', () => {
    const { phone, state } = open(
      { drafts: { a: { longer: 9, note: 'Kept' }, b: secret } },
      2,
    );

    expect(state.drafts).toStrictEqual({
      a: { longer: undefined, note: 'Kept' },
    });
    expect(phone.reports).toHaveLength(1);
  });

  it('keeps the photo of a draft when the app starts', () => {
    const photo = new File(getPhotoUri('draft.png'));
    const orphan = new File(getPhotoUri('orphan.png'));

    new Directory(Paths.document, 'photos').create({ idempotent: true });
    photo.writeSync('picture');
    orphan.writeSync('picture');
    open({ drafts: { a: { photo: 'draft.png' } } }, 2);

    expect([photo.exists, orphan.exists]).toStrictEqual([true, false]);
  });
});
