import { BestDayYetShell } from '@/src/components/BestDayYetShell';
import { OddquestSection } from '@/src/components/OddquestSection';
import { PointList } from '@/src/components/PointList';
import { TextLink } from '@/src/components/TextLink';
import {
  BEST_DAY_YET,
  bestDayYet,
  getBestDayYetMetadata,
} from '@/src/utils/bestdayyet';
import { getPolicyPoints } from '@/src/utils/readLegal';

// eslint-disable-next-line react-refresh/only-export-components
export const metadata = getBestDayYetMetadata({
  description:
    'Ask us to delete your Best Day Yet account, with or without the app.',
  path: '/bestdayyet/delete-account',
  title: 'Best Day Yet - Delete your account',
});

const DeleteAccountPage = () => (
  <BestDayYetShell path="/bestdayyet/delete-account">
    <div className="max-w-2xl space-y-10 sm:space-y-12">
      <header className="space-y-6">
        <h1 className="text-4xl sm:text-5xl font-light tracking-tight">
          Delete your Best Day Yet account
        </h1>
        <p className="text-lg text-muted-foreground leading-relaxed">
          You don’t need the app for this. Send us an email from the address you
          sign in with, so we know the account is yours.
        </p>
        <a
          className="inline-block rounded-lg bg-primary text-primary-foreground px-6 py-3 hover:opacity-90 transition-opacity duration-300"
          href={bestDayYet.deletionLink}
        >
          Ask us by email
        </a>
        <p className="text-muted-foreground leading-relaxed">
          If the button does nothing, write “Delete my Best Day Yet account” to{' '}
          <span className="text-foreground break-words">
            {bestDayYet.email}
          </span>
          .
        </p>
      </header>
      <OddquestSection title="How long it takes">
        <p>
          We delete your account within 30 days of your email, and write back
          when it’s done. Still have the app? Open You, then Delete everything.
          That works right away.
        </p>
      </OddquestSection>
      <OddquestSection title="What is deleted">
        <PointList
          points={getPolicyPoints('What we store if you sign in', BEST_DAY_YET)}
        />
      </OddquestSection>
      <OddquestSection title="What is kept">
        <p>
          Each phone you used keeps its own copy until you delete it there too.
          Resend keeps the sign-in emails we sent you, with your address, for 30
          days. If you use another app we make, your sign-in stays for that app.
        </p>
      </OddquestSection>
      <OddquestSection title="Cancel Plus yourself">
        <p>
          Deleting your account does not cancel a subscription. Do that in{' '}
          <TextLink url="https://apps.apple.com/account/subscriptions">
            your Apple subscriptions
          </TextLink>{' '}
          or{' '}
          <TextLink url="https://play.google.com/store/account/subscriptions">
            your Google Play subscriptions
          </TextLink>
          .
        </p>
      </OddquestSection>
    </div>
  </BestDayYetShell>
);

export default DeleteAccountPage;
