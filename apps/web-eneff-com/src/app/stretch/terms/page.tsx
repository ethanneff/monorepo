import { LegalArticle } from '@/src/components/LegalArticle';
import { StretchShell } from '@/src/components/StretchShell';
import { readLegal } from '@/src/utils/readLegal';
import { getStretchMetadata } from '@/src/utils/stretch';

// eslint-disable-next-line react-refresh/only-export-components
export const metadata = getStretchMetadata({
  description: 'The agreement between you and Ethan Neff, who makes Stretch.',
  path: '/stretch/terms',
  title: 'Stretch - Terms of use',
});

const TermsPage = () => (
  <StretchShell path="/stretch/terms">
    <LegalArticle text={readLegal('terms')} />
  </StretchShell>
);

export default TermsPage;
