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
          We delete your account within 30 days of your email, and write back
          when it’s done. Google can take about two months to finish its part.
          After that, we can’t bring it back.
        </p>
        <p>
          Still have the app? Open You, then Delete account. That deletes your
          account right away, and what Stretch keeps for you on that phone.
        </p>
      </StretchSection>

      <StretchSection title="What is deleted">
        <p>Everything your account stores with us:</p>
        <PointList points={getPolicyPoints('What we store if you sign in')} />
        <p>
          We also have Google, PostHog, and RevenueCat delete the usage
          statistics and subscription records they hold under your account’s
          number. PostHog keeps one record for all our apps, so this includes
          what it counted in the others.
        </p>
      </StretchSection>

      <StretchSection title="What is kept, and for how long">
        <p>
          We can’t delete anything on your phones. Each phone you used Stretch
          on keeps its own copy of your days, with your notes and photos, until
          you delete them there too. On that phone, open You, then Delete
          account. If you sign in there again with the same email address, those
          days join your new account.
        </p>
        <p>
          Some things carry only a random number, so we can’t tell which are
          yours. They go away by themselves:
        </p>
        <PointList points={getPolicyPoints('Delete your account and data')} />
        <p>
          Resend keeps the sign-in emails we sent you, with your address, for 30
          days. Google keeps the random number it gave your copy of the app,
          until nobody has opened that copy for about 9 months. Apple and Google
          keep their own records of what you buy.
        </p>
        <p>
          The same sign-in works in the other apps we make. If you use one of
          them, your email address and sign-in stay for that app.
        </p>
      </StretchSection>

      <StretchSection title="Cancel Stretch+ yourself">
        <p>
          Deleting your account does not cancel a subscription. If it goes on,
          RevenueCat starts a new record of it, without your account’s number.
          Cancel it in{' '}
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
        <p>
          If you bought Stretch+, send us the order number on your receipt from
          Apple or Google. We use it to find and delete RevenueCat’s record.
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
