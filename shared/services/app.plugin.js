const {
  AndroidConfig,
  withAndroidManifest,
  withInfoPlist,
} = require('expo/config-plugins');

/**
Stops Firebase Sessions, which comes with Crashlytics and tells Google each
time the app is opened. It has no setting in firebase.json. Crashlytics itself
stays as it is. Checked in the source of FirebaseSessions 13.1.1 (iOS) and
3.0.7 (Android), where both names are internal: check them again in an update.
*/
const withoutSessions = (config) =>
  withAndroidManifest(
    withInfoPlist(config, (ios) => {
      ios.modResults.FirebaseSessionsEnabled = false;
      return ios;
    }),
    (android) => {
      AndroidConfig.Manifest.addMetaDataItemToMainApplication(
        AndroidConfig.Manifest.getMainApplicationOrThrow(android.modResults),
        'firebase_sessions_enabled',
        'false',
      );
      return android;
    },
  );

module.exports = withoutSessions;
