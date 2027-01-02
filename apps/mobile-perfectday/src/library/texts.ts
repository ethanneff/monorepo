import { type Block, type Step } from '@/types';
import {
  type Evidence,
  getLibraryBlock,
  getLibraryStep,
  type Need,
} from './blocks';

/** What a block is called, when it starts, and what the pet needs by then. */
export const describeBlock = (
  block: Block,
): { name: string; need: Need; startsWhen?: string } => {
  const known = getLibraryBlock(block.id);

  return {
    name: block.name ?? known?.name ?? 'A removed block',
    need: known?.need ?? 'play',
    startsWhen: block.startsWhen ?? known?.startsWhen,
  };
};

/** A step's words. Its own ones win over the library's. */
export const describeStep = (
  step: Step,
): {
  evidence?: Evidence;
  name: string;
  source?: string;
  time?: string;
  why?: string;
} => {
  const known = getLibraryStep(step.id);

  return {
    // What someone wrote themselves has no grade.
    ...(step.why === undefined && {
      evidence: known?.evidence,
      source: known?.source,
    }),
    name: step.name ?? known?.name ?? 'A removed step',
    time: known?.time,
    why: step.why ?? known?.why,
  };
};
