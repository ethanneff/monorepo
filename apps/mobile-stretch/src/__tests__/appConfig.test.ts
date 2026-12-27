import { afterEach, describe, expect, it } from '@jest/globals';
import appConfig from '../../app.config';

const context = {
  config: { name: 'Stretch', slug: 'mobile-stretch' },
  packageJsonPath: null,
  projectRoot: '',
  staticConfigPath: null,
};

describe('appConfig', () => {
  afterEach(() => {
    process.env = Object.assign(process.env, { NODE_ENV: 'test' });
    delete process.env.EXPO_PUBLIC_ENVIRONMENT;
    delete process.env.EXPO_PUBLIC_POSTHOG_KEY;
  });

  it('names every missing key in a production build', () => {
    expect.assertions(1);

    process.env.EXPO_PUBLIC_ENVIRONMENT = 'production';
    process.env.EXPO_PUBLIC_POSTHOG_KEY = 'phc_1';

    expect(() => appConfig(context)).toThrow(
      'Missing keys: EXPO_PUBLIC_SENTRY_DSN, EXPO_PUBLIC_SUPABASE_URL',
    );
  });

  it('treats a release build with no environment as production', () => {
    expect.assertions(1);

    process.env = Object.assign(process.env, { NODE_ENV: 'production' });

    expect(() => appConfig(context)).toThrow('Missing keys');
  });

  it('allows missing keys in development', () => {
    expect.assertions(1);

    process.env.EXPO_PUBLIC_ENVIRONMENT = 'development';

    expect(appConfig(context)).toStrictEqual(context.config);
  });
});
