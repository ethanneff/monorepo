import { type Package } from '@shared/services';

/** How a plan is counted. */
export const getPlan = ({ period }: Package): 'month' | 'year' =>
  period === 'month' ? 'month' : 'year';
