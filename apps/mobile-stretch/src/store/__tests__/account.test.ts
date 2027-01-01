import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { Directory, File, Paths } from 'expo-file-system';
import { getPhotoUri } from '../photos';
import { selectUnsent } from '../selectors';
import { getSettings, getUnsentSettings } from '../settings';
import { at, clearPhotos, makePhone } from '../testing';

const today = '2026-12-28';
const taken = 'file:///phone/cache/taken.png';
const photos = new Directory(Paths.document, 'photos');

describe('one phone, more than one person', () => {
  let phone = makePhone();
  let store = phone.open();

  const get = () => store.getState();
  const getText = () => phone.files.values().toArray().join(' ');
  const finishToday = (note: string) => {
    get().actions.finish(get().actions.openToday(true).id, {
      longer: 4,
      note,
      photo: taken,
    });
  };

  beforeEach(() => {
    jest.useFakeTimers({ now: at(today) });
    clearPhotos();
    new File(taken).writeSync('picture');
    phone = makePhone();
    store = phone.open();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('gives what nobody owned to the first person who signs in', () => {
    expect.assertions(3);

    finishToday('Mine');

    expect(get().actions.openAccount('ann')).toBe('done');
    expect(get().owner).toBe('ann');
    expect(Object.values(get().entries)).toMatchObject([{ note: 'Mine' }]);
  });

  it('hides one person’s data from another', () => {
    expect.assertions(3);

    get().actions.openAccount('ann');
    finishToday('Ann wrote this');
    get().actions.setStatistics(false);

    const { seed } = get();

    expect(get().actions.openAccount('bob')).toBe('done');
    expect(get()).toMatchObject({
      entries: {},
      onboarding: { step: 'welcome' },
      owner: 'bob',
      settings: {},
    });
    expect(get().seed).not.toBe(seed);
  });

  it('gives a person’s data back whole after someone else used the phone', () => {
    expect.assertions(5);

    get().actions.openAccount('ann');
    finishToday('Ann wrote this');

    const { entries, seed } = get();
    const [{ photo = '' }] = Object.values(entries);

    get().actions.openAccount('bob');
    finishToday('Bob wrote this');
    store = phone.open();

    expect(new File(getPhotoUri(photo)).exists).toBe(true);

    get().actions.removeAll();

    expect(new File(getPhotoUri(photo)).exists).toBe(true);

    get().actions.openAccount('ann');

    expect(get()).toMatchObject({ entries, owner: 'ann', seed });

    store = phone.open();

    expect(get().entries).toStrictEqual(entries);
    expect(phone.files.has('stretch-kept-ann/state')).toBe(false);
  });

  it('keeps a waiting payment in mind, whoever signs in or out', () => {
    expect.assertions(3);

    const payment = { startedAt: at(today) };

    get().actions.rememberPayment(payment);
    get().actions.openAccount('ann');
    get().actions.closeAccount();
    store = phone.open();

    expect(get().payment).toStrictEqual(payment);

    get().actions.openAccount('bob');

    expect(get().payment).toStrictEqual(payment);

    get().actions.removeAll();

    expect(get().payment).toBeUndefined();
  });

  it('puts data away on signing out, and leaves none of it in view', () => {
    expect.assertions(5);

    get().actions.openAccount('ann');
    finishToday('Ann wrote this');

    expect(get().actions.closeAccount()).toBe('done');
    expect(get()).toMatchObject({
      entries: {},
      onboarding: { step: 'welcome' },
    });
    expect(get().owner).toBeUndefined();
    expect(
      [...phone.files]
        .filter(([, text]) => text.includes('Ann wrote'))
        .map(([path]) => path),
    ).toStrictEqual(['stretch-kept-ann/state']);

    finishToday('A guest');
    get().actions.openAccount('ann');

    expect(
      Object.values(get().entries)
        .map(({ note = '' }) => note)
        .sort((a, b) => a.localeCompare(b)),
    ).toStrictEqual(['A guest', 'Ann wrote this']);
  });

  it('changes nothing when the data cannot be put away', () => {
    expect.assertions(4);

    get().actions.openAccount('ann');
    finishToday('Ann wrote this');

    const { entries } = get();

    phone.failing.add('set');

    expect(get().actions.closeAccount()).toBe('failed');
    expect(get().actions.openAccount('bob')).toBe('failed');
    expect(get()).toMatchObject({ entries, owner: 'ann' });
    expect(phone.reports).toHaveLength(2);
  });

  it('knows someone by their address when the account is a new one', () => {
    get().actions.openAccount('ann', 'ann@example.com');
    finishToday('Ann wrote this');
    get().actions.markSent({
      entries: Object.values(get().entries),
      settings: getSettings(get()),
    });
    get().actions.openAccount('bob', 'bob@example.com');
    store = phone.open();
    get().actions.openAccount('new-ann', ' Ann@Example.com');

    expect(get().owner).toBe('new-ann');
    expect(Object.values(get().entries)).toMatchObject([
      { note: 'Ann wrote this' },
    ]);
    // The new account has nothing yet.
    expect(selectUnsent(get())).toHaveLength(1);
    expect(get().synced.settings).toBeUndefined();
  });

  it('deletes what was kept under the old account of the same address', () => {
    get().actions.openAccount('ann', 'ann@example.com');
    finishToday('Ann wrote this');
    get().actions.openAccount('bob', 'bob@example.com');
    get().actions.openAccount('new-ann', 'ann@example.com');
    store = phone.open();

    expect(phone.files.has('stretch-kept-ann/state')).toBe(false);

    get().actions.removeAll();

    expect(getText()).not.toMatch(/ann wrote|ann@/iu);
  });

  it('matches nobody whose address it never knew', () => {
    get().actions.openAccount('ann');
    finishToday('Ann wrote this');
    get().actions.openAccount('bob');

    expect(get().entries).toStrictEqual({});
    expect(get().actions.countPutAway()).toBe(1);
  });

  it('sends everything again after signing in again', () => {
    expect.assertions(4);

    get().actions.openAccount('ann');
    finishToday('Mine');
    get().actions.markSent({
      entries: Object.values(get().entries),
      settings: getSettings(get()),
    });

    expect(selectUnsent(get())).toHaveLength(0);
    expect(getUnsentSettings(get())).toStrictEqual({});

    get().actions.openAccount('ann');

    expect(selectUnsent(get())).toHaveLength(1);
    // It still knows the account, so its own changes count.
    expect(get().synced.settings).toStrictEqual({});
  });

  describe('deleting everything', () => {
    beforeEach(() => {
      get().actions.openAccount('ann');
      finishToday('Ann wrote this');
      get().actions.openAccount('bob');
      finishToday('Bob wrote this');
    });

    it('leaves alone what others put away, and can say so', () => {
      get().actions.removeAll();

      expect(getText()).toContain('Ann wrote');
      expect(getText()).not.toContain('Bob wrote');
      expect(photos.list()).toHaveLength(1);
      expect(get().actions.countPutAway()).toBe(1);
      expect(get().actions.countPutAwayDays()).toBe(1);
    });

    it('counts no days that were deleted, or that can’t be read', () => {
      const [mine] = Object.keys(get().entries);

      get().actions.removeEntry(mine);
      get().actions.openAccount('ann');

      expect(get().actions.countPutAwayDays()).toBe(0);

      phone.failing.add('getString');

      expect(get().actions.countPutAwayDays()).toBeUndefined();
    });

    it('takes that too when it is asked to', () => {
      expect(get().actions.removeAll({ withPutAway: true })).toBe('done');
      expect(getText()).not.toMatch(/wrote/u);
      expect(photos.exists).toBe(false);
      expect(get().actions.countPutAway()).toBe(0);
    });
  });
});
