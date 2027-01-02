import { BestDayYetShell } from '@/src/components/BestDayYetShell';
import { OddquestSection } from '@/src/components/OddquestSection';
import { PointList } from '@/src/components/PointList';
import { SocialLink } from '@/src/components/SocialLink';
import { bestDayYet, getBestDayYetMetadata } from '@/src/utils/bestdayyet';

// eslint-disable-next-line react-refresh/only-export-components
export const metadata = getBestDayYetMetadata({
  description: bestDayYet.description,
  path: '/bestdayyet',
  title: bestDayYet.name,
});

const steps = [
  'Start with two small steps, such as opening the curtains and drinking water.',
  'Tick them, and your little sun grows.',
  'When a block runs well, one more joins.',
  'Once a week, change one thing that doesn’t work.',
];

const help = [
  'Plus is missing on a new phone: open You, then See Plus, then Restore.',
  'Cancel Plus: open You, then Plus. Deleting the app does not cancel it.',
  'Get a refund: ask at reportaproblem.apple.com, or in Google Play under your order history.',
  'Move to a new phone: sign in with your email on the old one, then with the same email on the new one.',
  'No reminder comes: open You, then Reminders, and check that your phone lets the app send notifications.',
];

const BestDayYetPage = () => (
  <BestDayYetShell path="/bestdayyet">
    <div className="space-y-16">
      <header className="space-y-6 max-w-2xl">
        <h1 className="text-5xl sm:text-6xl font-light tracking-tight">
          {bestDayYet.name}
        </h1>
        <p className="text-lg sm:text-xl text-muted-foreground leading-relaxed">
          {bestDayYet.description} Coming to iPhone and Android.
        </p>
      </header>
      <div className="grid gap-12 lg:gap-x-16 lg:grid-cols-2">
        <OddquestSection title="How it works">
          <PointList points={steps} />
        </OddquestSection>
        <OddquestSection title="Support">
          <PointList points={help} />
        </OddquestSection>
      </div>
      <OddquestSection title="Good to know">
        <p>
          One block at a time is free, and you don’t need an account. There are
          no ads. Plus is optional and opens the rest of your day.
        </p>
        <p>
          Best Day Yet is not a medical device and gives no medical advice. Ask
          a doctor before you start to exercise if you have a health problem.
        </p>
      </OddquestSection>
      <SocialLink
        handle={bestDayYet.email}
        name="Email"
        url={bestDayYet.mailLink}
      />
    </div>
  </BestDayYetShell>
);

export default BestDayYetPage;
