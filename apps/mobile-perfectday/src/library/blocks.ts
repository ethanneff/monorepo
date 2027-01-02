import { breaks, closeWork, eatWell, focus } from './ready/daytime';
import { home, windDown } from './ready/evening';
import { learn, people } from './ready/free';
import { going, plan, shower } from './ready/morning';
import { loosenUp, pets, stronger } from './ready/moving';
import { morning, night } from './ready/start';
import { money, weeklyCare, weeklyHome } from './ready/weekly';
import { type LibraryBlock, type LibraryStep } from './types';

/**
All ready-made blocks, in the order they are suggested: first what does most for
sleep, food and movement, then the rest of a day.
*/
export const library: LibraryBlock[] = [
  morning,
  night,
  windDown,
  eatWell,
  stronger,
  plan,
  focus,
  breaks,
  closeWork,
  home,
  people,
  learn,
  going,
  shower,
  loosenUp,
  pets,
  weeklyHome,
  weeklyCare,
  money,
];

const blocks = new Map(library.map((block) => [block.id, block]));
const steps = new Map(
  library.flatMap((block) => block.steps.map((step) => [step.id, step])),
);

export const getLibraryBlock = (id: string): LibraryBlock | undefined =>
  blocks.get(id);

export const getLibraryStep = (id: string): LibraryStep | undefined =>
  steps.get(id);
