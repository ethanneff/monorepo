import { Root } from '@shared/features';
import './globals.css';
import { type Metadata } from 'next';
import { ThemeProvider } from 'next-themes';
import { site } from '@/src/utils/site';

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
      <ThemeProvider attribute="class">{children}</ThemeProvider>
    </Root>
  );
};

export default RootLayout;
