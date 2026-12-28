const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

/**
Expo starts the app as `singleTask`. Then a purchase is cancelled when someone
switches to their bank's app to approve it. `singleTop` keeps it waiting, and
still gives links and tapped reminders to the app that is open.
https://www.revenuecat.com/docs/getting-started/installation/reactnative
*/
const withSingleTop = (config) =>
  withAndroidManifest(config, (android) => {
    const activity = AndroidConfig.Manifest.getMainActivityOrThrow(
      android.modResults,
    );
    activity.$['android:launchMode'] = 'singleTop';
    return android;
  });

module.exports = withSingleTop;
