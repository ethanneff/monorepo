// Made from legal/privacy.md by generate.ts. Change that file instead.
import { type LegalPage } from './types';

export const privacy: LegalPage = {
  sections: [
    {
      blocks: [
        [
          'You can use Oddquest without an account. Then what you write stays on your phone.',
          'Your photos are never uploaded.',
          'There are no ads. We don’t sell your data or follow you across other apps.',
          'We count how Oddquest is used only if you say yes, and you can change your mind at any time.',
        ],
        'Oddquest is made by [TO FILL IN: company name]. “We” and “us” in this policy mean that company.',
      ],
      title: 'The short version',
    },
    {
      blocks: [
        'Oddquest keeps your choices, challenges, answers, notes, photos, and progress on your phone. We can’t see them there.',
        'If you sign in, your phone keeps your email address with your days, also after you sign out and leave them there. That way they come back only for that address. It goes when the days are deleted.',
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
          'what you asked to have made easier: hearing, moving, seeing, or standing, if you picked any',
          'whether you work with others and whether you’re up early, if you told us',
          'your answers about how fast your weeks went, and your reminder time',
        ],
        'This is encrypted on its way to our server. It is not end-to-end encrypted, so we could read it. We don’t, unless you ask us for help with it or the law requires it.',
        'The same sign-in works in the other apps we make. They can’t see what you wrote in Oddquest.',
      ],
      title: 'What we store if you sign in',
    },
    {
      blocks: [
        'After your first challenge, Oddquest asks whether it may count how you use it. Nothing is counted unless you say yes, not even that you opened the app. Until you answer, counts wait in the app’s memory and are never saved. A yes sends them, and a no deletes them.',
        'If you say yes, Oddquest counts things like opening the app, finishing or swapping a challenge, viewing your weekly recap, and viewing or buying Oddquest+. If you tell us why you left Oddquest+, it includes the reason you pick. It never includes your notes, your photos, or how your days and weeks felt.',
        'Each count comes with a random number for this copy of the app, the type of phone, its system and language, the app’s version, and your rough location, such as your city, worked out from your internet address. If you’re signed in, it also comes with your account’s number, not your email.',
        'To change your answer, open You and turn usage statistics on or off. Once they are off, Oddquest counts nothing more.',
        'The answer is yours, not the phone’s. When you sign out or delete everything, Oddquest forgets it, takes a new random number, and asks the next person again.',
      ],
      title: 'What we count',
    },
    {
      blocks: [
        'Oddquest can’t work without a few requests. It makes them when you open it, whatever you answered about usage statistics, and we don’t use them to count you.',
        [
          'Our server at Supabase: whether there is an update. It hears the app’s version and whether you have an iPhone or an Android phone. We count how often each version asks, but not who asked. If you’re signed in, your progress is saved there too.',
          'RevenueCat: whether you have Oddquest+. It hears a random number or your account’s number, the type of phone, its system and language, the app’s version, and your store’s country. On an iPhone it also hears a number Apple gives to our apps on that phone.',
          'Google Firebase: how to send crash reports. It hears a random number for this copy of the app, the type of phone, its system and language, and which app it is.',
        ],
        'Each of them also sees your internet address, as every server you reach does.',
      ],
      title: 'What Oddquest asks for when you open it',
    },
    {
      blocks: [
        'If Oddquest crashes or fails, it sends a report to Google Firebase and Sentry so we can fix it. It says what went wrong and where in the app, what the app did just before, the type of phone, its system, the app’s version, and a random number for this copy of the app.',
        'The report leaves out your account’s number and your email, so we can’t tell that it’s about you. We build it to leave out what you write too. Reports are sent whether or not usage statistics are on, and you can’t turn them off.',
      ],
      title: 'When something breaks',
    },
    {
      blocks: [
        'Apple or Google takes your payment. We never see your card.',
        'RevenueCat keeps a record of your subscription for us: the plan, its dates, the price, the store’s country, and a random number or your account’s number. We use it to turn on Oddquest+ and to see how many people subscribe. RevenueCat doesn’t pass it on to the companies that count usage.',
      ],
      title: 'When you buy Oddquest+',
    },
    {
      blocks: [
        'Oddquest asks for these only when you choose something that needs them, and works without them.',
        [
          'Camera: to take a photo for a memory.',
          'Photos: to add one you pick. Oddquest doesn’t look at the rest.',
          'Notifications: for your daily reminder, and to tell you before a trial ends. Your phone makes these itself. We send none.',
        ],
      ],
      title: 'What your phone asks you',
    },
    {
      blocks: [
        'In some places the law has app makers check with Apple or Google whether someone is an adult. If you live in one, Oddquest asks them for your age range, about once a year. Apple, Google, or your phone may ask you first.',
        'We only look at whether you’re 18 or older. Your phone keeps the day you passed. Your age range is not kept, and never sent to us or anyone else.',
      ],
      title: 'If the law where you live asks for your age',
    },
    {
      blocks: [
        'These companies handle data for us, only to do this work:',
        [
          'Supabase: accounts, saved progress, and app updates',
          'Resend: sign-in emails',
          'Google Firebase: crash reports, and usage statistics if you say yes',
          'PostHog: usage statistics if you say yes',
          'Sentry: error reports',
          'RevenueCat: subscriptions',
        ],
        'We require them to protect your data at least as well as this policy does. They may handle it in the United States and other countries.',
        'We share data with anyone else only if the law requires it, or if someone takes over Oddquest and keeps to this policy.',
      ],
      title: 'Who helps us',
    },
    {
      blocks: [
        [
          'On your phone: until you delete it, or delete the app.',
          'In your account: until you delete the account.',
          'Sign-in emails, with your address, at Resend: 30 days.',
          'Error reports: about 90 days.',
          'Usage statistics: up to 14 months, or until you delete your account.',
          'Subscription records at RevenueCat: until you delete your account. Without an account, until you ask us.',
          'The random number Google gives this copy of the app: until nobody has opened it for about 9 months.',
        ],
      ],
      title: 'How long we keep it',
    },
    {
      blocks: [
        'You can delete your account in the app: open You, then Delete account. This removes your account’s saved progress from our server and what Oddquest keeps for you on this phone. If you use another app we make, your sign-in stays for that app.',
        'Another phone you used Oddquest on keeps its own copy of your days, with your notes and photos, until you delete them there too. On that phone, open You, then Delete account. If you sign in there again with the same email address, those days join your new account. Opening Oddquest there after you deleted your account can also make a new record under the old number at RevenueCat, and at Google and PostHog if you said yes to statistics. It holds nothing you wrote. To avoid it, delete Oddquest from that phone before you open it again.',
        'If someone else signed out on a phone and kept their days there, those days stay on it when you delete your account. Without an account, Delete everything removes all that Oddquest keeps on the phone, theirs too, and says so first.',
        'We then ask Google, PostHog, and RevenueCat to delete what they hold under your account’s number. PostHog and RevenueCat usually do it within days, and Google within about two months. If one of them doesn’t confirm it, we delete it there ourselves within 30 days. PostHog keeps one record for all our apps, so this also deletes what it counted in the others.',
        'If you no longer have the app, write to mail@eneff.com from the email address of your account. We’ll delete it within 30 days.',
        'Some things carry only a random number, so we can’t tell which are yours. They go away by themselves:',
        [
          'error reports, after about 90 days',
          'usage statistics from before you signed in, or without an account, after 14 months at most',
        ],
        'Resend keeps the sign-in emails we sent you, with your address, for 30 days. Then they go away by themselves too.',
        'If you bought Oddquest+ without an account, write to us with the order number on your receipt from Apple or Google. We’ll use it to find and delete RevenueCat’s record. Apple and Google keep their own records of what you buy.',
        'Deleting your account does not cancel a subscription. Cancel that in your store account. If a plan goes on, RevenueCat starts a new record of it, without your account’s number.',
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
        'Oddquest is for adults. We don’t knowingly keep data about anyone under 18. If you think we do, write to us and we’ll delete it.',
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
      blocks: ['Questions about privacy go to mail@eneff.com.'],
      title: 'Contact',
    },
  ],
  title: 'Privacy policy',
  updated: 'December 30, 2026',
};
