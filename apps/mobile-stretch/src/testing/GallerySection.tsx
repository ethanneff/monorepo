import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { type ReactNode } from 'react';
import { SectionTitle } from '@/ui/SectionTitle';

export const GallerySection = ({
  children,
  title,
}: {
  readonly children: ReactNode;
  readonly title: string;
}) => (
  <View
    gap={spacing.$12}
    paddingTop={spacing.$16}
  >
    <SectionTitle title={title} />
    {children}
  </View>
);
