import { describe, expect, it, jest } from '@jest/globals';
import { Directory } from 'expo-file-system';
import { Platform } from 'react-native';
import { shareFolder } from '../shareFolder';

describe('saving the export on Android', () => {
  it('starts in Documents, as Android refuses the top folder', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const pick = jest.fn<typeof Directory.pickDirectoryAsync>();
    pick.mockRejectedValue(new Error('cancelled'));
    Object.assign(Directory, { pickDirectoryAsync: pick });

    await expect(shareFolder('file:///phone/Oddquest')).resolves.toBe(
      'cancelled',
    );
    expect(pick).toHaveBeenCalledWith(expect.stringMatching(/Documents$/u));
  });
});
