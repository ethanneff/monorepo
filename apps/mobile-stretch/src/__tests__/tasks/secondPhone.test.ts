import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { endWalk, openApp, sent, startWalk, wait } from '@/testing/app';
import { getPhone } from '@/testing/phones';
import { answerQuestions, enterCode } from '@/testing/visits';
import { openTab, see, seeNo, tap, type } from '@/testing/walk';

const ANN = 'ann@example.com';
const BO = 'bo@example.com';
const NOTE = 'Snow on the pier';
const NEWER = 'Snow on the pier, and a seal';
const OTHER = 'Lemon cake at Ida’s';

// It walks two phones for days, which takes long on a busy computer.
jest.setTimeout(60_000);

const signInAgain = async (email: string) => {
  await tap('Sign in');
  await enterCode(email);
};

const signOut = async () => {
  await openTab('You');
  await tap(/^Account, /u, 'Sign out');
  see('Keep them on this phone');
  await tap('Sign out');
};

const finishToday = async (note: string) => {
  await tap('Done it');
  await type('Add a note, if you like', note);
  await tap('Save this day', 'See you tomorrow');
  await wait(10_000);
};

describe('task 6: sign in on a second phone', () => {
  afterEach(endWalk);

  it('brings the days along, and keeps two people on one phone apart', async () => {
    const first = startWalk('2026-12-28T09:00');
    const second = getPhone();

    await openApp(first, 'day14');
    await openTab('You');
    await tap(/^Sign in/u);
    await enterCode(ANN);
    see('Backed up, Just now');
    await openApp(first);
    await finishToday(NOTE);

    await openApp(second);
    await signInAgain(ANN);
    see('Your days are back');
    await tap('Remind me at 9:00 AM');
    see('Today is done', '13 days in a row', NOTE);
    await tap(new RegExp(NOTE, 'u'), 'Edit note');
    await type('Your note', NEWER);
    await tap('Save note');
    await wait(10_000);
    await openApp(first);
    see(NEWER);

    // Ann lends the second phone to Bo.
    await openApp(second);
    await signOut();
    see('Get started');
    await signInAgain(BO);
    see('Nothing is saved in this account yet.');
    await tap('Let’s start');
    see('What are you in the mood for?');
    await answerQuestions();
    await tap('Stay on the free plan');
    await finishToday(OTHER);
    await openApp(second);
    await openTab('Memories');
    see(OTHER);
    seeNo(NOTE);

    await signOut();
    await signInAgain(ANN);
    await openTab('Memories');
    see(NEWER);
    seeNo(OTHER);
    await openApp(first);
    await openTab('Memories');
    see(NEWER);
    seeNo(OTHER);

    expect(sent.errors).toStrictEqual([]);
  });
});
