import { StepRings } from '@/ui/StepRings';

const steps = [
  'interests',
  'comfort',
  'pace',
  'challenge',
  'reminder',
] as const;

export type ProgressStep = (typeof steps)[number];

/** Where someone is between Welcome and the offer. */
export const Progress = ({ step }: { readonly step: ProgressStep }) => (
  <StepRings
    count={steps.length}
    step={steps.indexOf(step) + 1}
  />
);
