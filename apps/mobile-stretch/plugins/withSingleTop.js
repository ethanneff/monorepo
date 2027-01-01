const { AndroidConfig, withFinalizedMod } = require('expo/config-plugins');

const { Manifest, Paths } = AndroidConfig;

/**
Expo starts the app as `singleTask`. Then a purchase is cancelled when someone
switches to their bank's app to approve it. `singleTop` keeps it waiting, and
still gives links and tapped reminders to the app that is open. It comes last,
because Expo looks for `singleTask` to find where the app's links go.
https://www.revenuecat.com/docs/getting-started/installation/reactnative
*/
const withSingleTop = (config) =>
  withFinalizedMod(config, [
    'android',
    async (android) => {
      const file = await Paths.getAndroidManifestAsync(
        android.modRequest.projectRoot,
      );
      const manifest = await Manifest.readAndroidManifestAsync(file);
      const activity = Manifest.getMainActivityOrThrow(manifest);
      activity.$['android:launchMode'] = 'singleTop';
      await Manifest.writeAndroidManifestAsync(file, manifest);
      return android;
    },
  ]);

module.exports = withSingleTop;
