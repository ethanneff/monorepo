import { LegalArticle } from '@/src/components/LegalArticle';
import { OddquestShell } from '@/src/components/OddquestShell';
import { getOddquestMetadata } from '@/src/utils/oddquest';
import { readLegal } from '@/src/utils/readLegal';

// eslint-disable-next-line react-refresh/only-export-components
export const metadata = getOddquestMetadata({
  description:
    'What Oddquest stores, who helps us, how long we keep it, and how to delete it.',
  path: '/oddquest/privacy',
  title: 'Oddquest - Privacy policy',
});

const PrivacyPage = () => (
  <OddquestShell path="/oddquest/privacy">
    <LegalArticle text={readLegal('privacy')} />
  </OddquestShell>
);

export default PrivacyPage;
