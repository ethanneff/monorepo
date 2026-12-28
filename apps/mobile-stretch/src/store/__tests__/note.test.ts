import { describe, expect, it } from '@jest/globals';
import { makeEntry } from '@/rules/testing';
import { makePhone } from '../testing';

const open = () => {
  const phone = makePhone();
  const store = phone.open();
  const { saveNote } = store.getState().actions;

  store.setState({
    drafts: { a: { note: 'New words' } },
    entries: {
      a: makeEntry('2026-12-20', { id: 'a', note: 'Old words', updatedAt: 5 }),
    },
  });

  return { phone, saveNote, store };
};

describe('the note of a memory', () => {
  it('is changed, and counts as the newest change', () => {
    const { phone, saveNote, store } = open();

    expect(saveNote('a', 'New words')).toBe('done');
    expect(store.getState().entries.a).toMatchObject({
      note: 'New words',
      status: 'done',
    });
    expect(store.getState().entries.a.updatedAt).toBeGreaterThan(5);
    expect(store.getState().drafts).toStrictEqual({});
    expect(phone.files.values().toArray().join(' ')).not.toContain('Old words');
  });

  it('is empty when only spaces are left, so no older one comes back', () => {
    const { saveNote, store } = open();

    saveNote('a', ' \n ');

    expect(store.getState().entries.a.note).toBe('');
  });

  it('stays as it was when the phone can not save, with the new words kept', () => {
    const { phone, saveNote, store } = open();
    const before = store.getState().entries.a;

    phone.failing.add('set');

    expect(saveNote('a', 'New words')).toBe('notSaved');
    expect(store.getState().entries.a).toStrictEqual(before);
    expect(store.getState().drafts).toStrictEqual({
      a: { note: 'New words' },
    });

    phone.failing.clear();

    expect(saveNote('a', 'New words')).toBe('done');
    expect(phone.open().getState().entries.a.note).toBe('New words');
  });

  it('is left alone once the memory is deleted', () => {
    const { saveNote, store } = open();

    store.getState().actions.removeEntry('a');

    expect(saveNote('a', 'Too late')).toBe('missing');
    expect(store.getState().entries.a.note).toBeUndefined();
  });
});
