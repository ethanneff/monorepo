import { type Package } from '@shared/services';
import { Words } from '@/ui/Words';
import { getPlanCopy } from './priceCopy';

type Properties = {
  /** For where the page itself says how it renews. */
  readonly isShort: boolean;
  readonly item: Package;
};

/** What someone agrees to with the button above it. */
export const PlanTerms = ({ isShort, item }: Properties) => {
  const { renewal, short, terms } = getPlanCopy(item);

  return (
    <Words
      size="detail"
      textAlign="center"
      title={isShort ? short : `${terms}\n${renewal}`}
    />
  );
};
