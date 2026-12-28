import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback, useState } from 'react';
import { services } from '@/services';
import { ActionButton } from '@/ui/ActionButton';
import { ListRow } from '@/ui/ListRow';
import { Notice } from '@/ui/Notice';
import { Page } from '@/ui/Page';
import { shareFolder } from './shareFolder';
import { clearExport, writeExport } from './writeExport';

export const ExportScreen = () => {
  const [state, setState] = useState<'failed' | 'idle' | 'working'>('idle');

  const handleExport = useCallback(async () => {
    setState('working');

    try {
      await shareFolder(writeExport());
      clearExport();
      setState('idle');
    } catch {
      // The error itself can name a photo.
      services.errors.capture(new Error('Stretch could not export'));
      setState('failed');
    }
  }, []);

  return (
    <Page
      footer={
        <ActionButton
          loading={state === 'working'}
          onPress={handleExport}
          title="Export my days"
        />
      }
      lead="Everything you made in Stretch, in one folder. Save it where you like."
      title="Take your days with you"
    >
      <View gap={spacing.$8}>
        <ListRow
          detail="Every challenge you finished, with your notes. Opens in any browser."
          icon="book-open-page-variant-outline"
          title="A page to read"
        />
        <ListRow
          detail="The ones on this phone, as they are"
          icon="image-multiple-outline"
          title="Your photos"
        />
        <ListRow
          detail="Everything as data (JSON), for another app"
          icon="code-json"
          title="A data file"
        />
      </View>
      {state === 'failed' ? (
        <Notice
          text="The export didn’t work. Check that your phone has free space, then try again."
          tone="error"
        />
      ) : null}
    </Page>
  );
};
