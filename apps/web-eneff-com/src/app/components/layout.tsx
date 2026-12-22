import { type Metadata } from 'next';

// eslint-disable-next-line react-refresh/only-export-components
export const metadata: Metadata = {
  robots: { follow: false, index: false },
  title: 'Components',
};

const ComponentsLayout = ({
  children,
}: Readonly<{ children: React.ReactNode }>) => children;

export default ComponentsLayout;
