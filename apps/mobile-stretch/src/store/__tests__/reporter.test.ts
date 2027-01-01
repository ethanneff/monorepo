import { describe, expect, it } from '@jest/globals';
import { report, sendReportsTo } from '../reporter';

describe('sendReportsTo', () => {
  it('sends what was waiting once, then everything as it comes', () => {
    expect.assertions(2);

    const early = new Error('early');
    const late = new Error('late');
    const sent: Error[] = [];

    report(early);
    sendReportsTo((error) => {
      sent.push(error);
    });

    expect(sent).toStrictEqual([early]);

    report(late);

    expect(sent).toStrictEqual([early, late]);
  });
});
