import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { endWalk, openApp, sent, startWalk, wait } from '@/testing/app';
import { getPhone, getSaved, getServer, setStore } from '@/testing/phones';
import { enterCode } from '@/testing/visits';
import {
  comeBackAt,
  openTab,
  see,
  seeNo,
  setOnline,
  setTime,
  tap,
  type,
} from '@/testing/walk';

const ANN = 'ann@example.com';
const NOTE = 'Snow on the pier';

const noop = () => undefined;

/** Two phones of one person, on the morning of the same open challenge. */
const getTwoPhones = async () => {
  const here = startWalk('2026-12-28T08:00');
  const there = getPhone();

  await openApp(here, 'day14');
  await openTab('You');
  await tap(/^Sign in/u);
  await enterCode(ANN);
  await openApp(here);
  await openApp(there);
  await tap('I already have an account');
  await enterCode(ANN);
  see('Done it');

  return { here, there };
};

const finish = async () => {
  await tap('Done it');
  await type('Add a note, if you like', NOTE);
  await tap(/^4 of 5/u, 'Save this day', 'See you tomorrow');
  await wait(10_000);
};

describe('one day on two phones', () => {
  afterEach(endWalk);

  it('keeps what was finished when the other phone swaps it later', async () => {
    const { here, there } = await getTwoPhones();

    setTime('2026-12-28T09:00');
    await openApp(there);
    await finish();

    setTime('2026-12-28T09:30');
    setStore('offline');
    await openApp(here);
    await tap('Swap it for another');
    await setOnline(true);
    await wait(10_000);

    see('Today is done', NOTE);

    expect(getServer()).toContain(NOTE);

    setTime('2026-12-28T10:00');
    await openApp(there);
    await wait(10_000);

    see('Today is done', NOTE);

    expect(getSaved(there)).toContain(NOTE);
  });

  it('saves what is written here about a day finished there', async () => {
    const { here, there } = await getTwoPhones();

    setTime('2026-12-28T09:00');
    await openApp(there);
    await finish();

    setTime('2026-12-28T09:30');
    setStore('offline');
    await openApp(here);
    await tap('Done it');
    await setOnline(true);
    await wait(10_000);
    await type('Add a note, if you like', 'A seal too');

    expect(getSaved(here)).toContain('A seal too');

    await tap('Save this day');
    seeNo('Save this day');
    await wait(10_000);
    await openApp(there);
    await wait(10_000);
    await openTab('Memories');
    await tap(new RegExp(NOTE, 'u'));
    see(`${NOTE}\n\nA seal too`);

    expect(sent.errors).toStrictEqual([]);
  });
});

describe('a server that never answers', () => {
  afterEach(endWalk);

  it('holds the backup up for no longer than one request', async () => {
    const phone = startWalk('2026-12-28T08:00');

    await openApp(phone, 'day14');
    await openTab('You');
    await tap(/^Sign in/u);
    await enterCode(ANN);
    await openApp(phone);

    const hang = jest
      .spyOn(globalThis, 'fetch')
      .mockReturnValue(new Promise(noop));

    await comeBackAt('2026-12-28T09:00');
    hang.mockRestore();

    await finish();

    expect(getServer()).not.toContain(NOTE);

    await wait(60_000);

    expect(getServer()).toContain(NOTE);
  });
});
