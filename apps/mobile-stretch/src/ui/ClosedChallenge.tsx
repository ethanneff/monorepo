import { Gradient, View } from '@shared/components';
import { spacing } from '@shared/utils';
import { gradientForeground, gradients } from '@/theme';
import { closedRings } from './rings';
import { Words } from './Words';

type Properties = { readonly isHidden: boolean; readonly title: string };

/** The cover of a challenge nobody has seen yet. */
export const ClosedChallenge = ({ isHidden, title }: Properties) => (
  <Gradient
    accessibilityElementsHidden={isHidden}
    accessibilityLabel={title}
    accessible
    alignItems="center"
    flex={1}
    importantForAccessibility={isHidden ? 'no-hide-descendants' : 'auto'}
    padding={spacing.$24}
    stops={gradients.dusk}
  >
    {/* As tall as the words below, so the rings stay in the middle. */}
    <View flex={1} />
    <View
      alignItems="center"
      height={closedRings[0]}
      justifyContent="center"
      width={closedRings[0]}
    >
      {isHidden
        ? null
        : closedRings.map((size) => (
            <View
              borderColor={gradientForeground}
              borderRadius={size / 2}
              borderWidth={2.5}
              height={size}
              key={size}
              position="absolute"
              width={size}
            />
          ))}
    </View>
    <View flex={1}>
      {/* Its own room, because padding would make this part taller than the first. */}
      <View paddingTop={spacing.$24}>
        <Words
          isOnGradient
          size="section"
          textAlign="center"
          title={title}
        />
      </View>
    </View>
  </Gradient>
);
