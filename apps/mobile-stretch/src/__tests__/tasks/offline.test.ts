import { afterEach, describe, expect, it } from '@jest/globals';
import { closeApp, endWalk, openApp, sent, startWalk } from '@/testing/app';
import { getPhone, getPhotos, getServer, setStore } from '@/testing/phones';
import { enterCode } from '@/testing/visits';
import {
  choosePhoto,
  openTab,
  readCard,
  see,
  seeNo,
  setOnline,
  setTime,
  tap,
  type,
} from '@/testing/walk';

const NOTE = 'Snow on the pier';

describe('task 7: a full day offline', () => {
  afterEach(endWalk);

  it('does everything a day needs, and backs it up once there is a connection', async () => {
    const phone = startWalk('2026-12-28T20:00');

    await openApp(phone, 'day14');
    await openTab('You');
    await tap(/^Sign in/u);
    await enterCode('ann@example.com');
    await closeApp();
    setStore('offline');
    setTime('2026-12-29T09:00');

    await openApp(phone);

    const first = readCard();

    await tap('Swap it for another');
    seeNo(first);
    see('Done it');
    await tap('Swap again with Oddquest+');
    see('We can’t reach the App Store right now', 'Try again');
    await tap('Stay on the free plan', 'Done it');
    await type('Add a note, if you like', NOTE);
    await choosePhoto();
    await tap(/^4 of 5/u, 'Save this day');
    see('+20 points');

    await openApp(phone);
    see('Today is done', `${NOTE} With a photo.`);
    await openTab('You');
    await tap(/^Account/u);
    see(
      /You’re offline\. Safe on this phone, and waiting to be backed up: \d/u,
    );

    expect(getServer()).not.toContain(NOTE);

    await setOnline(true);
    see('Backed up, Just now');

    expect(getServer()).toContain(NOTE);

    // Photos stay on the phone that took them.
    const second = getPhone();

    await openApp(second);
    await tap('Sign in');
    await enterCode('ann@example.com');
    await tap('Not on this phone');
    see('Today is done', NOTE);

    expect(getPhotos(second)).toStrictEqual([]);
    expect(sent.errors).toStrictEqual([]);
  });
});
