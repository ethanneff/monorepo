import { createContext } from 'react';
import { type HostInstance } from 'react-native';

export type Reveal = {
  /** Whether the footer cuts through a part, or hides it. */
  cuts: (part: HostInstance | null) => boolean;
  /** Goes to the end of a part, where someone is typing. */
  end: (part: HostInstance | null) => void;
  /** Keeps a part in view while the keyboard and the footer move, until `null`. */
  follow: (part: HostInstance | null) => void;
  /** Scrolls until all of a part shows above the footer. */
  show: (part: HostInstance | null) => void;
  /** Goes to a part that replaced another: its start comes into the upper half. */
  start: (part: HostInstance | null) => void;
  /** Calls back each time the page gets more or less room. Returns how to stop. */
  watch: (listener: () => void) => () => void;
};

const nothing = () => undefined;

/** How a part of a page brings itself into view. */
export const RevealContext = createContext<Reveal>({
  cuts: () => false,
  end: nothing,
  follow: nothing,
  show: nothing,
  start: nothing,
  watch: () => nothing,
});
