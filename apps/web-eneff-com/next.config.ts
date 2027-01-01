import base from '@tooling/nextjs/base';
import { type NextConfig } from 'next';
import { PHASE_PRODUCTION_BUILD } from 'next/constants';
import { findBlanks } from './src/utils/readLegal';

/**
The files that end in `.oddquest.tsx` are the pages about Oddquest. While a legal
text has a blank, a build for the public leaves them out and says so in its log.
*/
const config = (phase: string): NextConfig => {
  const blanks = findBlanks();

  if (phase === PHASE_PRODUCTION_BUILD && blanks.length > 0) {
    // eslint-disable-next-line no-console -- for whoever reads the build's log
    console.warn(
      `\nWARNING: this build leaves out eneff.com/oddquest and all pages under it.\nFill in the [TO FILL IN] blank in ${blanks.join(' and ')} to publish them.\n`,
    );
  }

  return {
    ...base,
    pageExtensions: [
      'tsx',
      'ts',
      ...(blanks.length > 0 ? [] : ['oddquest.tsx']),
    ],
  };
};

export default config;
