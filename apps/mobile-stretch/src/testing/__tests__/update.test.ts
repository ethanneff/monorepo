import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { askStandInUpdate, setStandInUpdate } from '../update';

describe('the made-up server’s update', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('is over the next time someone comes back', () => {
    jest.useFakeTimers();

    expect(askStandInUpdate()).toBeUndefined();

    setStandInUpdate('required');

    expect(askStandInUpdate()?.status).toBe('required');
    expect(askStandInUpdate()?.status).toBe('required');

    jest.advanceTimersByTime(3000);

    expect(askStandInUpdate()).toBeUndefined();
    expect(askStandInUpdate()).toBeUndefined();
  });
});
