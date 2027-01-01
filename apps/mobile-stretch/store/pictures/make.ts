/// <reference types="node" />
// Makes the store pictures from screens/, with Chrome.
// See "Make the pictures again" in ../listing.md.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

type Picture = {
  name: string;
  /** What of it costs money, which both stores want said. */
  small?: string;
  theme?: 'dark' | 'light';
  words: string[];
};

type Size = { height: number; width: number };
type Store = 'apple' | 'google';

/** In the order people see them. The first two say what Oddquest does, and why. */
const pictures: Picture[] = [
  { name: 'challenge', words: ['One small side', 'quest a day'] },
  { name: 'memory', words: ['So your weeks', 'stop blurring'] },
  { name: 'week', words: ['See which days', 'felt long'] },
  { name: 'choices', words: ['Gentle or bold,', 'you choose'] },
  {
    name: 'journeys',
    small: 'The full journeys need Oddquest+, a paid subscription',
    theme: 'dark',
    words: ['30 days', 'of courage'],
  },
];

/** What the stores ask for, read on December 28, 2026. */
const sizes: (Size & { store: Store })[] = [
  { height: 2868, store: 'apple', width: 1320 },
  { height: 2622, store: 'apple', width: 1206 },
  { height: 1920, store: 'google', width: 1080 },
];

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const here = import.meta.dirname;
const fonts = path.join(here, '../../../../node_modules/@expo-google-fonts');
const work = mkdtempSync(path.join(tmpdir(), 'stretch-pictures-'));

const toUrl = (...parts: string[]): string =>
  pathToFileURL(path.join(...parts)).href;

const dusk = '#6b3fa0, #a8386f 50%, #c8472f';

/** The app's own colors, from src/theme.ts. */
const themes = {
  dark: { background: '#1d1024', text: '#fbefe6' },
  light: { background: '#fff6ec', text: '#2e1a35' },
};

/**
How each phone is drawn. `bar` and `points` are in the phone's own points, and
the rest in hundredths of the picture's width.
*/
const phones = {
  apple: {
    bar: 54,
    padding: '12 34 0 56',
    points: 402,
    radius: 11,
    text: 17,
    top: 34,
    width: 80,
  },
  google: {
    bar: 25,
    padding: '3 22 0 22',
    points: 411,
    radius: 6,
    text: 14,
    top: 35.5,
    width: 76,
  },
};

const signs = `
  <rect height="4" rx="1" width="3" y="9"/>
  <rect height="6.5" rx="1" width="3" x="4.7" y="6.5"/>
  <rect height="9.3" rx="1" width="3" x="9.4" y="3.7"/>
  <rect height="12" rx="1" width="3" x="14.1" y="1"/>
  <path d="M31.5 12.5 34 9.9a3.7 3.7 0 0 0-5 0zM27.3 8.2l1.5 1.5a4 4 0 0 1 5.4 0l1.5-1.5a6.2 6.2 0 0 0-8.4 0zM24.5 5.3 26 6.8a8.2 8.2 0 0 1 11 0l1.5-1.5a10.3 10.3 0 0 0-14 0z"/>
  <rect fill="none" height="11.5" opacity=".4" rx="3.6" stroke="currentColor" width="23" x="47.5" y=".9"/>
  <rect height="8.5" rx="2.2" width="20" x="49" y="2.4"/>
  <path d="M72 4.7v4c.9-.3 1.4-1.1 1.4-2s-.5-1.7-1.4-2z" opacity=".45"/>`;

