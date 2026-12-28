import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { startAnalytics, track } from '../analytics';
import { services } from '../services';
import { useStretch } from '../store/store';

const send = jest.spyOn(services.analytics, 'track');
const enable = jest.spyOn(services.analytics, 'setEnabled');

const setStatistics = (statistics: boolean) => {
  useStretch.getState().actions.setStatistics(statistics);
};

describe('analytics', () => {
  beforeEach(() => {
    setStatistics(true);
  });

  it('sends an event with its properties', () => {
    track('offer_viewed', { trigger: 'recap' });

    expect(send).toHaveBeenCalledWith('offer_viewed', { trigger: 'recap' });
  });

  it('sends nothing once statistics are off', () => {
    setStatistics(false);
    track('recap_viewed', { active_days: 4 });

    expect(send).not.toHaveBeenCalled();
  });

  it('turns the services on and off with the setting', () => {
    setStatistics(false);
    const stop = startAnalytics();

    expect(enable).toHaveBeenLastCalledWith(false);

    setStatistics(true);

    expect(enable).toHaveBeenLastCalledWith(true);

    stop();
    setStatistics(false);

    expect(enable).toHaveBeenCalledTimes(2);
  });
});
