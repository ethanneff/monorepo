import { BigButton } from '@/ui/BigButton';
import { Page } from '@/ui/Page';
import { Words } from '@/ui/Words';

type Properties = {
  /** An account with nothing in it, or one that could not be read yet. */
  readonly found: 'empty' | 'waiting';
  readonly isBusy: boolean;
  readonly onBegin: () => void;
  readonly onRetry: () => void;
};

/**
After signing in on a phone that has nothing to show. Nobody can begin anew until
their account was read to the end, or the new start would replace what is in it.
*/
export const SignedIn = ({ found, isBusy, onBegin, onRetry }: Properties) =>
  found === 'empty' ? (
    <Page
      footer={
        <BigButton
          label="Meet your new friend"
          onPress={onBegin}
        />
      }
      header={
        <Words
          title="You’re signed in"
          variant="hero"
        />
      }
    >
      <Words title="This account is empty so far. Your days will be saved in it." />
    </Page>
  ) : (
    <Page
      footer={
        <BigButton
          disabled={isBusy}
          label={isBusy ? 'Loading…' : 'Try again'}
          onPress={onRetry}
        />
      }
      header={
        <Words
          title="Your days aren’t here yet"
          variant="hero"
        />
      }
    >
      <Words title="You’re signed in, but your backup didn’t load. Nothing is lost. Check your connection and try again." />
    </Page>
  );
