/** The made-up days of the account that app stores review with, newest first. */
const written: [challengeId: string, longer?: number, note?: string][] = [
  ['creative-029', 4, 'It’s called “Laundry Day.” They thought it was over.'],
  ['mindful-022', 3, 'Counted 41 roofs, two cranes, and one very brave cat.'],
  ['social-035', 5, 'Hers is chlorine. Mine is my grandfather’s garage.'],
  ['adventurous-027', 4, 'The vanilla came from Madagascar. I came from bed.'],
  ['reflective-030', 4, 'Rain until noon, then sun. I remember the puddles.'],
  ['creative-035', 5, 'Slay the inbox. Fetch bread. Speak with the plumber.'],
  ['social-023', 4, 'Omar drives the van. He has asked for a hat.'],
  ['mindful-026', 3],
  ['adventurous-021', 4, 'Beat the first flight by a whole hallway.'],
  ['reflective-025', 5, 'The strangest one was a boat. It moved.'],
  ['creative-023', 3, 'Named it “Second Tuesday.” Would drink again.'],
  ['social-036', 4, 'For the bus seat in March. She remembered it too.'],
  ['mindful-021', 4, 'There has been a weathervane there this whole time.'],
  ['adventurous-022', 2, 'Still not for me. But I know why now.'],
  ['reflective-021', 5, 'The kitchen is now “She Said Yes.”'],
  ['creative-026', 3],
  ['social-029', 4, 'His boat is “Unsinkable II.” Mine is “Probably Fine.”'],
  ['mindful-027', 4, 'It sounds like a very small fire.'],
  [
    'adventurous-025',
    5,
    'Rice, egg, and seaweed at seven in the morning. Yes.',
  ],
  ['reflective-024', 4, 'Five spots. Three of them are about the same dog.'],
  ['creative-036', 4, 'Everything green. The photo looks like a golf course.'],
  ['social-027', 5, 'She read it three times and then called me.'],
  ['mindful-033', 3, 'The blue mug has the best ocean.'],
  ['adventurous-032', 2],
  ['reflective-033', 4, 'Eleven stars. My mother says nine of them are wrong.'],
  ['creative-031', 5, 'Honey, by a mile.'],
  ['social-033', 4, 'We’re going to see the lighthouse.'],
  ['mindful-031', 4, 'It looked like weather.'],
  ['adventurous-026', 5, 'It balances! I made everyone come and look.'],
  ['reflective-031', 3, 'Lift, then push, then apologize to the door.'],
  ['creative-030', 4, 'The Sock Reuniter. Patent pending.'],
  ['social-024', 4, 'Wish you were here. The soup is excellent.'],
  ['mindful-024', 5, 'The last color was the orange of the kettle.'],
  ['adventurous-023', 3, 'My name looks better upside down.'],
  ['reflective-022', 4],
  ['creative-033', 4, 'National Wrong Umbrella Day. Everyone swaps.'],
  ['social-021', 5, 'She added “remembering what people were worried about.”'],
  ['mindful-030', 4, 'Green goes last, right before it pops.'],
  [
    'adventurous-033',
    4,
    'Uruguay. I packed for the beach and one nice dinner.',
  ],
  ['reflective-032', 3, 'The bottom stair. All of us, every day.'],
  ['creative-022', 4, '“Keys, keys, come to me.” They were in my coat.'],
  ['social-031', 5, 'It’s a photo of soup. His version has a ghost in it.'],
  ['mindful-028', 3],
  ['adventurous-031', 5, 'Thirty-nine years of tying them the slow way.'],
  ['reflective-023', 4, 'I had the ending completely wrong. Mine was sadder.'],
  ['creative-027', 3, 'Many artists paint lovely elephants, sometimes twice.'],
  ['social-028', 4, 'I got breakfast right and nothing else.'],
  ['mindful-037', 4, 'Seven windows. One of them was a fish tank.'],
  ['adventurous-037', 4, 'My feet know it. My hips are thinking about it.'],
  ['reflective-035', 5, 'Same chair, same corner. I got taller, it didn’t.'],
  ['creative-034', 3, 'It ended with “and then the meeting was love.”'],
  ['social-026', 4, 'Their word for the end of a loaf is “heel-o.”'],
  ['mindful-035', 3],
  ['adventurous-029', 2, 'No owl yet. The dog left the room.'],
  ['reflective-027', 4, '“Bakery Runs Out of Bread; Town Holds Meeting.”'],
  ['creative-021', 4, 'The coat is “Bus, Evening.”'],
  ['social-030', 5, 'We are now “It Was Like That When I Got Here.”'],
  ['mindful-029', 4, 'After a while I couldn’t tell where the water was.'],
  ['adventurous-030', 4, 'Pie first. No regrets, and still ate the beans.'],
  ['reflective-028', 5, 'About 2,600. The best was with a key that was new.'],
];

/** A rest day now and then, as real people take. */
const REST_EVERY = 11;

const pad = (value: number) => String(value).padStart(2, '0');

const toDay = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const getDate = (now: number, daysAgo: number, index: number) => {
  const date = new Date(now);
  date.setDate(date.getDate() - daysAgo);
  date.setHours(8 + ((index * 5) % 13), (index * 17) % 60, 0, 0);
  return date;
};

/** What `stretch_push` takes: 60 finished days up to yesterday, and choices. */
export const makeDemo = (now: number) => {
  const daysAgo = Array.from(
    { length: written.length + Math.ceil(written.length / 9) },
    (_, index) => index + 1,
  )
    .filter((ago) => ago % REST_EVERY !== 0)
    .slice(0, written.length);

  const entries = written.map(([challengeId, longer, note], index) => {
    const date = getDate(now, daysAgo[index], index);
    return {
      challenge_id: challengeId,
      day: toDay(date),
      deleted_at: null,
      easier: null,
      finished_at: date.getTime(),
      has_photo: false,
      id: `demo-${toDay(date)}`,
      journey_id: null,
      longer: longer ?? null,
      note: note ?? null,
      source: index === written.length - 1 ? 'first' : 'daily',
      status: 'done',
      updated_at: date.getTime(),
    };
  });

  const first = entries[entries.length - 1];
  const values = {
    comfort: 2,
    finishedAt: first.finished_at,
    'interests.creative': true,
    'interests.mindful': true,
    'interests.social': true,
    'paces.start': { day: first.day, pace: 4 },
    reminder: { hour: 9, minute: 0 },
    seed: 'demo',
  };

  return {
    entries,
    /** Each setting with the time it was made, as the app sends them. */
    profile: Object.fromEntries(
      Object.entries(values).map(([key, value]) => [
        key,
        { at: first.finished_at, value },
      ]),
    ),
  };
};
