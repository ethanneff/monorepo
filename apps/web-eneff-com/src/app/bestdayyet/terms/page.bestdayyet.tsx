import { BestDayYetShell } from '@/src/components/BestDayYetShell';
import { LegalArticle } from '@/src/components/LegalArticle';
import { BEST_DAY_YET, getBestDayYetMetadata } from '@/src/utils/bestdayyet';
import { readLegal } from '@/src/utils/readLegal';

// eslint-disable-next-line react-refresh/only-export-components
export const metadata = getBestDayYetMetadata({
  description: 'The agreement between you and the maker of Best Day Yet.',
  path: '/bestdayyet/terms',
  title: 'Best Day Yet - Terms of use',
});

const TermsPage = () => (
  <BestDayYetShell path="/bestdayyet/terms">
    <LegalArticle text={readLegal('terms', BEST_DAY_YET)} />
  </BestDayYetShell>
);

export default TermsPage;
