module.exports = {
  preset: '@react-native/jest-preset',
  resolver: 'react-native-reanimated/jest/resolver.js',
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '.+\\.(bmp|gif|jpg|jpeg|mp4|png|psd|svg|webp|ttf|otf|m4v|mov|mp4|mpeg|mpg|webm|aac|aiff|caf|m4a|mp3|wav|html|pdf|obj)$':
      '<rootDir>/../../tooling/jest/src/react-native/jest.files.js',
  },
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|@react-navigation|react-native-gesture-handler|react-native-reanimated|react-native-worklets|react-native-screens|react-native-safe-area-context|react-native-mmkv|expo|expo-[^/]+|@shopify/flash-list|@react-native-community|@testing-library/react-native|immer)/)',
    'jest-runner',
  ],
  setupFiles: ['<rootDir>/../../node_modules/jest-offline'],
  setupFilesAfterEnv: [
    '<rootDir>/../../tooling/jest/src/react-native/jest.setup.js',
  ],
  cacheDirectory: '<rootDir>/.cache/jest',
  coverageDirectory: '<rootDir>/.cache/jest',
  globals: {
    window: {},
  },
};
