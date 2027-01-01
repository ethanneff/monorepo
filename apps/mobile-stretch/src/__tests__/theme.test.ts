import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { useStore } from '@shared/store';
import { type ColorName, type Theme } from '@shared/utils';
import { Appearance } from 'react-native';
import app from '../../app.json';
import {
  followPhoneOnFirstLaunch,
  fonts,
  gradientForeground,
  gradients,
  palette,
} from '../theme';

const themes: Theme[] = ['dark', 'light'];

const surfaces: ColorName[] = [
  'accent',
  'background',
  'card',
  'muted',
  'popover',
  'secondary',
];

const textColors: ColorName[] = [
  'accentForeground',
  'cardForeground',
  'destructive',
  'foreground',
  'mutedForeground',
  'popoverForeground',
  'primary',
  'secondaryForeground',
];

const pairs: [ColorName, ColorName][] = [
  ...surfaces.flatMap((surface) =>
    textColors.map((text): [ColorName, ColorName] => [text, surface]),
  ),
  ['primaryForeground', 'primary'],
  ['primaryForeground', 'destructive'],
];

const charts: ColorName[] = ['chart1', 'chart2', 'chart3', 'chart4', 'chart5'];

const getLuminance = (hex: string) => {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((start) => {
    const channel = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

const getApplication = () => useStore.getState().application;

/** The WCAG contrast ratio of two `#rrggbb` colors. */
const getContrast = (first = '', second = '') => {
  const [dark = 0, light = 0] = [
    getLuminance(first),
    getLuminance(second),
  ].sort((a, b) => a - b);
  return (light + 0.05) / (dark + 0.05);
};

describe('palette', () => {
  it('measures contrast as WCAG does', () => {
    expect(getContrast('#000000', '#ffffff')).toBeCloseTo(21);
    expect(getContrast('#777777', '#ffffff')).toBeCloseTo(4.48);
  });

  describe.each(themes)('%s', (theme) => {
    const colors: Partial<Record<ColorName, string>> = palette[theme];

    it.each(pairs)('%s reads on %s', (text, surface) => {
      expect(getContrast(colors[text], colors[surface])).toBeGreaterThanOrEqual(
        4.5,
      );
    });

    it.each(['background', 'card'] as const)(
      'the edge of a control stands out on %s',
      (surface) => {
        expect(
          getContrast(colors.input, colors[surface]),
        ).toBeGreaterThanOrEqual(3);
      },
    );

    it.each(charts)('%s stands out on a card', (chart) => {
      expect(getContrast(colors[chart], colors.card)).toBeGreaterThanOrEqual(3);
    });
  });
});

describe('gradients', () => {
  it('has one for the day and one for each category', () => {
    expect(Object.keys(gradients)).toStrictEqual([
      'adventurous',
      'creative',
      'dusk',
      'mindful',
      'reflective',
      'social',
    ]);
  });

  it.each(Object.entries(gradients))(
    '%s keeps its text readable at every stop',
    (_name, stops) => {
      const contrasts = stops.map((stop) =>
        getContrast(gradientForeground, stop),
      );

      expect(Math.min(...contrasts)).toBeGreaterThanOrEqual(4.5);
    },
  );
});

describe('fonts', () => {
  const embedded = app.expo.plugins.flatMap((plugin) =>
    typeof plugin !== 'string' &&
    typeof plugin[1] === 'object' &&
    'android' in plugin[1]
      ? [plugin[1]]
      : [],
  );
  const families = embedded.flatMap(({ android }) => android.fonts);
  const files = families.flatMap(({ fontDefinitions }) =>
    fontDefinitions.map((definition) => definition.path),
  );

  it('are all built into the app', () => {
    const used = Object.values(fonts).flatMap((weights) =>
      Object.values(weights),
    );

    expect(new Set(used)).toStrictEqual(
      new Set(families.map(({ fontFamily }) => fontFamily)),
    );
  });

  it('come from the same files on both phones', () => {
    expect(files).toHaveLength(4);
    expect(embedded.flatMap(({ ios }) => ios.fonts)).toStrictEqual(files);
  });
});

describe('followPhoneOnFirstLaunch', () => {
  beforeEach(() => {
    jest.spyOn(Appearance, 'getColorScheme').mockReturnValue('dark');
    useStore.setState(useStore.getInitialState());
  });

  it('follows the phone on the first launch', () => {
    followPhoneOnFirstLaunch();

    expect(getApplication()).toMatchObject({
      theme: 'dark',
      themePreference: 'system',
    });
  });

  it('keeps the choice the person made after that', () => {
    followPhoneOnFirstLaunch();
    getApplication().actions.setThemePreference('light');
    followPhoneOnFirstLaunch();

    expect(getApplication().themePreference).toBe('light');
  });
});
