import { jest } from '@jest/globals';

const stop = (): undefined => undefined;

/** What a screen gets from `useAppNavigation` in a test of that screen alone. */
export const fakeNavigation = {
  addListener: jest.fn(() => stop),
  canGoBack: jest.fn(() => true),
  dispatch: jest.fn(),
  getState: jest.fn(() => ({ index: 0, routes: [] })),
  goBack: jest.fn(),
  isFocused: jest.fn(() => true),
  navigate: jest.fn(),
  popToTop: jest.fn(),
  push: jest.fn(),
  replace: jest.fn(),
  reset: jest.fn(),
  setOptions: jest.fn(),
};
