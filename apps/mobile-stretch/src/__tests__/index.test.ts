import { describe, expect, it, jest } from '@jest/globals';
import { Appearance } from 'react-native';
import { services } from '../services';

jest.mock('@expo/metro-runtime', () => ({}));
jest.mock('../App', () => ({ App: () => null }));
jest.mock('expo', () => ({ registerRootComponent: jest.fn() }));

describe('index', () => {
  it('keeps the services from counting before they start', () => {
    const enable = jest.spyOn(services.analytics, 'setEnabled');
    const start = jest.spyOn(services, 'start');

    jest.spyOn(Appearance, 'getColorScheme').mockReturnValue('light');
    jest.requireActual('../../index');

    expect(enable).toHaveBeenCalledWith(false);
    expect(enable.mock.invocationCallOrder[0]).toBeLessThan(
      start.mock.invocationCallOrder[0],
    );
  });
});
