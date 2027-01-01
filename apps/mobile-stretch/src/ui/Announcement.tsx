import { useEffect } from 'react';
import { AccessibilityInfo } from 'react-native';

/** Tells a screen reader about something that appeared. iPhones don't do it alone. */
export const Announcement = ({ text }: { readonly text: string }) => {
  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(text);
  }, [text]);

  return null;
};
