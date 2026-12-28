import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { File } from 'expo-file-system';
import { makeEntry } from '@/rules/testing';
import { getPhotoUri } from '@/store/photos';
import { useStretch } from '@/store/store';
import { at, clearPhotos } from '@/store/testing';
import { clearExport, writeExport } from '../writeExport';

const note = 'Rain & <b>thunder</b> "loud"';

const read = (folder: string, name: string) =>
  new File(`${folder}/${name}`).textSync();

describe('the export', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: at('2026-12-28') });
    clearPhotos();
    useStretch.getState().actions.removeAll();
    useStretch.setState({
      drafts: { b: 'Half a thought' },
      entries: {
        a: makeEntry('2026-12-27', {
          challengeId: 'mindful-001',
          finishedAt: at('2026-12-27'),
          id: 'a',
          longer: 5,
          note,
          photo: 'a.png',
        }),
        b: makeEntry('2026-12-28', {
          challengeId: 'mindful-002',
          id: 'b',
          status: 'active',
        }),
        c: makeEntry('2026-12-26', { deletedAt: 1, id: 'c' }),
      },
      lapse: 'price',
      owner: 'ann',
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('holds everything the person made, in data another app can read', () => {
    const folder = writeExport();
    const data = JSON.parse(read(folder, 'stretch.json')) as {
      days: { note?: string }[];
    };

    expect(data).toMatchObject({
      choices: { comfort: 1 },
      days: [
        { day: '2026-12-28', draft: 'Half a thought', finished: false },
        {
          category: 'mindful',
          day: '2026-12-27',
          feltLonger: 5,
          finished: true,
          note,
        },
      ],
      whyYouLeftStretchPlus: 'price',
    });
    expect(data.days).toHaveLength(2);
    // Whose account it is, and what was deleted, are not theirs to carry.
    expect(read(folder, 'stretch.json')).not.toContain('ann');
  });

  it('makes a page to read, with what they wrote kept as text', () => {
    const page = read(writeExport(), 'stretch.html');

    expect(page).toContain('Sunday, December 27, 2026');
    expect(page).toContain(
      'Rain &amp; &lt;b&gt;thunder&lt;/b&gt; &quot;loud&quot;',
    );
    expect(page).not.toContain('<b>thunder');
    expect(page).toContain('Half a thought');
  });

  it('adds the photos, and leaves out one that is gone', () => {
    expect(read(writeExport(), 'stretch.html')).not.toContain('<img');

    new File(getPhotoUri('a.png')).writeSync('picture');

    const folder = writeExport();

    expect(read(folder, 'photos/a.png')).toBe('picture');
    expect(read(folder, 'stretch.html')).toContain('src="photos/a.png"');
  });

  it('is gone from the phone afterwards', () => {
    const folder = writeExport();

    clearExport();

    expect(new File(`${folder}/stretch.json`).exists).toBe(false);
  });
});
