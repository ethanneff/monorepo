import { afterEach, describe, expect, it } from '@jest/globals';
import { endWalk, openApp, sent, startWalk, wait } from '@/testing/app';
import { getPhone, getPhotos, getSaved, getServer } from '@/testing/phones';
import { enterCode } from '@/testing/visits';
import {
  answerBox,
  choosePhoto,
  getSent,
  openTab,
  readBox,
  see,
  tap,
  type,
} from '@/testing/walk';

const EMAIL = 'ann@example.com';
const NOTE = 'Snow on the pier';

describe('task 8: delete the account', () => {
  afterEach(endWalk);

  it('asks first, then leaves nothing on the phone or the server', async () => {
    const phone = startWalk('2026-12-28T09:00');
    const find = () => ({
      hasPhotos: getPhotos(phone).length > 0,
      phone: [EMAIL, NOTE].some((words) => getSaved(phone).includes(words)),
      server: getServer().includes(NOTE),
    });

    await openApp(phone, 'day14');
    await openTab('You');
    await tap('Usage statistics', /^Sign in/u);
    await enterCode(EMAIL);
    await openApp(phone);
    await tap('Done it');
    await type('Add a note, if you like', NOTE);
    await choosePhoto();
    await tap('Save this day', 'See you tomorrow');
    await wait(10_000);
    await openTab('You');
    await tap('Delete account');
    see('Export first');
    await tap('Delete my account');
    await answerBox('Keep it');

    expect(find()).toStrictEqual({
      hasPhotos: true,
      phone: true,
      server: true,
    });

    await tap('Delete my account');
    await answerBox('Delete');
    see('Get started');

    expect(readBox()).toBe(
      'Everything is deleted\nNothing of yours is left on this phone or in your account. We asked Google, PostHog, and RevenueCat to delete what they hold under it, which can take about two months.\nOK',
    );
    expect(find()).toStrictEqual({
      hasPhotos: false,
      phone: false,
      server: false,
    });

    await openApp(phone);
    see('Get started');
    await openApp(getPhone());
    await tap('Sign in');
    await enterCode(EMAIL);
    see('Nothing is saved in this account yet.');

    expect(getSent()).not.toContain(NOTE);
    expect(sent.errors).toStrictEqual([]);
  });
});
