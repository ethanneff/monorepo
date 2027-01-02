// Provide React Native bridge globals so NativeModules/TurboModuleRegistry don't throw in Jest.
// Must run before any react-native code loads (e.g. from @testing-library/react-native).
// nativeModuleProxy: RN expects each module to have getConstants(); use a Proxy so any accessed module returns a mock.
if (typeof global.nativeModuleProxy === 'undefined') {
  const mockNativeModule = () => ({ getConstants: () => ({}) });
  global.nativeModuleProxy = new Proxy(
    {},
    {
      get(_, name) {
        return mockNativeModule();
      },
    },
  );
}
if (typeof global.__turboModuleProxy === 'undefined') {
  const defaultDimensions = {
    window: { width: 400, height: 800, scale: 1, fontScale: 1 },
    screen: { width: 400, height: 800, scale: 1, fontScale: 1 },
  };
  const mockTurboModule = (name) =>
    name === 'DeviceInfo'
      ? { getConstants: () => ({ Dimensions: defaultDimensions }) }
      : { getConstants: () => ({}) };
  global.__turboModuleProxy = (name) => mockTurboModule(name);
}

import mockRNNetInfo from '@react-native-community/netinfo/jest/netinfo-mock.js';
import mockRNDeviceInfo from 'react-native-device-info/jest/react-native-device-info-mock';

// Mock react-native-worklets first (required by react-native-reanimated)
jest.mock('react-native-worklets', () =>
  jest.requireActual('react-native-worklets/src/mock'),
);

// Reanimated's own mock jumps straight to the end of every animation.
jest.mock('react-native-reanimated', () =>
  jest.requireActual('react-native-reanimated/mock'),
);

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

// Mock react-native-gesture-handler
jest.mock('react-native-gesture-handler', () => {
  const { View } = require('react-native');
  return {
    Swipeable: View,
    DrawerLayout: View,
    State: {},
    ScrollView: View,
    Slider: View,
    Switch: View,
    TextInput: View,
    ToolbarAndroid: View,
    ViewPagerAndroid: View,
    DrawerLayoutAndroid: View,
    WebView: View,
    NativeViewGestureHandler: View,
    TapGestureHandler: View,
    FlingGestureHandler: View,
    ForceTouchGestureHandler: View,
    LongPressGestureHandler: View,
    PanGestureHandler: View,
    PinchGestureHandler: View,
    RotationGestureHandler: View,
    RawButton: View,
    BaseButton: View,
    RectButton: View,
    BorderlessButton: View,
    FlatList: View,
    gestureHandlerRootHOC: jest.fn((Comp) => Comp),
    Directions: {},
    GestureHandlerRootView: View,
  };
});

// Stops a hung test. A file's first test also loads React Native, which alone has
// taken more than 15 seconds on the CI runner, where every package tests at once.
jest.setTimeout(process.env.CI === 'true' ? 60_000 : 15_000);

