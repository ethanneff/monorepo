import { View } from '@shared/components';
import { library } from '@/library/blocks';
import { type Part } from '@/library/types';
import { Page } from '@/ui/Page';
import { Words } from '@/ui/Words';
import { LibraryRow } from './LibraryRow';

const parts: { id: Part; title: string }[] = [
  { id: 'morning', title: 'Morning' },
  { id: 'daytime', title: 'Daytime' },
  { id: 'evening', title: 'Evening' },
  { id: 'weekly', title: 'Once or twice a week' },
];

/** Every ready-made block, to look at long before it is needed. */
export const LibraryScreen = () => (
  <Page
    header={
      <View gap={4}>
        <Words
          title="A whole good day"
          variant="hero"
        />
        <Words title="Nobody needs all of this. You add one block at a time, and leave out what isn’t yours." />
      </View>
    }
  >
    {parts.map(({ id, title }) => (
      <View
        gap={10}
        key={id}
      >
        <Words
          title={title}
          variant="section"
        />
        {library
          .filter(({ part }) => part === id)
          .sort((a, b) => a.remindAt.hour - b.remindAt.hour)
          .map((block) => (
            <LibraryRow
              block={block}
              key={block.id}
            />
          ))}
      </View>
    ))}
  </Page>
);
