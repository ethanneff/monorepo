import { usePreventRemove } from '@react-navigation/native';
import { useCallback, useEffect, useState } from 'react';
import { Keyboard } from 'react-native';
import { useAppNavigation } from '@/navigation/routes';
import { useStretch } from '@/store/store';
import { type Entry } from '@/types';
import { ActionButton } from '@/ui/ActionButton';
import { confirm } from '@/ui/confirm';
import { Field } from '@/ui/Field';
import { Notice } from '@/ui/Notice';
import { Page } from '@/ui/Page';
import { usePageProblem } from '@/ui/usePageProblem';
import { discardDraft, saveDraft } from './editMemory';

type Properties = {
  /** What was typed before and not saved. */
  readonly draft?: string;
  readonly entry: Entry;
  readonly onClose: (isSaved: boolean) => void;
};

/** An iPhone opens the keyboard again once it has stopped a Back. */
const STOPPED_BACK_MS = 150;

export const NoteEditor = ({ draft, entry, onClose }: Properties) => {
  const navigation = useAppNavigation();
  const { id, note = '' } = entry;
  const [text, setText] = useState(draft ?? note);
  const { hasProblem, problem, showProblem } = usePageProblem<'notSaved'>();

  // Another phone can have written about the day meanwhile. The editor then shows
  // both notes, and the draft has to hold both before anything is changed.
  useEffect(() => {
    useStretch.getState().actions.openDraft(id);
  }, [id]);

  const handleChange = useCallback(
    (value: string) => {
      setText(value);
      saveDraft(id, value);
    },
    [id],
  );

  const close = useCallback(
    (isSaved: boolean) => {
      // A page that opens above the keyboard stays scrolled down after it.
      Keyboard.dismiss();
      onClose(isSaved);
    },
    [onClose],
  );

  const handleSave = useCallback(() => {
    if (useStretch.getState().actions.saveNote(id, text) === 'notSaved') {
      showProblem('notSaved');

      return;
    }

    close(true);
  }, [close, id, showProblem, text]);

  const handleCancel = useCallback(async () => {
    const isSure =
      text === note ||
      (await confirm({
        action: 'Discard',
        detail: 'Your note goes back to what it was.',
        isDestructive: true,
        keep: 'Keep writing',
        title: 'Discard your changes?',
      }));

    if (!isSure) {
      return;
    }

    discardDraft(id);
    close(false);
  }, [close, id, note, text]);

  // Back leaves the edit, not the memory. Anything else that leads away, such as
  // a tapped reminder, goes on, and the words stay as a draft.
  usePreventRemove(true, ({ data: { action } }) => {
    if (action.type === 'GO_BACK' || action.type === 'POP') {
      setTimeout(() => {
        void handleCancel();
      }, STOPPED_BACK_MS);
    } else {
      navigation.dispatch(action);
    }
  });

  return (
    <Page
      footer={
        <ActionButton
          onPress={handleSave}
          title={hasProblem ? 'Try again' : 'Save note'}
        />
      }
      second={
        <ActionButton
          kind="quiet"
          onPress={handleCancel}
          title="Cancel"
        />
      }
      title="What do you want to remember?"
    >
      <Field
        defaultValue={text}
        hidesLabel
        kind="note"
        label="Your note"
        onChange={handleChange}
        placeholder="A word, a smell, what someone said"
        startsOpen
      />
      {problem ? (
        <Notice
          text="Your phone couldn’t save this. Everything you wrote is still here."
          tone="error"
        />
      ) : null}
    </Page>
  );
};
