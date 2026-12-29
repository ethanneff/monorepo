import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { at, makePhone } from '../testing';

const files = ['stretch-1/state', 'stretch-2/state'];

describe('words that someone deleted', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: at('2026-12-28') });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  // A shorter text leaves the end of the longer one in the phone's file.
  it('are written over in both files, whatever their letters take', () => {
    const phone = makePhone();
    const { actions } = phone.open().getState();
    const { id } = actions.openToday(false);
    const getSizes = () =>
      files.map((path) => Buffer.byteLength(String(phone.files.get(path))));

    actions.finish(id, { note: '夕焼け🌅'.repeat(50) });
    actions.goToStep('interests');

    const sizes = getSizes();

    // A restart must not forget how long the text was.
    phone.open().getState().actions.removeEntry(id);

    expect(getSizes()).toStrictEqual(sizes);
    expect(phone.open().getState().entries[id].deletedAt).toBeDefined();
    expect(phone.reports).toStrictEqual([]);
  });
});
