import { BestDayYetShell } from '@/src/components/BestDayYetShell';
import { LegalArticle } from '@/src/components/LegalArticle';
import { BEST_DAY_YET, getBestDayYetMetadata } from '@/src/utils/bestdayyet';
import { readLegal } from '@/src/utils/readLegal';

// eslint-disable-next-line react-refresh/only-export-components
export const metadata = getBestDayYetMetadata({
  description:
    'What Best Day Yet stores, who helps us, how long we keep it, and how to delete it.',
  path: '/bestdayyet/privacy',
  title: 'Best Day Yet - Privacy policy',
});

const PrivacyPage = () => (
  <BestDayYetShell path="/bestdayyet/privacy">
    <LegalArticle text={readLegal('privacy', BEST_DAY_YET)} />
  </BestDayYetShell>
);

export default PrivacyPage;
