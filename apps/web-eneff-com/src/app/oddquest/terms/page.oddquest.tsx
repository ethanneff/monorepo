import { LegalArticle } from '@/src/components/LegalArticle';
import { OddquestShell } from '@/src/components/OddquestShell';
import { getOddquestMetadata } from '@/src/utils/oddquest';
import { readLegal } from '@/src/utils/readLegal';

// eslint-disable-next-line react-refresh/only-export-components
export const metadata = getOddquestMetadata({
  description: 'The agreement between you and Ethan Neff, who makes Oddquest.',
  path: '/oddquest/terms',
  title: 'Oddquest - Terms of use',
});

const TermsPage = () => (
  <OddquestShell path="/oddquest/terms">
    <LegalArticle text={readLegal('terms')} />
  </OddquestShell>
);

export default TermsPage;
