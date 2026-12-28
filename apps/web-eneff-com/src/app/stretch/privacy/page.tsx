import { LegalArticle } from '@/src/components/LegalArticle';
import { StretchShell } from '@/src/components/StretchShell';
import { readLegal } from '@/src/utils/readLegal';
import { getStretchMetadata } from '@/src/utils/stretch';

// eslint-disable-next-line react-refresh/only-export-components
export const metadata = getStretchMetadata({
  description:
    'What Stretch stores, who helps us, how long we keep it, and how to delete it.',
  path: '/stretch/privacy',
  title: 'Stretch - Privacy policy',
});

const PrivacyPage = () => (
  <StretchShell path="/stretch/privacy">
    <LegalArticle text={readLegal('privacy')} />
  </StretchShell>
);

export default PrivacyPage;
