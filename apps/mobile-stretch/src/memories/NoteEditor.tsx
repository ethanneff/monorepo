import { Fragment, useCallback, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useStretch } from '@/store/store';
import { type Entry } from '@/types';
import { ActionButton } from '@/ui/ActionButton';
import { confirm } from '@/ui/confirm';
import { Field } from '@/ui/Field';
import { FooterActions } from '@/ui/FooterActions';
import { Notice } from '@/ui/Notice';
import { Page } from '@/ui/Page';
import { discardDraft, saveDraft } from './editMemory';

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

    if (isSure) {
      discardDraft(id);
      onClose();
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
          <FooterActions
            main={
              <ActionButton
                onPress={handleSave}
                title={hasFailed ? 'Try again' : 'Save note'}
              />
            }
            second={
              <ActionButton
                kind="quiet"
                onPress={handleCancel}
                title="Cancel"
              />
            }
          />
        </Fragment>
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
    </Page>
  );
};
