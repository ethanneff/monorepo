import { afterEach, describe, expect, it } from '@jest/globals';
import { configureTheme } from '@shared/components';
import { useStore } from '@shared/store';
import { colors } from '@shared/utils';
import { act, renderHook } from '@testing-library/react-native';
import { useNavigationTheme } from '../useNavigationTheme';

const { setTheme } = useStore.getState().application.actions;

describe('useNavigationTheme', () => {
  afterEach(() => {
    configureTheme({});
    setTheme('light');
  });

  it('uses the default colors for an app with no palette', async () => {
    const { result } = await renderHook(() => useNavigationTheme());
    const { background, border, card, foreground, primary } = colors.light;

    expect(result.current.colors).toStrictEqual({
      background,
      border,
      card,
      notification: primary,
      primary,
      text: foreground,
    });
    expect(result.current.dark).toBe(false);
  });

  it("uses the app's own colors in both themes", async () => {
    configureTheme({
      dark: { background: '#1d1024' },
      light: { background: '#fff6ec' },
    });
    const { result } = await renderHook(() => useNavigationTheme());

    expect(result.current.colors.background).toBe('#fff6ec');

    await act(() => {
      setTheme('dark');
    });

    expect(result.current.colors.background).toBe('#1d1024');
    expect(result.current.dark).toBe(true);
  });
});
