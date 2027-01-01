import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback, useState } from 'react';
import { Platform } from 'react-native';
import { services } from '@/services';
import { ActionButton } from '@/ui/ActionButton';
import { icons } from '@/ui/icons';
import { ListRow } from '@/ui/ListRow';
import { Notice } from '@/ui/Notice';
import { Page } from '@/ui/Page';
import { usePageProblem } from '@/ui/usePageProblem';
import { shareFolder } from './shareFolder';
import { clearExport, writeExport } from './writeExport';

type Tone = 'error' | 'info';

/** What to say after each end, right above the button that started it. */
const answers = {
  cancelled: {
    text: 'Nothing was saved, because no folder was picked. Your days are still here in Oddquest.',
    tone: 'info',
  },
  done: {
    text: 'Your copy is saved in the folder you picked. It’s named “Oddquest” and today’s date.',
    tone: 'info',
  },
  failed: {
    text: 'The export didn’t work. Check that your phone has free space, then try again.',
    tone: 'error',
  },
  unknown: {
    text: 'If you picked a place, your copy is there. If you closed the window first, nothing was saved.',
    tone: 'info',
  },
} as const satisfies Record<string, { text: string; tone: Tone }>;

const getLead = (): string =>
  Platform.OS === 'android'
    ? 'Everything you made in Oddquest, in one folder. Next, pick a place for it or make a new folder. Android doesn’t allow the very top one.'
    : 'Everything you made in Oddquest, in one folder. Save it where you like.';

export const ExportScreen = () => {
  const [isWorking, setIsWorking] = useState(false);
  const [end, setEnd] = useState<Exclude<keyof typeof answers, 'failed'>>();
  const { clearProblem, problem, showProblem } = usePageProblem<'failed'>();
  const result = problem ?? end;
  const answer = result && answers[result];

  const handleExport = useCallback(async () => {
    clearProblem();
    setEnd(undefined);
    setIsWorking(true);

    try {
      const next = await shareFolder(writeExport());

      clearExport();
      setEnd(next);
    } catch {
      // The error itself can name a photo.
      services.errors.capture(new Error('Oddquest could not export'));
      showProblem('failed');
    }

    setIsWorking(false);
  }, [clearProblem, showProblem]);

  return (
    <Page
      footer={
        <ActionButton
          loading={isWorking}
          onPress={handleExport}
          title="Export my days"
        />
      }
      lead={getLead()}
      title="Take your days with you"
    >
      {answer ? (
        <Notice
          isNew
          text={answer.text}
          tone={answer.tone}
        />
      ) : null}
      <View gap={spacing.$8}>
        <ListRow
          detail="Every challenge you finished, your notes, your points, and your days in a row. Opens in any browser."
          icon={icons.reading}
          title="A page to read"
        />
        <ListRow
          detail="The ones on this phone, as they are"
          icon={icons.memories}
          title="Your photos"
        />
        <ListRow
          detail="Everything as data (JSON), for another app"
          icon={icons.data}
          title="A data file"
        />
      </View>
    </Page>
  );
};
