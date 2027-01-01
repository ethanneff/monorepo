import { type LeftOpen } from './getLeftOpen';
import { LeftOpenCard } from './LeftOpenCard';

type Properties = {
  readonly leftOpen?: LeftOpen;
  readonly showsRun: boolean;
};

/** What an earlier day left open, if anything. */
export const LeftOpenPart = ({ leftOpen, showsRun }: Properties) =>
  leftOpen ? (
    <LeftOpenCard
      leftOpen={leftOpen}
      showsRun={showsRun}
    />
  ) : null;
