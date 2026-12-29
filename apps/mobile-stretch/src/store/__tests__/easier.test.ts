import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { challenges } from '@/challenges/library';
import { type Ability, type Challenge } from '@/challenges/types';
import { needsEasier } from '@/challenges/version';
import { makeEntry } from '@/rules/testing';
import { getEntryText, isEasier } from '../entries';
import { at, makePhone } from '../testing';

jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));

const today = '2026-12-28';

const find = (matches: (challenge: Challenge) => boolean): Challenge => {
  const found = challenges.find((challenge) => matches(challenge));

  if (!found) throw new Error('There is no such challenge');

  return found;
};

const hard: Ability[] = ['hearing', 'moving', 'seeing', 'standing'];

/** A deaf person can do the first version, though there is an easier one. */
const isSilent = (challenge: Challenge): boolean =>
  hasEasier(challenge) && !needsEasier(challenge, ['hearing']);

const hasEasier = (challenge: Challenge): boolean =>
  challenge.easier !== undefined && needsEasier(challenge, hard);

describe('the easier version', () => {
  let phone = makePhone();
  let store = phone.open();

  const get = () => store.getState();

  const makeEasier = (abilities = hard) => {
    get().actions.setChoices({ ...get().choices, hard: abilities });
  };

  const start = (challenge = find(hasEasier)) => {
    const { id } = challenge;

    store.setState({
      entries: {
        a: makeEntry(today, { challengeId: id, id: 'a', status: 'active' }),
      },
    });

    return challenge;
  };

  beforeEach(() => {
    jest.useFakeTimers({ now: at(today) });
    phone = makePhone();
    store = phone.open();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('is saved with the day once someone chose it', () => {
    const { easier, text } = start();
    const { actions } = get();

    expect(getEntryText(get().entries.a)).toBe(text);

    actions.setEasier('a', true);
    store = phone.open();

    expect(getEntryText(get().entries.a)).toBe(easier?.text);

    actions.finish('a', {});

    expect(get().entries.a.easier).toBe(true);
    expect(getEntryText(get().entries.a)).toBe(easier?.text);
  });

  it('comes first for someone who finds the first one hard, unless they chose', () => {
    const { easier } = start();
    const { actions } = get();

    makeEasier();

    expect(getEntryText(get().entries.a, get().choices.hard)).toBe(
      easier?.text,
    );

    actions.setEasier('a', false);

    expect(isEasier(get().entries.a, hard)).toBe(false);

    actions.finish('a', {});

    expect(isEasier(get().entries.a, hard)).toBe(false);
  });

  it('waits behind the first one, which asks for nothing that is hard', () => {
    const { text } = start(find(isSilent));

    makeEasier(['hearing']);

    expect(getEntryText(get().entries.a, get().choices.hard)).toBe(text);

    get().actions.finish('a', {});

    expect(get().entries.a.easier).toBeUndefined();
  });

  it('is what someone who needs it did, without another tap', () => {
    start();
    makeEasier();
    get().actions.finish('a', {});

    expect(get().entries.a.easier).toBe(true);
  });

  it('does not change what was done before it was needed', () => {
    const { text } = start();

    get().actions.finish('a', {});
    makeEasier();

    expect(getEntryText(get().entries.a, hard)).toBe(text);
  });

  it('is never said of a challenge without one', () => {
    const { text } = start(find(({ easier }) => easier === undefined));

    makeEasier();
    get().actions.finish('a', {});

    expect(get().entries.a.easier).toBeUndefined();
    expect(getEntryText(get().entries.a, hard)).toBe(text);
  });
});
