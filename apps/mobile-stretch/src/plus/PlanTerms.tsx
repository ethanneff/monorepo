import { type Package } from '@shared/services';
import { Words } from '@/ui/Words';
import { getPlanCopy } from './priceCopy';

/** What someone agrees to with the button beside it. */
export const PlanTerms = ({ item }: { readonly item: Package }) => (
  <Words
    size="detail"
    textAlign="center"
    title={getPlanCopy(item).terms.replace('. ', '.\n')}
  />
);
