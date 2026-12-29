import { afterEach, describe, expect, it } from '@jest/globals';
import { endWalk, openApp, sent, startWalk } from '@/testing/app';
import { answerBox, openTab, readCard, see, seeNo, tap } from '@/testing/walk';

describe('today, after its memory was deleted', () => {
  afterEach(endWalk);

  it('is open again with the same challenge, on the free plan', async () => {
    await openApp(startWalk('2026-12-28T09:00'), 'day14');

    const challenge = readCard();

    await tap('Done it', /^4 of 5/u, 'Save this day', 'See you tomorrow');
    see('13 days in a row');
    await tap(new RegExp(challenge.slice(0, 20), 'u'));
    await tap('Delete this memory');
    await answerBox('Delete');
    await openTab('Today');
    see('today is open again', challenge, '12 days in a row');
    await tap('Done it', 'Save this day', 'See you tomorrow');
    see('13 days in a row');
    seeNo('today is open again');

    expect(sent.errors).toStrictEqual([]);
  });
});
