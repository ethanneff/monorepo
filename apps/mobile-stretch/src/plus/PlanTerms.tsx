import { type Package } from '@shared/services';
import { Words } from '@/ui/Words';
import { CANCEL, getPlanCopy } from './priceCopy';

type Properties = {
  /** Leaves out how to cancel, for where the page says it. */
  readonly isShort: boolean;
  readonly item: Package;
};

/** What someone agrees to with the button above it. */
export const PlanTerms = ({ isShort, item }: Properties) => {
  const { terms } = getPlanCopy(item);

  return (
    <Words
      size="detail"
      textAlign="center"
      title={isShort ? terms : `${terms}\n${CANCEL}`}
    />
  );
};
