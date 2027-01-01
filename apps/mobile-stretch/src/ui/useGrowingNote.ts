import { type RefObject, use, useCallback, useRef } from 'react';
import {
  type HostInstance,
  type TextInputSelectionChangeEvent,
} from 'react-native';
import { RevealContext } from './reveal';

type Options = {
  isFocused: boolean;
  isNote: boolean;
  partRef: RefObject<HostInstance | null>;
  text: string;
};

/** Takes the page along while a note grows, also without a keyboard on screen. */
export const useGrowingNote = ({
  isFocused,
  isNote,
  partRef,
  text,
}: Options) => {
  const { end } = use(RevealContext);
  const caretRef = useRef(0);

  const onSelectionChange = useCallback(
    ({ nativeEvent }: TextInputSelectionChangeEvent) => {
      caretRef.current = nativeEvent.selection.end;
    },
    [],
  );

  // The news of where the caret is can come after the last letter.
  const onLayout = useCallback(() => {
    if (isFocused && caretRef.current >= text.length - 1) end(partRef.current);
  }, [end, isFocused, partRef, text]);

  return isNote ? { onLayout, onSelectionChange } : {};
};
