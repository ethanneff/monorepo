/** What a reminder says. A lock screen is public, so it names nothing private. */
export type ReminderText = { body: string; title: string };

/** For any day. Each is true whatever the challenge turns out to be. */
export const everyday: ReminderText[] = [
  {
    body: 'The doing takes fifteen minutes at most, and often much less.',
    title: 'Something new for today',
  },
  {
    body: 'Open it when you have a few minutes to yourself.',
    title: 'Today’s challenge is here',
  },
  {
    body: 'Creative, social, or something else? There’s one way to find out.',
    title: 'A small surprise is waiting',
  },
  {
    body: 'One thing you wouldn’t have done otherwise. That’s all.',
    title: 'Give today its own story',
  },
  {
    body: 'Have a look now, and do it whenever it suits you.',
    title: 'Pick a moment today',
  },
  {
    body: 'What will you remember about today? Here’s one idea.',
    title: 'A fresh page',
  },
  {
    body: 'Your next small adventure fits between two other things.',
    title: 'Got a few minutes?',
  },
  {
    body: 'Try one thing today that isn’t on your list.',
    title: 'Off the to-do list',
  },
  {
    body: 'Today’s idea is small, a little odd, and yours to try.',
    title: 'Here’s an odd little idea',
  },
  {
    body: 'A mindful minute, a new place, a good question. See which it is.',
    title: 'What kind of day is it?',
  },
  {
    body: 'New things tend to stay with us. Here’s one for today.',
    title: 'Make one bit of today stick',
  },
  {
    body: 'There’s a door you haven’t opened yet. It’s a small one.',
    title: 'Behind today’s door',
  },
  {
    body: 'Do it your way. There’s no wrong answer.',
    title: 'Today’s idea, your version',
  },
  {
    body: 'If it doesn’t suit you, swap it for another.',
    title: 'See if this one fits',
  },
  {
    body: 'A short pause from the usual, whenever you’re ready.',
    title: 'Step off the usual path',
  },
  {
    body: 'Someone could ask what you did today. Have a good answer.',
    title: 'A better answer than “not much”',
  },
  {
    body: 'Take a quick look. You can decide after that.',
    title: 'Curious?',
  },
  {
    body: 'Ordinary days have room for one unusual thing.',
    title: 'Room for one more thing',
  },
  {
    body: 'It could be about people, places, or the room you’re in.',
    title: 'Guess today’s challenge',
  },
  {
    body: 'Nothing to plan ahead. Just open it and see.',
    title: 'Ready when you are',
  },
  {
    body: 'Something ordinary may turn out more interesting than it looks.',
    title: 'Look at it another way',
  },
  {
    body: 'One small thing can give a whole day its name.',
    title: 'What will you call today?',
  },
  {
    body: 'Today’s takes less time than choosing something to watch.',
    title: 'Shorter than an episode',
  },
  {
    body: 'A memory for later, made in a few minutes now.',
    title: 'Something for future you',
  },
  {
    body: 'Try the version of today with one extra thing in it.',
    title: 'Today, plus one',
  },
  {
    body: 'A gentle nudge toward something you haven’t tried.',
    title: 'Try this one on',
  },
  {
    body: 'Same day, same hours, one new thing in the middle.',
    title: 'Change one thing about today',
  },
  {
    body: 'Open today’s challenge and see where it takes you.',
    title: 'Take the scenic route',
  },
  {
    body: 'A good one to do with your coffee, or long after it.',
    title: 'It goes well with coffee',
  },
  {
    body: 'Think of it as a note from a friend with a good idea.',
    title: 'I had a thought for you',
  },
  {
    body: 'There’s something in today you wouldn’t notice otherwise.',
    title: 'Worth a second look',
  },
  {
    body: 'A few minutes, and today looks different from the rest.',
    title: 'Mark today on the map',
  },
  {
    body: 'Say yes to something small and see what happens.',
    title: 'One small yes',
  },
  {
    body: 'It might be reflective, it might be bold. Take a look.',
    title: 'Today’s card is face down',
  },
  {
    body: 'Do something today that you could tell someone about.',
    title: 'A story in the making',
  },
  {
    body: 'Bring a little curiosity. That’s most of it.',
    title: 'Come as you are',
  },
  {
    body: 'A fresh idea is waiting for a gap in your day.',
    title: 'For the next quiet moment',
  },
  {
    body: 'Let today surprise you a little.',
    title: 'Expect something unexpected',
  },
  {
    body: 'An idea that wasn’t here before. It’s short, too.',
    title: 'New today',
  },
  {
    body: 'Easy to start, and nice to look back on.',
    title: 'One to keep',
  },
  {
    body: 'What’s the smallest thing that could make today different?',
    title: 'A question for you',
  },
  {
    body: 'Today’s idea has been picked with your choices in mind.',
    title: 'Chosen for you',
  },
  {
    body: 'Give it a few minutes, then carry on with your day.',
    title: 'A short detour',
  },
  {
    body: 'The day has its plans. Add one that’s just for you.',
    title: 'One for you',
  },
];

const addArticle = (kind: string): string =>
  `${/^[aeiou]/u.test(kind) ? 'an' : 'a'} ${kind}`;

/** For the day after a finished challenge. `kind` is a category, in general words. */
export const afterMemory: ((kind: string) => ReminderText)[] = [
  (kind) => ({
    body: `Yesterday you did something ${kind}. Today can go anywhere.`,
    title: 'What comes after that?',
  }),
  (kind) => ({
    body: `Something ${kind} from yesterday is saved. Here’s the next one.`,
    title: 'Yesterday is a keeper',
  }),
  (kind) => ({
    body: `Yesterday had ${addArticle(kind)} moment. See what today has.`,
    title: 'Two days, two stories',
  }),
  () => ({
    body: 'You can still say what you did yesterday. Try that again today.',
    title: 'Remember yesterday?',
  }),
  (kind) => ({
    body: `After ${addArticle(kind)} one yesterday, how about a change?`,
    title: 'And now for something else',
  }),
  () => ({
    body: 'Yesterday’s memory has room beside it for today’s.',
    title: 'Add one next to it',
  }),
];

/** The last of the plan. Nothing follows until the app is opened again. */
export const lastDay: ReminderText = {
  body: 'We’ll stay quiet from here. Your memories are safe, and there’s a new idea whenever you come back.',
  title: 'We’ll leave you to it',
};
