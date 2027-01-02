import { type Block, type Step } from '@/types';
import { getLibraryBlock, getLibraryStep } from './blocks';
import { type Evidence, type Need } from './types';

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
  const library = getLibraryStep(step.id);
  // A step that was given another name is another step. Its reason went with it.
  const known =
    step.name === undefined || step.name === library?.name
      ? library
      : undefined;

  if (!known) {
    return {
      name: step.name ?? 'A removed step',
      ...(step.why !== undefined && { why: step.why }),
    };
  }

  return {
    // What someone wrote themselves has no grade.
    ...(step.why === undefined && {
      evidence: known.evidence,
      source: known.source,
    }),
    name: known.name,
    time: known.time,
    why: step.why ?? known.why,
  };
};