jest.mock('expo-store-review', () => ({
  isAvailableAsync: jest.fn(() => Promise.resolve(true)),
  hasAction: jest.fn(() => Promise.resolve(true)),
  requestReview: jest.fn(() => Promise.resolve()),
}));
jest.mock('react-native-webview', () => ({
  WebView: () => <div>Mock WebView</div>,
}));
jest.mock('lottie-react-native', () => undefined);
jest.mock('@expo/vector-icons/MaterialCommunityIcons', () => {
  const React = require('react');
  return {
    __esModule: true,
    default: 'MaterialCommunityIcons',
    glyphMap: {},
  };
});
jest.mock('expo-image', () => ({
  Image: 'Image',
}));
jest.mock('@react-native-community/netinfo', () => mockRNNetInfo);
jest.mock('react-native-device-info', () => mockRNDeviceInfo);
jest.mock('react-native-safe-area-context', () => {
  const { createContext } = require('react');
  const inset = { top: 0, right: 0, bottom: 0, left: 0 };
  const frame = { x: 0, y: 0, width: 400, height: 800 };
  return {
    initialWindowMetrics: { frame, insets: inset },
    SafeAreaFrameContext: createContext(frame),
    SafeAreaInsetsContext: createContext(inset),
    SafeAreaProvider: jest.fn().mockImplementation(({ children }) => children),
    SafeAreaConsumer: jest
      .fn()
      .mockImplementation(({ children }) => children(inset)),
    SafeAreaView: jest.fn().mockImplementation(({ children }) => children),
    useSafeAreaFrame: jest.fn().mockImplementation(() => frame),
    useSafeAreaInsets: jest.fn().mockImplementation(() => inset),
  };
});
jest.mock('react-native-keyboard-controller', () => {
  const React = require('react');
  const { ScrollView } = require('react-native');
  return {
    KeyboardAwareScrollView: ScrollView,
    KeyboardProvider: ({ children }) => children,
    KeyboardController: {
      setInputMode: jest.fn(),
      setDefaultMode: jest.fn(),
    },
    useKeyboardAnimation: jest.fn(() => ({
      height: { value: 0 },
      progress: { value: 0 },
    })),
    useReanimatedKeyboardAnimation: jest.fn(() => ({
      height: { value: 0 },
      progress: { value: 0 },
    })),
  };
});
jest.mock('@react-navigation/core', () => ({
  ...jest.requireActual('@react-navigation/core'),
  useFocusEffect: () => jest.fn(),
  useNavigation: () => ({
    getState: () => ({ routes: [] }),
    goBack: jest.fn(),
    navigate: jest.fn(),
  }),
}));

// The phone sends no events here, and a listener can still be removed.
jest.mock('react-native/Libraries/EventEmitter/NativeEventEmitter', () => ({
  __esModule: true,
  default: class {
    addListener() {
      return { remove: () => undefined };
    }
    emit() {}
    listenerCount() {
      return 0;
    }
    removeAllListeners() {}
  },
}));

// Mock axios to prevent actual HTTP requests during tests
jest.mock('axios', () => {
  return {
    request: jest.fn(() => Promise.resolve({ data: {} })),
    get: jest.fn(() => Promise.resolve({ data: {} })),
    post: jest.fn(() => Promise.resolve({ data: {} })),
    put: jest.fn(() => Promise.resolve({ data: {} })),
    patch: jest.fn(() => Promise.resolve({ data: {} })),
    delete: jest.fn(() => Promise.resolve({ data: {} })),
    create: jest.fn(() => ({
      request: jest.fn(() => Promise.resolve({ data: {} })),
      get: jest.fn(() => Promise.resolve({ data: {} })),
      post: jest.fn(() => Promise.resolve({ data: {} })),
      put: jest.fn(() => Promise.resolve({ data: {} })),
      patch: jest.fn(() => Promise.resolve({ data: {} })),
      delete: jest.fn(() => Promise.resolve({ data: {} })),
    })),
    isAxiosError: jest.fn((error) => error && error.isAxiosError === true),
    AxiosHeaders: jest.fn().mockImplementation(() => ({
      set: jest.fn(),
      get: jest.fn(),
      has: jest.fn(),
      delete: jest.fn(),
      clear: jest.fn(),
    })),
  };
});

jest.mock('expo-crypto', () => ({
  digestStringAsync: jest.fn(),
  randomUUID: () => jest.requireActual('node:crypto').randomUUID(),
}));

// Mock react-native-mmkv (uses Nitro/native modules not available in Jest)
jest.mock('react-native-mmkv', () => {
  const files = new Map();
  return {
    createMMKV: ({ id = 'mmkv.default' } = {}) => {
      const storage = files.get(id) ?? new Map();
      files.set(id, storage);
      return {
        clearAll: () => storage.clear(),
        getString: (name) => storage.get(name) ?? undefined,
        set: (name, value) => storage.set(name, value),
        remove: (name) => storage.delete(name),
      };
    },
  };
});

// Global cleanup to prevent Jest from hanging due to timers
afterEach(() => {
  jest.clearAllTimers();
  jest.clearAllMocks();
});
