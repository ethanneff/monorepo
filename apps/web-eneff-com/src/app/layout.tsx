import { Root } from '@shared/features';
import './globals.css';
import { type Metadata } from 'next';
import { site } from '@/src/utils/site';
import { themeScript } from '@/src/utils/theme';

// eslint-disable-next-line react-refresh/only-export-components
export const metadata: Metadata = {
  alternates: { canonical: './' },
  description: site.description,
  metadataBase: new URL(site.url),
  openGraph: {
    description: site.description,
    locale: 'en_US',
    siteName: site.name,
    title: site.title,
    type: 'website',
    url: '/',
  },
  title: site.title,
  twitter: {
    card: 'summary_large_image',
    creator: '@ethanneff',
  },
};

const RootLayout = ({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) => {
  return (
    <Root>
      {/* eslint-disable-next-line react/no-danger, @eslint-react/dom-no-dangerously-set-innerhtml -- constant string, no user input */}
      <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      {children}
    </Root>
  );
};

export default RootLayout;
