// Made from legal/privacy.md by generate.ts. Change that file instead.
import { type LegalPage } from './types';

export const privacy: LegalPage = {
  sections: [
    {
      blocks: [
        [
          'You can use Stretch without an account. Then what you write stays on your phone.',
          'Your photos are never uploaded.',
          'There are no ads. We don’t sell your data or follow you across other apps.',
          'We count how Stretch is used only if you say yes, and you can change your mind at any time.',
        ],
        'Stretch is made by Ethan Neff. “We” and “us” in this policy mean Ethan Neff.',
      ],
      title: 'The short version',
    },
    {
      blocks: [
        'Stretch keeps your choices, challenges, answers, notes, photos, and progress on your phone. We can’t see them there.',
        'A photo leaves your phone only when you share or export it yourself.',
        'Your phone’s own backup, such as iCloud or Google backup, may hold a copy. You control that in your phone’s settings.',
      ],
      title: 'What stays on your phone',
    },
    {
      blocks: [
        'An account backs up your progress and brings it to another phone. We then store:',
        [
          'your email address, which we use to send your sign-in code',
          'your challenges and journey, with their dates, your notes, how long each day felt, and whether a day has a photo',
          'your interests, comfort level, and what you asked to leave out',
          'your answers about how fast your weeks went, and your reminder time',
          'a code that lets us send notifications to your phone, if you allowed them',
        ],
        'This is encrypted on its way to our server. It is not end-to-end encrypted, so we could read it. We don’t, unless you ask us for help with it or the law requires it.',
        'The same sign-in works in the other apps we make. They can’t see what you wrote in Stretch.',
      ],
      title: 'What we store if you sign in',
    },
    {
      blocks: [
        'After your first challenge, Stretch asks whether it may count how you use it. Nothing is sent unless you say yes. Until you answer, counts wait in the app’s memory and are never saved. A yes sends them, and a no deletes them.',
        'If you say yes, Stretch counts things like opening the app, finishing or swapping a challenge, viewing your weekly recap, and viewing or buying Stretch+. If you tell us why you left Stretch+, it includes the reason you pick. It never includes your notes, your photos, or how your days and weeks felt.',
        'Each count comes with a random number for this copy of the app, the type of phone, its system and language, the app’s version, and your rough location, such as your city, worked out from your internet address. If you’re signed in, it also comes with your account’s number, not your email.',
        'To change your answer, open You and turn usage statistics on or off. Once they are off, Stretch counts nothing more. Subscriptions are the one exception. See “When you buy Stretch+”.',
      ],
      title: 'What we count',
    },
    {
      blocks: [
        'If Stretch crashes or fails, it sends a report so we can fix it. It says what went wrong and where in the app, and includes the type of phone, its system, the app’s version, your internet address, a random number for this copy of the app, and your account’s number if you’re signed in.',
        'We build these reports to leave out what you write. They are sent whether or not usage statistics are on.',
      ],
      title: 'When something breaks',
    },
    {
      blocks: [
        'Apple or Google takes your payment. We never see your card.',
        'RevenueCat keeps a record of your subscription for us: the plan, its dates, the store’s country, and a random number or your account’s number. We use it to turn on Stretch+ and to see how many people subscribe.',
        'RevenueCat also tells PostHog when a trial or subscription starts, renews, is cancelled, is refunded, or ends, with the plan, the price, and the same number. This happens for everyone who subscribes, also when usage statistics are off.',
      ],
      title: 'When you buy Stretch+',
    },
    {
      blocks: [
        'Stretch asks for these only when you choose something that needs them, and works without them.',
        [
          'Camera: to take a photo for a memory.',
          'Photos: to add one you pick. Stretch doesn’t look at the rest.',
          'Notifications: for your daily reminder, and to tell you before a trial ends.',
        ],
      ],
      title: 'What your phone asks you',
    },
    {
      blocks: [
        'These companies handle data for us, only to do this work:',
        [
          'Supabase: accounts, saved progress, and app updates',
          'Resend: sign-in emails',
          'Google Firebase: usage statistics, crash reports, and notifications',
          'PostHog: usage statistics and subscription records',
          'Sentry: error reports',
          'RevenueCat: subscriptions',
        ],
        'We require them to protect your data at least as well as this policy does. They may handle it in the United States and other countries.',
        'We share data with anyone else only if the law requires it, or if someone takes over Stretch and keeps to this policy.',
      ],
      title: 'Who helps us',
    },
    {
      blocks: [
        [
          'On your phone: until you delete it, or delete the app.',
          'In your account: until you delete the account.',
          'Error reports: about 90 days.',
          'Usage statistics: until they are no longer useful to us, or you ask us to delete yours.',
          'Purchase records: as long as tax and accounting law requires.',
        ],
      ],
      title: 'How long we keep it',
    },
    {
      blocks: [
        'You can delete your account in the app: open You, then Delete account. This removes your account’s saved progress from our server and everything Stretch keeps on this phone. If you use another app we make, your sign-in stays for that app.',
        'If you no longer have the app, write to ethan.t.neff@gmail.com from the email address of your account. We’ll delete it within 30 days.',
        'Usage statistics, error reports, and purchase records are kept apart from your account. Ask us at the same address to delete those that we don’t have to keep.',
        'Deleting your account does not cancel a subscription. Cancel that in your store account.',
        'When you delete one memory, its note and photo are gone. We keep its date and challenge, so your other phones know to remove it and you don’t get the same challenge again soon.',
      ],
      title: 'Delete your account and data',
    },
    {
      blocks: [
        'You can export what you wrote at any time: open You, then Export. You can also ask us what we hold about you, and to correct it, delete it, or stop using it. We answer within 30 days, and never treat you differently for asking.',
        'If you’re not happy with our answer, you can complain to the privacy authority where you live.',
      ],
      title: 'Your rights',
    },
    {
      blocks: [
        'Stretch is for adults. We don’t knowingly keep data about anyone under 18. If you think we do, write to us and we’ll delete it.',
      ],
      title: 'Age',
    },
    {
      blocks: [
        'If we change how we use your data, we’ll update this policy and tell you in the app before the change starts.',
      ],
      title: 'Changes',
    },
    {
      blocks: [
        'Questions about privacy go to Ethan Neff at ethan.t.neff@gmail.com.',
      ],
      title: 'Contact',
    },
  ],
  title: 'Privacy policy',
  updated: 'December 28, 2026',
};
