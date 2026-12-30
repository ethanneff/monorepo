/// <reference types="node" />
// Takes the app screens that make.ts puts into the store pictures, by using a
// test build on a phone. See "Make the pictures again" in ../listing.md.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const [store, control, ...only] = process.argv.slice(2);

if (!control || (store !== 'apple' && store !== 'google')) {
  throw new Error(
    'Use: node store/pictures/shoot.ts apple|google "<device command>" [screen …]',
  );
}

const APP = 'com.ethanneff.mobile.stretch';
const NOTE =
  'I forgot the mail slot. Nine years of using that door, and I forgot the mail slot.';

/** Where the newest photo is in the photo picker of the phones in ../listing.md. */
const phones = {
  apple: { density: ['--pixel-density', '3'], newestPhoto: ['66', '368'] },
  google: { density: [], newestPhoto: ['270', '1717'] },
};

const phone = phones[store];
const [command, ...targets] = control.split(' ');
const folder = path.join(import.meta.dirname, 'screens', store);
/** What Apple's reviewers see beside each subscription. Nobody else does. */
const offers = path.join(import.meta.dirname, 'subscriptions');

const run = (...values: string[]): string =>
  execFileSync(command, [...targets, ...values], {
    // It leaves pictures where it runs when it can't read a screen.
    cwd: tmpdir(),
    encoding: 'utf8',
  });

const rest = (milliseconds: number): void => {
  run('wait', String(milliseconds));
};

const open = (link: string): void => {
  run('open', APP, `stretch://test/${link}`, '--no-snapshot');
  rest(2500);
};

const pressButton = (label: string): void => {
  const target = `role=button label="${label}"`;

  run('wait', target, '10000');
  run('press', target, '--settle');
};

const picture = (name: string, place = folder): void => {
  // Something may still be opening.
  rest(1500);
  const shot = path.join(tmpdir(), 'stretch-screen.png');

  run('screenshot', shot, ...phone.density, '--normalize-status-bar');
  execFileSync('/usr/bin/sips', [
    ...'-s format jpeg -s formatOptions 95'.split(' '),
    shot,
    '--out',
    path.join(place, `${name}.jpg`),
  ]);
  process.stdout.write(`${store}: ${name}\n`);
};

/** The door is day two of a journey, which makes it come up every time. */
const openDoor = (): void => {
  open('day1?store=plus&open=Journeys');
  run('press', 'label="30 Days of Noticing"', '--settle');
  pressButton('Start this journey');
  open('clock?open=Reflect');
  pressButton('Save this day');
  open('clock?days=1&open=Challenge');
  run('wait', 'text', 'Draw your front door', '10000');
};

const screens: Record<string, () => void> = {
  /** Also saves the memory, because both show the same day. */
  challenge: () => {
    openDoor();
    picture('challenge');
    pressButton('Done it');
    pressButton('Choose a photo');
    rest(4000);
    run('press', ...phone.newestPhoto);

    if (store === 'google') {
      run('press', 'label="Done"');
    }

    rest(4000);
    run('press', 'label="5 of 5, Much longer"', '--settle');
    run('fill', 'editable=true', NOTE, '--settle');
    pressButton('Save this day');
    open('clock?days=1&open=Memory');
    run('wait', 'text', 'I forgot the mail slot', '10000');
    picture('memory');
  },
  choices: () => {
    open('new?open=Comfort');
    run('press', 'label="Curious, A little outside your routine"', '--settle');
    run('press', 'label="Talking to strangers"', '--settle');
    picture('choices');
  },
  journeys: () => {
    run('settings', 'appearance', 'dark');
    open('day1?store=plus&open=Journeys');
    picture('journeys');
    run('settings', 'appearance', 'light');
  },
  ...(store === 'apple' && {
    subscriptions: () => {
      open('day1?open=Offer');
      picture('yearly', offers);
      run('find', 'Monthly', 'click', '--first');
      picture('monthly', offers);
    },
  }),
  week: () => {
    open('day14?open=Recap');
    pressButton('Change my answer');
    run('press', 'label="5 of 5, It felt long"', '--settle');
    pressButton('Show my week');
    picture('week');
  },
};

for (const place of [folder, offers]) {
  mkdirSync(place, { recursive: true });
}

run('open', APP, '--relaunch', '--no-snapshot');
run('settings', 'appearance', 'light');

for (const [name, shoot] of Object.entries(screens)) {
  if (only.length === 0 || only.includes(name)) {
    shoot();
  }
}
