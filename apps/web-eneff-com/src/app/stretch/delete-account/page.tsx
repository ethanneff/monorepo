import { PointList } from '@/src/components/PointList';
import { StretchSection } from '@/src/components/StretchSection';
import { StretchShell } from '@/src/components/StretchShell';
import { TextLink } from '@/src/components/TextLink';
import { getPolicyPoints } from '@/src/utils/readLegal';
import { getStretchMetadata, stretch } from '@/src/utils/stretch';

// eslint-disable-next-line react-refresh/only-export-components
export const metadata = getStretchMetadata({
  description:
    'Ask us to delete your Stretch account, with or without the app. What is deleted, what is kept, and how long it takes.',
  path: '/stretch/delete-account',
  title: 'Stretch - Delete your account',
});

// The policy also says how long the phone and the account keep things.
const kept = getPolicyPoints('How long we keep it').filter(
  (point) => !/^(?:In your account|On your phone):/u.test(point),
);

const DeleteAccountPage = () => (
  <StretchShell path="/stretch/delete-account">
    <div className="max-w-2xl space-y-10 sm:space-y-12">
      <header className="space-y-6">
        <h1 className="text-4xl sm:text-5xl font-light tracking-tight">
          Delete your Stretch account
        </h1>
        <p className="text-lg text-muted-foreground leading-relaxed">
          You don’t need the app for this. Send us an email from the address you
          sign in to Stretch with, so we know the account is yours.
        </p>
        <a
          className="inline-block rounded-lg bg-primary text-primary-foreground px-6 py-3 hover:opacity-90 transition-opacity duration-300"
          href={stretch.deletionLink}
        >
          Ask us by email
        </a>
        <p className="text-muted-foreground leading-relaxed">
          If the button does nothing, write “Delete my Stretch account” to{' '}
          <span className="text-foreground break-words">{stretch.email}</span>.
        </p>
      </header>

      <StretchSection title="How long it takes">
        <p>
          We delete it within 30 days of your email, and write back when it’s
          done. Nobody can bring it back after that, and that includes us.
        </p>
        <p>
          Still have the app? Open You, then Delete account. That works right
          away, and also deletes everything Stretch keeps on that phone.
        </p>
      </StretchSection>

      <StretchSection title="What we delete">
        <p>Everything your account stores with us:</p>
        <PointList points={getPolicyPoints('What we store if you sign in')} />
      </StretchSection>

      <StretchSection title="What we keep, and for how long">
        <PointList points={kept} />
        <p>
          These records are kept apart from your account. We also delete the
          ones we don’t have to keep, if you ask for it in your email.
        </p>
        <p>
          The same sign-in works in the other apps we make. If you use one of
          them, your email address and sign-in stay for that app.
        </p>
      </StretchSection>

      <StretchSection title="Cancel Stretch+ yourself">
        <p>
          Deleting your account does not cancel a subscription. Cancel it in{' '}
          <TextLink url="https://apps.apple.com/account/subscriptions">
            your Apple subscriptions
          </TextLink>{' '}
          or{' '}
          <TextLink url="https://play.google.com/store/account/subscriptions">
            your Google Play subscriptions
          </TextLink>
          .
        </p>
      </StretchSection>

      <StretchSection title="If you never signed in">
        <p>
          Then you have no account, and what you wrote is only on your phone.
          Delete the app to remove it. Your phone’s own backup may hold a copy.
        </p>
      </StretchSection>

      <p className="text-muted-foreground leading-relaxed">
        Stretch is made by Ethan Neff. More is in the{' '}
        <TextLink url="/stretch/privacy">privacy policy</TextLink>.
      </p>
    </div>
  </StretchShell>
);

export default DeleteAccountPage;
