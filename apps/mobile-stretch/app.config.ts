import { type ConfigContext, type ExpoConfig } from 'expo/config';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

export const keys = [
  'EXPO_PUBLIC_SENTRY_DSN',
  'EXPO_PUBLIC_POSTHOG_KEY',
  'EXPO_PUBLIC_SUPABASE_URL',
  'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
  'EXPO_PUBLIC_REVENUECAT_IOS_KEY',
  'EXPO_PUBLIC_REVENUECAT_ANDROID_KEY',
  'EXPO_PUBLIC_HOT_UPDATER_URL',
  'EXPO_PUBLIC_HOT_UPDATER_KEY',
];

/** What sends the code map to Sentry, without which its reports can't be read. */
export const sentryKeys = ['SENTRY_ORG', 'SENTRY_PROJECT', 'SENTRY_AUTH_TOKEN'];

/** Sentry's steps in Xcode and Gradle read them here. Git ignores it. */
const SENTRY_FILE = '.env.sentry-build-plugin';

const legal = ['legal/privacy.md', 'legal/terms.md'];

/** Let the app run without our Firebase project. They reach nobody. */
const standIns = {
  android: './plugins/firebase/stand-in.json',
  ios: './plugins/firebase/stand-in.plist',
};

/** The private Firebase files that Git ignores and this computer doesn't have. */
const findMissing = (config: Partial<ExpoConfig>, projectRoot: string) =>
  (['android', 'ios'] as const).flatMap((system) => {
    const file = config[system]?.googleServicesFile;
    return file && !existsSync(path.join(projectRoot, file))
      ? [{ file: path.basename(file), system }]
      : [];
  });

const findMissingSentry = (projectRoot: string) => {
  const file = path.join(projectRoot, SENTRY_FILE);
  const lines = existsSync(file) ? readFileSync(file, 'utf8').split('\n') : [];
  return sentryKeys.filter(
    (key) =>
      (process.env[key] ?? '') === '' &&
      lines.every(
        (line) => !line.startsWith(`${key}=`) || line.trim() === `${key}=`,
      ),
  );
};

/**
Stops a build that would ship with a service turned off, with test tools, or
with a blank in what people agree to. Other builds work without Firebase's files.
*/
const appConfig = ({
  config,
  projectRoot,
}: Pick<ConfigContext, 'config' | 'projectRoot'>) => {
  const isRelease = process.env.NODE_ENV === 'production';
  // A release build that forgets the variable counts as production.
  const environment = String(
    process.env.EXPO_PUBLIC_ENVIRONMENT ?? process.env.NODE_ENV,
  );
  const missing = keys.filter((key) => (process.env[key] ?? '') === '');
  // `expo export --platform web` ships no services, so it needs no keys.
  const isWeb = process.argv.includes('web');
  // `pnpm check:bundle` proves that this stop is not the only one.
  const isCheck = process.env.CHECK_BUNDLE === 'true';
  const isAllowed = ['production', 'staging'].includes(environment) || isCheck;
  if (isRelease && !isWeb && !isAllowed) {
    throw new Error(
      `EXPO_PUBLIC_ENVIRONMENT must be production or staging in a release build, not "${environment}". Check .env.local.`,
    );
  }
  if (environment === 'production' && !isWeb && missing.length > 0) {
    throw new Error(`Missing keys: ${missing.join(', ')}`);
  }

  if (environment === 'production' && !isWeb && !isCheck) {
    const blanks = legal.filter((file) =>
      readFileSync(path.join(projectRoot, file), 'utf8').includes(
        '[TO FILL IN',
      ),
    );

    if (blanks.length > 0) {
      throw new Error(
        `Fill in the [TO FILL IN] blank in ${blanks.join(' and ')}, then run \`node src/legal/generate.ts\`.`,
      );
    }
  }

  const withoutFile = findMissing(config, projectRoot);
  if (environment === 'production' && !isWeb && !isCheck) {
    if (withoutFile.length > 0) {
      const names = withoutFile.map(({ file }) => file).join(' and ');
      throw new Error(`Download ${names} from Firebase. See the README.`);
    }

    const missingSentry = findMissingSentry(projectRoot);

    if (missingSentry.length > 0) {
      throw new Error(
        `Add ${missingSentry.join(', ')} to ${SENTRY_FILE}, or nobody can read the crash reports. See "For the stores" in the README.`,
      );
    }
  }
  return {
    ...config,
    ...Object.fromEntries(
      withoutFile.map(({ system }) => [
        system,
        { ...config[system], googleServicesFile: standIns[system] },
      ]),
    ),
  } as ExpoConfig;
};

export default appConfig;
