import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { track } from '../../analytics';
import { syncNow } from '../../data/sync';
import { services } from '../../services';
import { useStretch } from '../../store/store';
import { finishEntry } from '../finishEntry';

jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));
jest.mock('../../analytics', () => ({ track: jest.fn() }));
jest.mock('../../data/sync', () => ({
  syncNow: jest.fn(() => Promise.resolve()),
}));

const open = () => useStretch.getState().actions.openToday(false).id;

describe('finishEntry', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useStretch.getState().actions.removeAll();
  });

  it('counts a day once after two quick taps', () => {
    const id = open();

    expect(finishEntry(id, { longer: 4, note: '' })).toBe('done');
    expect(finishEntry(id, { longer: 4, note: '' })).toBe('again');
    expect(track).toHaveBeenCalledTimes(2);
    expect(syncNow).toHaveBeenCalledTimes(1);
  });

  it('counts an answer that is only in the draft', () => {
    const id = open();

    useStretch.getState().actions.saveDraft(id, { longer: 4 });
    finishEntry(id);

    expect(track).toHaveBeenCalledWith(
      'reflection_answered',
      expect.anything(),
    );
  });

  it('counts no answer when none was given, and never the note', () => {
    finishEntry(open(), { note: 'marker-word' });

    expect(track).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(jest.mocked(track).mock.calls)).not.toContain(
      'marker-word',
    );
  });

  it('is done even when the sync fails, and reports why', async () => {
    const capture = jest.spyOn(services.errors, 'capture');
    const error = new Error('No network');

    jest.mocked(syncNow).mockRejectedValueOnce(error);

    expect(finishEntry(open(), { note: '' })).toBe('done');

    await Promise.resolve();
    await Promise.resolve();

    expect(capture).toHaveBeenCalledWith(error);
  });

  it('counts nothing for a challenge that is gone', () => {
    expect(finishEntry('gone', { note: '' })).toBe('missing');
    expect(track).not.toHaveBeenCalled();
  });
});
