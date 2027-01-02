import { describe, expect, it } from '@jest/globals';
import { isFields, isText } from '../checks';
import { createStorage } from '../storage';
import { getReported, makeDisks, secret } from '../testing';

const files = ['diary-1/state', 'diary-2/state'];

const makeApp = (saved?: Record<string, string>) => {
  const disks = makeDisks(saved);

  return {
    ...disks,
    start: () => {
      type State = { note: string; version: number };
      const storage = createStorage<State>({
        appName: 'Diary',
        name: 'diary',
        open: ({ state, version }) => {
          const isDamaged = !isFields(state) || !isText(state.note);

          return {
            isDamaged,
            state: { note: isDamaged ? '' : String(state.note), version },
          };
        },
        openDisk: disks.open(),
        report: disks.report,
      });
      const opened = storage.getItem('diary') as null | { state: State };

      return {
        note: opened?.state.note,
        storage,
        write: (note: string) => {
          storage.setItem('diary', { state: { note, version: 1 } });
        },
      };
    },
  };
};

describe('createStorage', () => {
  it('opens nothing on a new phone, and what was saved after that', () => {
    expect.assertions(4);

    const app = makeApp();
    const { note, storage, write } = app.start();

    expect(note).toBeUndefined();

    write('One');
    write('Two');

    expect(storage.isSaved()).toBe(true);
    expect(app.start().note).toBe('Two');
    expect(app.reports).toStrictEqual([]);
  });

  // People's phones hold this text. An app that can't read it loses their data.
  it('keeps the text and the files that phones already have', () => {
    expect.assertions(2);

    const text =
      '804578340 {"state":{"note":"One","version":1},"turn":1,"version":1}';
    const app = makeApp();

    app.start().write('One');

    expect(app.files.get('diary-1/state')).toBe(text);
    expect(
      makeApp({ 'diary-1/state': text, 'diary/diary': 'moved' }).start().note,
    ).toBe('One');
  });

  it.each(['mixed', 'nothing'] as const)(
    'opens the save before one that was cut short (%s)',
    (leaves) => {
      expect.assertions(3);

      const app = makeApp();
      const { write } = app.start();

      write('One');
      write(secret);
      app.interrupt(leaves);
      write('Three');

      const { note, storage } = app.start();

      expect(note).toBe(secret);
      expect(storage.isComplete()).toBe(false);
      expect(app.reports.map(({ message }) => message)).toStrictEqual([
        'A save in Diary was cut short or lost',
      ]);
    },
  );

  it('keeps damaged text, and never repeats it in a report', () => {
    expect.assertions(4);

    const text = `{"state":{"note":"${secret}"`;
    const app = makeApp({ 'diary/diary': text });
    const { note, write } = app.start();

    expect(note).toBe('');

    write('New');

    expect(app.files.get('diary/diary-damaged-1')).toBe(text);
    expect(app.reports.map(({ message }) => message)).toStrictEqual([
      'Some of the saved data in Diary was damaged',
    ]);
    expect(getReported(app.reports)).not.toContain(secret);
  });

  it('writes over all of a longer text, also after a restart', () => {
    expect.assertions(2);

    const app = makeApp();
    const getSizes = () =>
      files.map((path) => new TextEncoder().encode(app.files.get(path)).length);
    const { write } = app.start();

    write('夕焼け🌅'.repeat(50));
    write('夕焼け🌅'.repeat(50));

    const sizes = getSizes();
    const again = app.start();

    again.write('Short');
    again.write('Short');

    expect(getSizes()).toStrictEqual(sizes);
    expect(app.start().note).toBe('Short');
  });

  it('reports a failed save once, until a save works again', () => {
    expect.assertions(4);

    const app = makeApp();
    const { storage, write } = app.start();

    app.failing.add('set');
    write('One');
    write('Two');

    expect(storage.isSaved()).toBe(false);
    expect(app.reports.map(({ message }) => message)).toStrictEqual([
      'Diary could not save its data',
    ]);

    app.failing.clear();
    write('Three');

    expect(storage.isSaved()).toBe(true);
    expect(app.start().note).toBe('Three');
  });

  it('says so when a file could not be cleared, and opens none of it', () => {
    expect.assertions(3);

    const app = makeApp();
    const { storage, write } = app.start();

    write('One');
    app.failing.add('clearAll');

    expect(() => {
      storage.removeItem('diary');
    }).toThrow('Diary could not clear its files');

    app.failing.clear();
    storage.removeItem('diary');

    expect(app.files.size).toBe(0);
    expect(app.start().note).toBeUndefined();
  });
});
