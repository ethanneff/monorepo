import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { Heading } from '@/ui/Heading';
import { Words } from '@/ui/Words';
import { Point } from './Point';
import { type LegalPage } from './types';

type Properties = { readonly section: LegalPage['sections'][number] };

export const Section = ({ section: { blocks, title } }: Properties) => (
  <View gap={spacing.$12}>
    <Heading
      size="section"
      title={title}
    />
    {blocks.map((block) =>
      typeof block === 'string' ? (
        <Words
          key={block}
          title={block}
        />
      ) : (
        <View
          gap={spacing.$8}
          key={block[0]}
        >
          {block.map((words) => (
            <Point
              key={words}
              words={words}
            />
          ))}
        </View>
      ),
    )}
  </View>
);
