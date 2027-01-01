import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const mockPhone: { saved: null | string; scheme: 'dark' | 'light' } = {
  saved: null,
  scheme: 'light',
};
const mockListeners = new Set<() => void>();

jest.mock('../storage', () => ({
  zustandStorage: {
    getItem: () => mockPhone.saved,
    removeItem: () => undefined,
    setItem: (_name: string, value: string) => {
      mockPhone.saved = value;
    },
  },
}));

jest.mock('react-native/Libraries/Utilities/Appearance', () => ({
  addChangeListener: (listener: () => void) => {
    mockListeners.add(listener);
    return { remove: () => mockListeners.delete(listener) };
  },
  getColorScheme: () => mockPhone.scheme,
}));

const changePhone = (scheme: 'dark' | 'light') => {
  mockPhone.scheme = scheme;
  for (const listener of mockListeners) listener();
};

const launch = () => {
  mockListeners.clear();
  jest.resetModules();
  const { useStore } = require('../useStore') as typeof import('../useStore');
  const getApplication = () => useStore.getState().application;
  return { actions: getApplication().actions, getApplication };
};

describe('themePreference', () => {
  beforeEach(() => {
    mockPhone.saved = null;
    mockPhone.scheme = 'light';
  });

  it('starts light so apps that never set it stay the same', () => {
    mockPhone.scheme = 'dark';
    const { getApplication } = launch();

    expect(getApplication()).toMatchObject({
      theme: 'light',
      themePreference: 'light',
    });
  });

  it('follows the phone and changes with it', () => {
    mockPhone.scheme = 'dark';
    const { actions, getApplication } = launch();
    actions.setThemePreference('system');

    expect(getApplication()).toMatchObject({
      theme: 'dark',
      themePreference: 'system',
    });

    changePhone('light');

    expect(getApplication()).toMatchObject({
      theme: 'light',
      themePreference: 'system',
    });
  });

  it('ignores the phone once the person picks a theme', () => {
    const { actions, getApplication } = launch();
    actions.setThemePreference('system');
    actions.setThemePreference('light');
    changePhone('dark');

    expect(getApplication().theme).toBe('light');
  });

  it('treats setting or toggling the theme as the choice', () => {
    const { actions, getApplication } = launch();
    actions.setThemePreference('system');
    actions.setTheme('dark');

    expect(getApplication().themePreference).toBe('dark');

    actions.toggleTheme();

    expect(getApplication()).toMatchObject({
      theme: 'light',
      themePreference: 'light',
    });
  });

  it('catches up when the phone changed while the app was closed', () => {
    launch().actions.setThemePreference('system');
    mockPhone.scheme = 'dark';
    const { getApplication } = launch();

    expect(getApplication()).toMatchObject({
      theme: 'dark',
      themePreference: 'system',
    });
  });

  it('keeps the theme saved before preferences existed', () => {
    mockPhone.saved = JSON.stringify({
      state: {
        application: { appOpenCount: 3, theme: 'dark' },
        auth: { user: null },
      },
      version: 1,
    });
    const { getApplication } = launch();

    expect(getApplication()).toMatchObject({
      appOpenCount: 3,
      theme: 'dark',
      themePreference: 'dark',
    });
  });
});
