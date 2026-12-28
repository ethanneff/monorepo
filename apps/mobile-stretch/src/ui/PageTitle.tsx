import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { Heading } from './Heading';
import { Words } from './Words';

type Properties = { readonly lead?: string; readonly title: string };

export const PageTitle = ({ lead, title }: Properties) => (
  <View gap={spacing.$8}>
    <Heading
      size="title"
      title={title}
    />
    {lead === undefined ? null : (
      <Words
        color="mutedForeground"
        title={lead}
      />
    )}
  </View>
);
