import { useTheme, View } from '@shared/components';
import { spacing } from '@shared/utils';
import { Announcement } from '@/ui/Announcement';
import { Words } from '@/ui/Words';
import { storeName } from './storeName';

const HEIGHT = 92;

/** The room the plans will take. After a while it says what is happening. */
export const PlansWaiting = ({ isLong }: { readonly isLong: boolean }) => {
  const { borderRadius, colors } = useTheme();
  const text = `Getting the prices from ${storeName}`;

  return (
    <View gap={spacing.$12}>
      <View
        alignItems="center"
        backgroundColor={colors.muted}
        borderRadius={borderRadius.$16}
        justifyContent="center"
        minHeight={HEIGHT}
        padding={spacing.$16}
      >
        {isLong ? (
          <Words
            color="mutedForeground"
            textAlign="center"
            title={text}
          />
        ) : null}
        {isLong ? <Announcement text={text} /> : null}
      </View>
      <View
        backgroundColor={colors.muted}
        borderRadius={borderRadius.$16}
        height={HEIGHT}
      />
    </View>
  );
};
