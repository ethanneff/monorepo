import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { File } from 'expo-file-system';
import { challenges } from '@/challenges/library';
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
      drafts: { b: { longer: 2, note: 'Half a thought' } },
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
    const data = JSON.parse(read(folder, 'oddquest.json')) as {
      days: { note?: string }[];
    };

    expect(data).toMatchObject({
      choices: { comfort: 1 },
      days: [
        {
          day: '2026-12-28',
          draft: 'Half a thought',
          feltLonger: 2,
          finished: false,
        },
        {
          category: 'mindful',
          day: '2026-12-27',
          feltLonger: 5,
          finished: true,
          note,
        },
      ],
      totals: {
        daysInAll: 1,
        daysInARow: 1,
        level: 1,
        mostDaysInARow: 1,
        points: 20,
        pointsByKind: { creative: 0, mindful: 20 },
      },
      whyYouLeftStretchPlus: 'price',
    });
    expect(data.days).toHaveLength(2);
    // Whose account it is, and what was deleted, are not theirs to carry.
    expect(read(folder, 'oddquest.json')).not.toContain('ann');
  });

  it('makes a page to read, with what they wrote kept as text', () => {
    const page = read(writeExport(), 'oddquest.html');

    expect(page).toContain('Sunday, December 27, 2026');
    expect(page).toContain(
      'Rain &amp; &lt;b&gt;thunder&lt;/b&gt; &quot;loud&quot;',
    );
    expect(page).not.toContain('<b>thunder');
    expect(page).toContain('Half a thought');
  });

  it('says on the page how far someone has come', () => {
    const page = read(writeExport(), 'oddquest.html');

    expect(page).toContain('Level 1, with 20 points. 1 day in all');
    expect(page).toContain('Mindful: 20 points');
  });

  it('holds the version of a challenge that someone did', () => {
    const challenge = challenges.find(({ easier }) => easier !== undefined);

    useStretch.setState({
      entries: {
        a: makeEntry('2026-12-27', {
          challengeId: challenge?.id,
          easier: true,
          id: 'a',
        }),
      },
    });

    const data = JSON.parse(read(writeExport(), 'oddquest.json')) as {
      days: { challenge: string }[];
    };

    expect(data.days[0].challenge).toBe(challenge?.easier?.text);
  });

  it('adds the photos, and leaves out one that is gone', () => {
    expect(read(writeExport(), 'oddquest.html')).not.toContain('<img');

    new File(getPhotoUri('a.png')).writeSync('picture');

    const folder = writeExport();

    expect(read(folder, 'photos/a.png')).toBe('picture');
    expect(read(folder, 'oddquest.html')).toContain('src="photos/a.png"');
  });

  it('links to a photo that few browsers show, instead of a broken picture', () => {
    useStretch.setState((state) => {
      state.entries.a.photo = 'a.heic';
    });
    new File(getPhotoUri('a.heic')).writeSync('picture');

    const page = read(writeExport(), 'oddquest.html');

    expect(page).toContain('<a href="photos/a.heic">Your photo from');
    expect(page).not.toContain('<img');
  });

  it('is gone from the phone afterwards', () => {
    const folder = writeExport();

    clearExport();

    expect(new File(`${folder}/oddquest.json`).exists).toBe(false);
  });
});
