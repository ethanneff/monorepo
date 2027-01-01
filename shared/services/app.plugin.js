const {
  AndroidConfig,
  withAndroidManifest,
  withInfoPlist,
} = require('expo/config-plugins');

/**
Keeps two parts of Firebase quiet that start before the app can ask anyone.

Firebase Messaging comes with expo-notifications on Android, also in an app that
sends no pushes. It would make a token and an installation ID for each phone. An
app that does send them still gets its token when it asks.

Stops Firebase Sessions, which comes with Crashlytics and tells Google each
time the app is opened. It has no setting in firebase.json. Crashlytics itself
stays as it is. Checked in the source of FirebaseSessions 13.1.1 (iOS) and
3.0.7 (Android), where both names are internal: check them again in an update.
*/
const withQuietFirebase = (config) =>
  withAndroidManifest(
    withInfoPlist(config, (ios) => {
      ios.modResults.FirebaseSessionsEnabled = false;
      return ios;
    }),
    (android) => {
      const app = AndroidConfig.Manifest.getMainApplicationOrThrow(
        android.modResults,
      );
      for (const name of [
        'firebase_messaging_auto_init_enabled',
        'firebase_sessions_enabled',
      ]) {
        AndroidConfig.Manifest.addMetaDataItemToMainApplication(
          app,
          name,
          'false',
        );
      }
      return android;
    },
  );

module.exports = withQuietFirebase;
