import { afterEach, describe, expect, it } from '@jest/globals';
import { type ExpoConfig } from 'expo/config';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import appConfig, { keys, sentryKeys } from '../../app.config';

const context = {
  config: { name: 'Oddquest', slug: 'mobile-stretch' },
  packageJsonPath: null,
  projectRoot: '',
  staticConfigPath: null,
};

/** A production build with every key, and these terms. */
const buildWith = (
  terms: string,
  config: Partial<ExpoConfig> = context.config,
  sentry?: string,
) => {
  const projectRoot = mkdtempSync(path.join(tmpdir(), 'stretch-'));

  mkdirSync(path.join(projectRoot, 'legal'));
  writeFileSync(path.join(projectRoot, 'legal/privacy.md'), '# Privacy');
  writeFileSync(path.join(projectRoot, 'legal/terms.md'), terms);

  if (sentry !== undefined) {
    writeFileSync(path.join(projectRoot, '.env.sentry-build-plugin'), sentry);
  }

  process.env.EXPO_PUBLIC_ENVIRONMENT = 'production';

  for (const key of [...keys, ...sentryKeys]) {
    process.env[key] = 'key';
  }

  return () => appConfig({ ...context, config, projectRoot });
};

/** The same without Sentry's keys in the terminal, and with this file for them. */
const buildWithout = (sentry?: string) => {
  const build = buildWith('# Terms', context.config, sentry);

  for (const key of sentryKeys) {
    Reflect.deleteProperty(process.env, key);
  }

  return build;
};

describe('appConfig', () => {
  afterEach(() => {
    Object.assign(process.env, { NODE_ENV: 'test' });

    for (const key of [
      ...keys,
      ...sentryKeys,
      'CHECK_BUNDLE',
      'EXPO_PUBLIC_ENVIRONMENT',
    ]) {
      Reflect.deleteProperty(process.env, key);
    }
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

  it('refuses a release build that a leftover .env.local calls development', () => {
    expect.assertions(1);

    process.env = Object.assign(process.env, { NODE_ENV: 'production' });
    process.env.EXPO_PUBLIC_ENVIRONMENT = 'development';

    expect(() => appConfig(context)).toThrow(
      'EXPO_PUBLIC_ENVIRONMENT must be production or staging',
    );
  });

  it('stops a production build whose legal text has a blank', () => {
    expect.assertions(1);

    expect(buildWith('# Terms\n\n[TO FILL IN: address]')).toThrow(
      'Fill in the [TO FILL IN] blank in legal/terms.md',
    );
  });

  it('builds for production once the blank is filled in', () => {
    expect.assertions(1);

    expect(buildWith('# Terms\n\n1 Main Street')()).toStrictEqual(
      context.config,
    );
  });

  it('lets the check of the bundle run with a blank', () => {
    expect.assertions(1);

    process.env.CHECK_BUNDLE = 'true';

    expect(buildWith('# Terms\n\n[TO FILL IN: address]')).not.toThrow();
  });

  describe('without the keys for Sentry’s code map in the terminal', () => {
    it.each([
      [undefined, 'SENTRY_ORG, SENTRY_PROJECT, SENTRY_AUTH_TOKEN'],
      [
        'SENTRY_ORG=a\nSENTRY_PROJECT=b\nSENTRY_AUTH_TOKEN=\n',
        'SENTRY_AUTH_TOKEN',
      ],
    ])('stops a production build, and names them', (sentry, missing) => {
      expect.assertions(1);

      expect(buildWithout(sentry)).toThrow(
        `Add ${missing} to .env.sentry-build-plugin`,
      );
    });

    it('builds with the file that Xcode and Gradle read', () => {
      expect.assertions(1);

      expect(
        buildWithout('SENTRY_ORG=a\nSENTRY_PROJECT=b\nSENTRY_AUTH_TOKEN=c\n'),
      ).not.toThrow();
    });

    it('lets the check of the bundle run', () => {
      expect.assertions(1);

      process.env.CHECK_BUNDLE = 'true';

      expect(buildWithout()).not.toThrow();
    });
  });

  it('allows missing keys in a staging build', () => {
    expect.assertions(1);

    process.env = Object.assign(process.env, { NODE_ENV: 'production' });
    process.env.EXPO_PUBLIC_ENVIRONMENT = 'staging';

    expect(appConfig(context)).toStrictEqual(context.config);
  });

  describe('without the private Firebase files', () => {
    const files = {
      ...context.config,
      android: { googleServicesFile: './google-services.json' },
      ios: { bundleIdentifier: 'a.b', googleServicesFile: './Private.plist' },
    };

    it('uses the made-up ones, and keeps those that are there', () => {
      expect.assertions(1);

      process.env.EXPO_PUBLIC_ENVIRONMENT = 'development';

      const projectRoot = mkdtempSync(path.join(tmpdir(), 'stretch-'));

      writeFileSync(path.join(projectRoot, 'Private.plist'), '');

      expect(
        appConfig({ ...context, config: files, projectRoot }),
      ).toStrictEqual({
        ...files,
        android: { googleServicesFile: './plugins/firebase/stand-in.json' },
      });
    });

    it('stops a production build', () => {
      expect.assertions(1);

      const build = buildWith('# Terms', files);

      expect(build).toThrow('google-services.json and Private.plist');
    });

    it.each(['stand-in.json', 'stand-in.plist'])('has %s', (name) => {
      expect.assertions(1);

      expect(
        readFileSync(
          path.join(__dirname, '../../plugins/firebase', name),
          'utf8',
        ),
      ).toContain('com.eneff.oddquest');
    });
  });

  it('allows missing keys in development', () => {
    expect.assertions(1);

    process.env.EXPO_PUBLIC_ENVIRONMENT = 'development';

    expect(appConfig(context)).toStrictEqual(context.config);
  });
});
