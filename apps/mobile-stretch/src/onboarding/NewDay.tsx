import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { gradients } from '@/theme';
import { useTextSize } from '@/ui/useTextSize';
import { Words } from '@/ui/Words';
import { DrawnDoor } from './DrawnDoor';

/** Stands on the white day in both themes. */
const [, INK] = gradients.creative;

type Properties = { readonly memory: string };

/** What is inside the day that opened. */
export const NewDay = ({ memory }: Properties) => {
  const { isLarge } = useTextSize();

  return (
    <View
      alignItems={isLarge ? 'center' : 'flex-start'}
      flex={1}
      gap={spacing.$8}
      justifyContent="space-between"
      padding={spacing.$12}
    >
      <DrawnDoor color={INK} />
      {/* Large words would not fit in a day. */}
      {isLarge ? null : (
        <Words
          size="strong"
          style={{ color: INK }}
          title={memory}
        />
      )}
    </View>
  );
};
