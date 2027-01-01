import { useTheme, View } from '@shared/components';
import { spacing } from '@shared/utils';
import { Announcement } from '@/ui/Announcement';
import { useTextSize } from '@/ui/useTextSize';
import { Words } from '@/ui/Words';
import { storeName } from './storeName';

const HEIGHT = 140;

/** The room the plans will take. After a while it says what is happening. */
export const PlansWaiting = ({ isLong }: { readonly isLong: boolean }) => {
  const { borderRadius, colors } = useTheme();
  const { isLarge } = useTextSize();
  const text = `Getting the prices from ${storeName}`;

  return (
    <View gap={spacing.$12}>
      <View
        flexDirection={isLarge ? 'column' : 'row'}
        gap={spacing.$12}
      >
        {['year', 'month'].map((period) => (
          <View
            backgroundColor={colors.muted}
            borderRadius={borderRadius.$16}
            flex={isLarge ? undefined : 1}
            height={HEIGHT}
            key={period}
          />
        ))}
      </View>
      {isLong ? (
        <Words
          color="mutedForeground"
          textAlign="center"
          title={text}
        />
      ) : null}
      {isLong ? <Announcement text={text} /> : null}
    </View>
  );
};
