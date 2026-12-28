import { Fragment, useCallback, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useStretch } from '@/store/store';
import { type Entry } from '@/types';
import { ActionButton } from '@/ui/ActionButton';
import { ask } from '@/ui/ask';
import { Notice } from '@/ui/Notice';
import { Page } from '@/ui/Page';
import { discardDraft, saveDraft } from './editMemory';
import { NoteField } from './NoteField';

type Properties = {
  /** What was typed before and not saved. */
  readonly draft?: string;
  readonly entry: Entry;
  readonly onClose: () => void;
};

export const NoteEditor = ({ draft, entry, onClose }: Properties) => {
  const { id, note = '' } = entry;
  const [text, setText] = useState(draft ?? note);
  const [hasFailed, setHasFailed] = useState(false);

  const handleChange = useCallback(
    (value: string) => {
      setText(value);
      saveDraft(id, value);
    },
    [id],
  );

  const handleSave = useCallback(() => {
    if (useStretch.getState().actions.saveNote(id, text) === 'notSaved') {
      setHasFailed(true);

      return;
    }

    AccessibilityInfo.announceForAccessibility('Note saved');
    onClose();
  }, [id, onClose, text]);

  const handleCancel = useCallback(() => {
    const close = () => {
      discardDraft(id);
      onClose();
    };

    if (text === note) {
      close();
    } else {
      ask({
        action: 'Discard',
        detail: 'Your note goes back to what it was.',
        keep: 'Keep writing',
        onConfirm: close,
        title: 'Discard your changes?',
      });
    }
  }, [id, note, onClose, text]);

  return (
    <Page
      footer={
        <Fragment>
          {hasFailed ? (
            <Notice
              text="Your phone couldn’t save this. Everything you wrote is still here."
              tone="error"
            />
          ) : null}
          <ActionButton
            onPress={handleSave}
            title={hasFailed ? 'Try again' : 'Save note'}
          />
          <ActionButton
            kind="quiet"
            onPress={handleCancel}
            title="Cancel"
          />
        </Fragment>
      }
      title="What do you want to remember?"
    >
      <NoteField
        defaultValue={text}
        onChangeText={handleChange}
      />
    </Page>
  );
};
