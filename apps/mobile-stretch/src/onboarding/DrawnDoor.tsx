import { View } from '@shared/components';

const LINE = 2.5;

/** A front door as someone draws it from memory. As tall as its room, up to a point. */
export const DrawnDoor = ({ color }: { readonly color: string }) => (
  <View
    borderColor={color}
    borderWidth={LINE}
    flex={1}
    justifyContent="center"
    maxHeight={180}
    style={{
      aspectRatio: 0.55,
      borderTopLeftRadius: 999,
      borderTopRightRadius: 999,
    }}
  >
    <View
      alignSelf="flex-end"
      backgroundColor={color}
      borderRadius={3}
      height={6}
      right="10%"
      top="8%"
      width={6}
    />
  </View>
);
