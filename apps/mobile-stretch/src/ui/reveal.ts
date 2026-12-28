import { createContext } from 'react';
import { type HostInstance } from 'react-native';

/** Scrolls the page until all of a part shows between its top and its footer. */
export const RevealContext = createContext<(part: HostInstance | null) => void>(
  () => undefined,
);