/** The words, and below them the phone. One dusk runs behind all of them. */
const toFrame = (
  { name, small, theme = 'light', words }: Picture,
  index: number,
  store: Store,
): string => {
  const { bar, padding, points, radius, text, top, width } = phones[store];
  const colors = themes[theme];
  const inPoints = (count: number): string => `${(count * width) / points}vw`;
  const island = `<div style="background: #000; border-radius: 99vw; height: ${inPoints(37)}; left: 50%; position: absolute; top: ${inPoints(11)}; translate: -50%; width: ${inPoints(125)}"></div>`;

  return `
<body style="background: linear-gradient(100deg, ${dusk}) ${(index * 100) / (pictures.length - 1)}% 0 / ${pictures.length * 100}% 100%">
  <div style="align-content: center; height: ${top}vw; padding-top: ${small ? 0 : 2}vw">
    <h1 style="font-size: 10.4vw; line-height: 1.08">${words.join('<br>')}</h1>
    ${small ? `<p style="font-size: 3.7vw; padding-top: 1.5vw">${small}</p>` : ''}
  </div>
  <div style="background: #160b1c; border-radius: ${radius + 1.5}vw; box-shadow: 0 2vw 8vw #1d102499; margin: 0 auto; padding: 1.5vw; width: ${width + 3}vw">
    <div style="background: ${colors.background}; border-radius: ${radius}vw; overflow: hidden; position: relative">
      <img alt="" src="${toUrl(here, 'screens', store, `${name}.jpg`)}" style="clip-path: inset(${inPoints(bar)} 0 0); display: block; width: 100%">
      <!-- Both stores want a full battery and signal, and no notifications. -->
      <div style="align-items: center; color: ${colors.text}; display: flex; font: 600 ${inPoints(text)} system-ui; height: ${inPoints(bar)}; inset: 0 0 auto; justify-content: space-between; padding: ${padding
        .split(' ')
        .map((part) => inPoints(Number(part)))
        .join(' ')}; position: absolute">
        9:41
        <svg fill="currentColor" style="height: ${inPoints(13)}" viewBox="0 0 78 13">${signs}</svg>
      </div>
      ${store === 'apple' ? island : ''}
    </div>
  </div>
</body>`;
};

/**
Google's wide picture: a week of days that look alike, and the one with
something new in it, as on the app's first screen.
*/
const getFeature = (): string => {
  const day =
    '<div style="background: #ffffff4d; border-radius: 18px; flex: 1"></div>';
  const newDay = `
    <div style="background: #fff6ec; border-radius: 24px; box-shadow: 0 10px 40px #1d102466; color: #2e1a35; display: flex; overflow: hidden; text-align: left; width: 500px">
      <div style="background: url(${toUrl(here, 'source/door.jpg')}) 44% 60% / 285px; width: 236px"></div>
      <h1 style="align-self: center; flex: 1; font-size: 29px; line-height: 1.2; padding-left: 26px">Draw your front door from memory</h1>
    </div>`;

  return `
<body style="background: linear-gradient(115deg, ${dusk}); padding: 60px 100px 0">
  <h1 style="font-size: 57px; line-height: 1.1; white-space: nowrap">One small side quest a day</h1>
  <div style="display: flex; gap: 12px; height: 280px; margin-top: 40px">${day.repeat(4)}${newDay}${day.repeat(2)}</div>
</body>`;
};

const make = (body: string, { height, width }: Size, file: string): void => {
  const page = path.join(work, 'page.html');

  writeFileSync(
    page,
    `<!doctype html>
<meta charset="utf-8">
<style>
  @font-face { font-family: Syne; src: url(${toUrl(fonts, 'syne/700Bold/Syne_700Bold.ttf')}); }
  @font-face { font-family: Figtree; src: url(${toUrl(fonts, 'figtree/500Medium/Figtree_500Medium.ttf')}); }
  * { box-sizing: border-box; font-weight: 400; margin: 0; }
  body { color: #fff; font-family: Figtree; height: 100vh; overflow: hidden; text-align: center; }
  h1 { font-family: Syne; font-variant-numeric: lining-nums; }
</style>
${body}`,
  );
  execFileSync(
    CHROME,
    [
      '--headless=new',
      '--allow-file-access-from-files',
      '--force-color-profile=srgb',
      '--force-device-scale-factor=1',
      '--hide-scrollbars',
      `--screenshot=${file}`,
      `--user-data-dir=${path.join(work, 'chrome')}`,
      '--virtual-time-budget=3000',
      `--window-size=${width},${height}`,
      toUrl(page),
    ],
    { stdio: 'ignore' },
  );
};

/** Smaller than a PNG, and never see-through, as Apple asks. */
const toJpeg = (from: string, to: string): void => {
  const options = '-s format jpeg -s formatOptions 92'.split(' ');

  execFileSync('/usr/bin/sips', [...options, from, '--out', to]);
};

for (const { store, ...size } of sizes) {
  const folder = path.join(here, `${store}-${size.width}x${size.height}`);

  rmSync(folder, { force: true, recursive: true });
  mkdirSync(folder);

  for (const [index, picture] of pictures.entries()) {
    const shot = path.join(work, 'shot.png');
    const file = path.join(folder, `${index + 1}-${picture.name}.jpg`);

    make(toFrame(picture, index, store), size, shot);
    toJpeg(shot, file);
  }
}

make(
  getFeature(),
  { height: 500, width: 1024 },
  path.join(here, '../play-feature.png'),
);
rmSync(work, { force: true, recursive: true });
