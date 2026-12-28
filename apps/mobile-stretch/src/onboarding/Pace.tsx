import { useStretch } from '@/store/store';
import { type Rating } from '@/types';
import { ActionButton } from '@/ui/ActionButton';
import { ChangeAnnouncement } from '@/ui/ChangeAnnouncement';
import { Page } from '@/ui/Page';
import { RatingScale } from '@/ui/RatingScale';
import { Words } from '@/ui/Words';
import { useStep } from './useStep';

const TITLE = 'How fast did last week go by?';

const getAnswer = (pace: Rating): string => {
  if (pace <= 2) {
    return 'Weeks that look alike tend to do that. Let’s put something new in the next one.';
  }

  return pace === 3
    ? 'Somewhere in between. Let’s see what a few new things do to it.'
    : 'Good, it had room in it. Let’s keep that up.';
};

const handleChange = (pace: Rating) => {
  useStretch.getState().actions.setStartingPace(pace);
};

export const PaceScreen = () => {
  const pace = useStretch(({ paces }) => paces.at(0)?.pace);
  const moveOn = useStep('pace');
  const answer = pace && getAnswer(pace);

  return (
    <Page
      footer={
        <ActionButton
          disabled={pace === undefined}
          onPress={moveOn}
          title="Continue"
        />
      }
      isQuestion
      lead="Your starting point. Each week we’ll show you what changed."
      title={TITLE}
    >
      <RatingScale
        accessibilityLabel={TITLE}
        high="It felt long"
        low="It flew by"
        onChange={handleChange}
        value={pace}
      />
      <ChangeAnnouncement text={answer} />
      {answer ? <Words title={answer} /> : null}
    </Page>
  );
};
