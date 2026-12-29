import { GetStretch } from '@/src/components/GetStretch';
import { PointList } from '@/src/components/PointList';
import { SocialLink } from '@/src/components/SocialLink';
import { StretchIcon } from '@/src/components/StretchIcon';
import { StretchSection } from '@/src/components/StretchSection';
import { StretchShell } from '@/src/components/StretchShell';
import { TextLink } from '@/src/components/TextLink';
import { getStretchMetadata, stretch } from '@/src/utils/stretch';

// eslint-disable-next-line react-refresh/only-export-components
export const metadata = getStretchMetadata({
  description: stretch.description,
  path: '/stretch',
  title: stretch.name,
});

const steps = [
  'See today’s challenge. Not for you? Swap it.',
  'Do it, and add a note or a photo if you like.',
  'Say whether the day felt longer.',
  'Look back on your week and your memories.',
];

const help = [
  {
    answer:
      'On an iPhone, open Settings, tap your name, then Subscriptions. On Android, open Google Play, tap your picture, then Payments & subscriptions. Deleting the app or your account does not cancel it.',
    question: 'Cancel Stretch+',
  },
  {
    answer:
      'Apple and Google handle refunds. Ask at reportaproblem.apple.com, or in Google Play under your order history.',
    question: 'Get a refund',
  },
  {
    answer:
      'On the new phone, use the same store account. In Stretch, open You, then tap Restore purchases.',
    question: 'Stretch+ is missing on a new phone',
  },
  {
    answer:
      'On your old phone, open You and sign in with your email. Sign in with the same one on the new phone. Photos don’t move, so export them first.',
    question: 'Move to a new phone',
  },
  {
    answer:
      'In Stretch, open You, then Daily reminder. Check that it is on, and that your phone’s settings let Stretch send notifications.',
    question: 'The reminder doesn’t come',
  },
];

const StretchPage = () => (
  <StretchShell path="/stretch">
    <div className="space-y-16 sm:space-y-24">
      <header className="space-y-6 sm:space-y-8 max-w-2xl">
        <StretchIcon size={88} />
        <h1 className="text-5xl sm:text-6xl lg:text-7xl font-light tracking-tight">
          {stretch.name}
        </h1>
        <p className="text-lg sm:text-xl text-muted-foreground leading-relaxed">
          Do weeks blur together? Stretch gives you one small challenge a day,
          so today has something new in it. Draw your front door from memory.
          Give the plainest thing on your desk a museum title.
        </p>
        <GetStretch />
      </header>

      <div className="grid gap-12 lg:gap-x-16 lg:grid-cols-2">
        <StretchSection title="How it works">
          <PointList points={steps} />
        </StretchSection>
        <StretchSection title="Good to know">
          <p>
            Stretch is free, and you don’t need an account. Your photos are
            never uploaded, and there are no ads. Stretch+ is an optional
            subscription with more challenges, 30-day journeys, and all your
            memories.
          </p>
          <p>
            Stretch is for adults. It is not a medical device and does not
            diagnose, treat, cure, or prevent any medical condition.
          </p>
        </StretchSection>
      </div>

      <section
        className="space-y-8 sm:space-y-12 scroll-mt-8"
        id="support"
      >
        <h2 className="text-3xl sm:text-4xl font-light">Support</h2>
        <div className="grid gap-8 sm:gap-12 lg:gap-x-16 lg:grid-cols-2">
          {help.map(({ answer, question }) => (
            <div
              className="space-y-2"
              key={question}
            >
              <h3 className="text-lg font-medium">{question}</h3>
              <p className="text-muted-foreground leading-relaxed">{answer}</p>
            </div>
          ))}
          <div className="space-y-2">
            <h3 className="text-lg font-medium">Delete your account</h3>
            <p className="text-muted-foreground leading-relaxed">
              You can do it in the app, or{' '}
              <TextLink url="/stretch/delete-account">
                ask us without the app
              </TextLink>
              .
            </p>
          </div>
        </div>
      </section>

      <section className="grid items-start gap-6 lg:grid-cols-2 lg:gap-x-16">
        <div className="space-y-4">
          <h2 className="text-3xl sm:text-4xl font-light">Write to us</h2>
          <p className="text-muted-foreground leading-relaxed">
            Something else, or something broken? Say what phone you have and
            what happened. Stretch is made by{' '}
            <TextLink url="/">Ethan Neff</TextLink>.
          </p>
        </div>
        <SocialLink
          handle={stretch.email}
          name="Email"
          url={stretch.mailLink}
        />
      </section>
    </div>
  </StretchShell>
);

export default StretchPage;
