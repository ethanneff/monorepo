import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { askStandInAge, setStandInAge } from '../age';

describe('the made-up store’s age', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('keeps someone out until they check again', () => {
    jest.useFakeTimers();

    expect(askStandInAge()).toBeUndefined();

    setStandInAge('minor');

    expect(askStandInAge()).toBe('minor');
    expect(askStandInAge()).toBe('minor');

    jest.advanceTimersByTime(3000);

    expect(askStandInAge()).toBe('adult');
    expect(askStandInAge()).toBeUndefined();
  });
});
