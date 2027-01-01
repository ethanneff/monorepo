import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { Heading } from './Heading';
import { Words } from './Words';

type Properties = {
  readonly isNew?: boolean;
  readonly lead?: string;
  readonly spoken?: string;
  readonly title?: string;
};

export const PageTitle = ({ isNew, lead, spoken, title }: Properties) =>
  title === undefined ? null : (
    <View gap={spacing.$8}>
      <Heading
        isNew={isNew}
        size="title"
        spoken={spoken}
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
