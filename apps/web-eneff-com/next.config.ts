import base from '@tooling/nextjs/base';
import { type NextConfig } from 'next';
import { PHASE_PRODUCTION_BUILD } from 'next/constants';
import { BEST_DAY_YET } from './src/utils/bestdayyet';
import { findBlanks } from './src/utils/readLegal';

const warn = (address: string, blanks: string[]): void => {
  // eslint-disable-next-line no-console -- for whoever reads the build's log
  console.warn(
    `\nWARNING: this build leaves out eneff.com/${address} and all pages under it.\nFill in the [TO FILL IN] blank in ${blanks.join(' and ')} to publish them.\n`,
  );
};

/**
The files that end in `.oddquest.tsx` are the pages about Oddquest, and those in
`.bestdayyet.tsx` about Best Day Yet. While a legal text of an app has a blank, a
build for the public leaves its pages out and says so in its log.
*/
const config = (phase: string): NextConfig => {
  const apps = [
    { address: 'oddquest', blanks: findBlanks() },
    { address: 'bestdayyet', blanks: findBlanks(BEST_DAY_YET) },
  ];
  const unfinished = apps.filter(({ blanks }) => blanks.length > 0);

  if (phase === PHASE_PRODUCTION_BUILD) {
    for (const { address, blanks } of unfinished) {
      warn(address, blanks);
    }
  }

  return {
    ...base,
    pageExtensions: [
      'tsx',
      'ts',
      ...apps
        .filter(({ blanks }) => blanks.length === 0)
        .map(({ address }) => `${address}.tsx`),
    ],
  };
};

export default config;
