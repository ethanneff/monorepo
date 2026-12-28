import { useCallback, useState } from 'react';
import { ActionButton } from '@/ui/ActionButton';
import { ChallengeCard } from '@/ui/ChallengeCard';
import { FooterActions } from '@/ui/FooterActions';
import { Page } from '@/ui/Page';

const noop = () => undefined;

/** Today, before and after the reveal. */
export const ExampleChallenge = () => {
  const [isOpen, setIsOpen] = useState(false);

  const handleOpen = useCallback(() => {
    setIsOpen(true);
  }, []);

  return (
    <Page
      footer={
        isOpen ? (
          <FooterActions
            main={
              <ActionButton
                onPress={noop}
                title="Done it"
              />
            }
            second={
              <ActionButton
                kind="quiet"
                onPress={noop}
                title="Swap it for another"
              />
            }
          />
        ) : (
          <ActionButton
            onPress={handleOpen}
            title="Show me today’s"
          />
        )
      }
    >
      <ChallengeCard
        category="social"
        fills
        isOpen={isOpen}
        minutes={10}
        text="Ask a friend, relative, or coworker to teach you something in ten minutes that they can do and you can’t."
      />
    </Page>
  );
};
