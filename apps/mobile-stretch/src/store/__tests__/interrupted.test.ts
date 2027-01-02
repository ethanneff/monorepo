import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { getReported, secret } from '@shared/storage/testing';
import { makeEntry } from '@/rules/testing';
import { at, makePhone } from '../testing';

const today = '2026-12-28';
const files = ['stretch-1/state', 'stretch-2/state'];

const saveDrafts = (phone: ReturnType<typeof makePhone>, texts: string[]) => {
  const { actions } = phone.open().getState();
  const { id } = actions.openToday(false);

  for (const text of texts) {
    actions.saveDraft(id, { note: text });
  }

  return { actions, id };
};

const getDrafts = (phone: ReturnType<typeof makePhone>): string[] =>
  Object.values(phone.open().getState().drafts).map(({ note = '' }) => note);

describe('a save that is cut short', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: at(today) });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it.each([
    ['nothing', 1],
    ['mixed', 0.01],
    ['mixed', 0.3],
    ['mixed', 0.6],
    ['mixed', 0.9],
  ] as const)('leaves the save before it (%s, %d)', (leaves, share) => {
    const phone = makePhone();
    // Texts of one length can mix into a text that still looks right.
    const { actions, id } = saveDrafts(phone, ['One marker-word', 'Two']);

    actions.saveDraft(id, { note: 'Six marker-word' });
    phone.interrupt(leaves, { share });
    actions.saveDraft(id, { note: 'Ten' });

    expect(getDrafts(phone)).toStrictEqual(['Six marker-word']);
    expect(phone.reports).toHaveLength(1);
    expect(getReported(phone.reports)).not.toContain(secret);
  });

  it('never opens a mix of two saves', () => {
    const phone = makePhone();
    const first = makeEntry('2026-12-01', { id: 'first', note: 'Old 1' });
    const last = makeEntry('2026-12-02', { id: 'last', note: 'Old 2' });
    const store = phone.open();

    const write = (note: string) => {
      store.setState({
        entries: {
          first: { ...first, note: `${note} 1` },
          last: { ...last, note: `${note} 2` },
        },
      });
    };

    write('Old');
    write('Mid');
    phone.interrupt('mixed');
    write('New');

    const { entries } = phone.open().getState();

    expect([entries.first.note, entries.last.note]).toStrictEqual([
      'Mid 1',
      'Mid 2',
    ]);
  });

  it('can happen again and again without losing more', () => {
    const phone = makePhone();
    const { id } = saveDrafts(phone, ['Kept']);

    for (const leaves of ['mixed', 'nothing', 'mixed', 'nothing'] as const) {
      const { actions } = phone.open().getState();

      phone.interrupt(leaves);
      actions.saveDraft(id, { note: 'Lost' });
    }

    expect(getDrafts(phone)).toStrictEqual(['Kept']);

    phone.open().getState().actions.saveDraft(id, { note: 'Saved' });
    phone.reports.length = 0;

    expect(getDrafts(phone)).toStrictEqual(['Saved']);
    expect(phone.reports).toStrictEqual([]);
  });

  it('keeps a copy of what is left before writing over it', () => {
    const phone = makePhone();
    const { actions, id } = saveDrafts(phone, ['Kept']);

    phone.interrupt('mixed');
    actions.saveDraft(id, { note: 'Lost' });

    const torn = files.map((file) => phone.files.get(file));

    phone.open().getState().actions.goToStep('interests');

    expect(torn).toContain(phone.files.get('stretch/stretch-damaged-1'));
  });

  it.each(files)('reports when %s has lost its data', (file) => {
    const phone = makePhone();

    saveDrafts(phone, ['One', 'Two']);
    phone.files.delete(file);

    expect(getDrafts(phone)).toHaveLength(1);
    expect(phone.reports).toHaveLength(1);
  });

  it('reports when both have lost their data', () => {
    const phone = makePhone();

    saveDrafts(phone, ['One', 'Two']);

    for (const file of files) {
      phone.files.delete(file);
    }

    expect(getDrafts(phone)).toStrictEqual([]);
    expect(phone.reports).toHaveLength(1);
  });

  it('opens what it can when both are damaged', () => {
    const phone = makePhone();

    saveDrafts(phone, ['One', 'Two']);

    for (const file of files) {
      phone.files.set(
        file,
        String(phone.files.get(file)).replace(/One|Two/u, 'Odd'),
      );
    }

    expect(getDrafts(phone)).toStrictEqual(['Odd']);
    expect(phone.reports).toHaveLength(1);
  });

  it('reports nothing for a new phone, even when its first save fails', () => {
    const phone = makePhone();

    phone.interrupt('nothing');
    phone.open().getState().actions.goToStep('interests');

    expect(phone.open().getState().onboarding.step).toBe('welcome');
    expect(phone.reports).toStrictEqual([]);
  });

  describe('data from the first format', () => {
    const entry = makeEntry('2026-12-20', { note: 'Kept' });
    const saved = {
      'stretch/stretch': JSON.stringify({
        state: { drafts: { a: 'Mine' }, entries: { [entry.id]: entry } },
        version: 1,
      }),
    };

    it('is moved, and its old text is gone', () => {
      const phone = makePhone(saved);

      phone.open().getState().actions.goToStep('interests');

      expect(phone.files.get('stretch/stretch')).not.toContain('Kept');
      expect(phone.open().getState()).toMatchObject({
        drafts: { a: { note: 'Mine' } },
        entries: { [entry.id]: entry },
        onboarding: { step: 'interests' },
      });
      expect(phone.reports).toStrictEqual([]);
    });

    it.each([
      ['mixed', 0],
      ['mixed', 1],
      ['mixed', 2],
      ['nothing', 0],
      ['nothing', 1],
      ['nothing', 2],
    ] as const)(
      'is still there when moving is cut short (%s, write %d)',
      (leaves, skip) => {
        const phone = makePhone(saved);

        phone.interrupt(leaves, { skip });
        phone.open().getState().actions.goToStep('interests');

        const state = {
          drafts: { a: { note: 'Mine' } },
          entries: { [entry.id]: entry },
        };

        expect(phone.open().getState()).toMatchObject(state);

        phone.open().getState().actions.goToStep('comfort');

        expect(phone.open().getState()).toMatchObject(state);
        expect(phone.files.get('stretch/stretch')).toBe('moved');
      },
    );
  });

  it('leaves no trace of a deleted note', () => {
    const phone = makePhone();
    const { actions, id } = saveDrafts(phone, []);

    actions.finish(id, { note: 'Private' });
    actions.removeEntry(id);

    expect(phone.files.values().toArray().join(' ')).not.toContain('Private');
  });

  it('does not bring data back when one file cannot be cleared', () => {
    const phone = makePhone();
    const { actions } = saveDrafts(phone, ['One', 'Two']);

    phone.failing.add('clearAll');

    expect(actions.removeAll()).toBe('failed');
    expect(getDrafts(phone)).toStrictEqual([]);
    expect(phone.files.values().toArray().join(' ')).not.toMatch(/One|Two/u);
  });
});
