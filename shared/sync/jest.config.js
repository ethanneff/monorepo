const reactNativeConfig = require('@tooling/jest/react-native');
module.exports = {
  ...reactNativeConfig,
  setupFilesAfterEnv: [
    ...reactNativeConfig.setupFilesAfterEnv,
    '<rootDir>/../time/jest.setup.js',
  ],
};
