/// <reference types="node" />
import { describe, expect, it } from '@jest/globals';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const read = (name: string): unknown =>
  JSON.parse(readFileSync(path.join(__dirname, '../..', name), 'utf8'));

// These run before any of our code can ask, so only the native files can stop
// them. The privacy policy says that nothing is counted before a yes.
describe('what starts before the app does', () => {
  it('leaves Firebase off', () => {
    expect(read('firebase.json')).toMatchObject({
      'react-native': { analytics_auto_collection_enabled: false },
    });
  });

  // Google would send these with each count. They stay the same when someone
  // deletes everything, which the privacy policy says no number does.
  it.each([
    'analytics_idfv_collection_enabled',
    'google_analytics_adid_collection_enabled',
    'google_analytics_ssaid_collection_enabled',
  ])('gives Google no number of the phone: %s', (name) => {
    expect(read('firebase.json')).toMatchObject({
      'react-native': { [name]: false },
    });
  });

  // On an iPhone nothing brings Firebase Messaging. On Android the reminders do,
  // and the plugin keeps it quiet.
  it('has no push, and leaves out Firebase’s report of each opening', () => {
    const app = JSON.stringify(read('app.json'));

    expect(app).toContain('"@shared/services"');
    expect(app).not.toMatch(/aps-environment|firebase\/messaging/u);
    expect(JSON.stringify(read('package.json'))).not.toContain(
      'firebase/messaging',
    );
  });

  it('writes both switches into the Android app', () => {
    const plugin = readFileSync(
      path.join(__dirname, '../../../../shared/services/app.plugin.js'),
      'utf8',
    );

    expect(plugin).toContain('firebase_messaging_auto_init_enabled');
    expect(plugin).toContain('firebase_sessions_enabled');
  });
});
