import { afterEach, describe, expect, it } from '@jest/globals';
import { useStore } from '@shared/store';
import { colors } from '@shared/utils';
import { act, renderHook } from '@testing-library/react-native';
import { configureTheme } from '../configureTheme';
import { useTheme } from '../useTheme';

const { setTheme } = useStore.getState().application.actions;

describe('configureTheme', () => {
  afterEach(() => {
    configureTheme({});
    setTheme('light');
  });

  it('keeps the default colors for an app that never calls it', async () => {
    const { result } = await renderHook(() => useTheme());

    expect(result.current.colors).toStrictEqual(colors.light);
  });

  it('replaces only the configured colors in both themes', async () => {
    configureTheme({
      dark: { background: '#111111' },
      light: { background: '#eeeeee' },
    });
    const { result } = await renderHook(() => useTheme());

    expect(result.current.colors).toStrictEqual({
      ...colors.light,
      background: '#eeeeee',
    });

    await act(() => {
      setTheme('dark');
    });

    expect(result.current.colors).toStrictEqual({
      ...colors.dark,
      background: '#111111',
    });
  });
});
