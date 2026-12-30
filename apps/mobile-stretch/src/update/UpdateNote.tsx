import { NoteCard } from '@/today/NoteCard';
import { Notice } from '@/ui/Notice';
import { putOffUpdate, useUpdate } from './update';
import { useStoreLink } from './useStoreLink';

/** Suggests an update, until someone puts off that version. */
export const UpdateNote = () => {
  const { putOff, update } = useUpdate();
  const { openStore, problem } = useStoreLink(update?.storeUrl ?? '');

  return update?.status === 'optional' && update.latest !== putOff ? (
    <NoteCard
      actions={[
        { onPress: openStore, title: 'Update' },
        { onPress: putOffUpdate, title: 'Not now' },
      ]}
      text="It’s free, and everything you saved stays."
      title="A new version of Oddquest is ready"
    >
      {problem === undefined ? null : (
        <Notice
          text={problem}
          tone="error"
        />
      )}
    </NoteCard>
  ) : null;
};
