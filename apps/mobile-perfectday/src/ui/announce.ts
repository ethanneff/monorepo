import { AccessibilityInfo } from 'react-native';

/** Says something aloud to people who use a screen reader, and only to them. */
export const announce = (text: string): void => {
  AccessibilityInfo.announceForAccessibility(text);
};
