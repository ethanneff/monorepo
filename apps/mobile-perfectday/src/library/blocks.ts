/** `early` is a link or a few small studies. The `why` says so too. */
export type Evidence = 'comfort' | 'early' | 'good' | 'strong';

export type LibraryBlock = {
  /** The hours it is due between. Without an end, until the day ends. */
  from: number;
  id: string;
  name: string;
  /** What the pet asks for. */
  need: Need;
  /** The minute of the day to suggest for a reminder. */
  remindAt: { hour: number; minute: number };
  startsWhen: string;
  steps: LibraryStep[];
  until?: number;
  /** Why someone would want it, in a list of blocks. */
  why: string;
};

export type LibraryStep = {
  evidence: Evidence;
  id: string;
  isCore: boolean;
  name: string;
  /** Where the evidence comes from. Comfort needs none. */
  source?: string;
  time?: string;
  why: string;
};

export type Need = 'play' | 'wash' | 'water';

/** In the order they are offered. The steps that start are the core ones. */
export const library: LibraryBlock[] = [
  {
    from: 3,
    id: 'morning',
    name: 'Morning',
    need: 'water',
    remindAt: { hour: 7, minute: 30 },
    startsWhen: 'When your feet touch the floor',
    steps: [
      {
        evidence: 'early',
        id: 'morning-curtains',
        isCore: true,
        name: 'Open the curtains',
        source: 'https://pubmed.ncbi.nlm.nih.gov/41053799/',
        why: 'People who get more morning sun sleep earlier, and a little better. It is a link, not proof, and outdoor light counts more.',
      },
      {
        evidence: 'comfort',
        id: 'morning-water',
        isCore: true,
        name: 'Drink water',
        why: 'An easy first win, if you’re thirsty.',
      },
      {
        evidence: 'strong',
        id: 'morning-teeth',
        isCore: false,
        name: 'Brush your teeth',
        source:
          'https://www.ada.org/resources/ada-library/oral-health-topics/home-care',
        time: '2 min',
        why: 'Fluoride protects your teeth from decay.',
      },
      {
        evidence: 'good',
        id: 'morning-face',
        isCore: false,
        name: 'Wash your face',
        source:
          'https://www.aad.org/public/everyday-care/skin-care-basics/care/face-washing-101',
        time: '1 min',
        why: 'It clears away the night’s sweat and oil.',
      },
      {
        evidence: 'strong',
        id: 'morning-sunscreen',
        isCore: false,
        name: 'Put on sunscreen',
        source:
          'https://www.aad.org/public/everyday-care/sun-protection/shade-clothing-sunscreen/how-to-apply-sunscreen',
        time: '1 min',
        why: 'It protects against sunburn and skin cancer. It goes on last.',
      },
    ],
    until: 16,
    why: 'A small start makes the day feel begun.',
  },
  {
    from: 18,
    id: 'night',
    name: 'Night bathroom',
    need: 'wash',
    remindAt: { hour: 21, minute: 30 },
    startsWhen: 'When the kitchen is closed',
    steps: [
      {
        evidence: 'strong',
        id: 'night-teeth',
        isCore: true,
        name: 'Brush your teeth',
        source:
          'https://www.ada.org/resources/ada-library/oral-health-topics/home-care',
        time: '2 min',
        why: 'Fluoride protects your teeth from decay. Spit, but don’t rinse.',
      },
      {
        evidence: 'early',
        id: 'night-floss',
        isCore: true,
        name: 'Floss',
        source: 'https://pubmed.ncbi.nlm.nih.gov/30968949/',
        time: '90 sec',
        why: 'It cleans where the brush can’t. Small trials suggest it calms sore gums.',
      },
      {
        evidence: 'good',
        id: 'night-face',
        isCore: false,
        name: 'Wash your face',
        source:
          'https://www.aad.org/public/everyday-care/skin-care-basics/care/face-washing-101',
        time: '1 min',
        why: 'It takes off the day’s sunscreen and dirt.',
      },
      {
        evidence: 'good',
        id: 'night-moisturize',
        isCore: false,
        name: 'Moisturize',
        source:
          'https://www.aad.org/public/everyday-care/skin-care-basics/care/apply-skin-care-certain-order',
        time: '30 sec',
        why: 'It holds water in the skin, so it goes on after washing.',
      },
    ],
    why: 'It protects your teeth and gums.',
  },
];

const steps = new Map(
  library.flatMap((block) => block.steps.map((step) => [step.id, step])),
);

export const getLibraryBlock = (id: string): LibraryBlock | undefined =>
  library.find((block) => block.id === id);

export const getLibraryStep = (id: string): LibraryStep | undefined =>
  steps.get(id);
