// Animated runs in JavaScript here, so fake timers can move it.
jest.mock('react-native/src/private/animated/NativeAnimatedHelper', () => {
  const { default: helper } = jest.requireActual(
    'react-native/src/private/animated/NativeAnimatedHelper',
  );
  return {
    __esModule: true,
    default: { ...helper, shouldUseNativeDriver: () => false },
  };
});
