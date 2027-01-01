import { NoteCard } from '@/today/NoteCard';
import { Notice } from '@/ui/Notice';
import { type Update } from './types';
import { putOffUpdate } from './update';
import { useStoreLink } from './useStoreLink';

/** Suggests an update. */
export const UpdateNote = ({ update }: { readonly update: Update }) => {
  const { openStore, problem } = useStoreLink(update.storeUrl);

  return (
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
  );
};
