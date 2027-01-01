import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { selectExtras } from '../selectors';
import { at, makePhone } from '../testing';

jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));

const today = '2026-12-28';

describe('putBack', () => {
  let store = makePhone().open();

  const getExtras = () => selectExtras(store.getState(), today);
  const getId = () => getExtras().at(0)?.id ?? '';

  beforeEach(() => {
    jest.useFakeTimers({ now: at(today) });
    store = makePhone().open();
    store.getState().actions.startExtra('mindful-001', true);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('frees its place, and leaves the swaps of the day alone', () => {
    const { actions } = store.getState();

    actions.startExtra('mindful-002', true);
    actions.startExtra('mindful-003', true);

    expect(actions.putBack(getId())).toBe('done');
    expect(getExtras()).toHaveLength(2);
    expect(actions.startExtra('mindful-004', true)).toBe('done');
    expect(
      Object.values(store.getState().entries).filter(
        ({ status }) => status === 'swapped',
      ),
    ).toHaveLength(0);
  });

  it('keeps what was written until someone says to drop it', () => {
    const { actions } = store.getState();
    const id = getId();

    actions.saveDraft(id, { note: 'Half a' });

    expect(actions.putBack(id)).toBe('hasDraft');
    expect(actions.putBack(id, { discardDraft: true })).toBe('done');
    expect(store.getState().drafts).toStrictEqual({});
  });

  it('leaves a finished one, and the challenge of the day', () => {
    const { actions } = store.getState();
    const id = getId();

    actions.finish(id, {});

    expect(actions.putBack(id)).toBe('missing');
    expect(actions.putBack(actions.openToday(true).id)).toBe('missing');
    expect(getExtras()).toHaveLength(1);
  });
});
