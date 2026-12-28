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
      'react-native': {
        analytics_auto_collection_enabled: false,
        messaging_auto_init_enabled: false,
      },
    });
  });

  it('leaves out Firebase’s report of each opening', () => {
    expect(read('app.json')).toMatchObject({
      expo: { plugins: expect.arrayContaining(['@shared/services']) },
    });
  });
});
