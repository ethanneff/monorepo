import { type LibraryBlock } from '../types';

export const stronger: LibraryBlock = {
  care: 'Stop if something hurts, and keep breathing. Use a chair that can’t slide, and check a band for tears. With a heart condition, chest pain or dizziness, ask your doctor first. If you’re pregnant, ask which exercises suit you.',
  from: 16,
  id: 'get-stronger',
  name: 'Get stronger',
  need: 'play',
  part: 'weekly',
  remindAt: { hour: 17, minute: 30 },
  startsWhen: 'When you’ve changed out of work clothes',
  steps: [
    {
      evidence: 'good',
      id: 'get-stronger-warm-up',
      isCore: true,
      name: 'March in place',
      source:
        'https://www.orthoinfo.org/staying-healthy/fitness--exercise/warm-up-cool-down-and-be-flexible/',
      time: '5 min',
      why: 'A warm-up gets your blood flowing and gives your body time to adjust.',
    },
    {
      evidence: 'strong',
      id: 'get-stronger-stand-ups',
      isCore: true,
      name: 'Stand up from a chair, 10 times',
      source:
        'https://odphp.health.gov/sites/default/files/2019-09/Physical_Activity_Guidelines_2nd_edition.pdf',
      time: '2 min',
      why: 'Guidelines say to work all major muscles at least twice a week. Your legs are one group.',
    },
    {
      evidence: 'strong',
      id: 'get-stronger-push-ups',
      isCore: false,
      name: 'Push up against a wall, 10 times',
      source:
        'https://odphp.health.gov/sites/default/files/2019-09/Physical_Activity_Guidelines_2nd_edition.pdf',
      time: '2 min',
      why: 'Push-ups mainly work your chest, shoulders and upper arms.',
    },
    {
      evidence: 'strong',
      id: 'get-stronger-rows',
      isCore: false,
      name: 'Pull a band or a bag toward you, 10 times',
      source:
        'https://odphp.health.gov/sites/default/files/2019-09/Physical_Activity_Guidelines_2nd_edition.pdf',
      time: '2 min',
      why: 'Your back is one of the muscle groups guidelines say to work at least twice a week.',
    },
    {
      evidence: 'strong',
      id: 'get-stronger-bridges',
      isCore: false,
      name: 'Lift your hips off the floor, 10 times',
      source:
        'https://odphp.health.gov/sites/default/files/2019-09/Physical_Activity_Guidelines_2nd_edition.pdf',
      time: '2 min',
      why: 'Your hips are one of the muscle groups guidelines say to work at least twice a week.',
    },
    {
      evidence: 'strong',
      id: 'get-stronger-walk',
      isCore: false,
      name: 'Walk briskly, then ease off',
      source:
        'https://odphp.health.gov/sites/default/files/2019-09/Physical_Activity_Guidelines_2nd_edition.pdf',
      time: '10 min',
      why: 'Brisk walking counts toward the 150 minutes a week that guidelines advise.',
    },
  ],
  weekdays: [0, 3],
  why: 'Health guidelines ask for it at least twice a week.',
};

export const loosenUp: LibraryBlock = {
  care: 'A stretch should pull, never hurt. With a recent injury, ask a physical therapist first.',
  from: 15,
  id: 'loosen-up',
  name: 'Loosen up',
  need: 'play',
  part: 'daytime',
  remindAt: { hour: 17, minute: 30 },
  startsWhen: 'When you’re back from a walk or a workout',
  steps: [
    {
      evidence: 'good',
      id: 'loosen-up-march',
      isCore: true,
      name: 'March in place',
      source:
        'https://www.orthoinfo.org/staying-healthy/fitness--exercise/warm-up-cool-down-and-be-flexible/',
      time: '3 min',
      why: 'Bone and joint doctors say to warm up first. Stretching cold muscles can cause injury.',
    },
    {
      evidence: 'good',
      id: 'loosen-up-calves',
      isCore: true,
      name: 'Stretch your calves',
      source:
        'https://www.orthoinfo.org/staying-healthy/fitness--exercise/warm-up-cool-down-and-be-flexible/',
      time: '2 min',
      why: 'Being more flexible helps you move more easily. Hold each side for 10 to 30 seconds.',
    },
    {
      evidence: 'good',
      id: 'loosen-up-legs',
      isCore: false,
      name: 'Stretch the backs of your legs',
      source:
        'https://www.orthoinfo.org/staying-healthy/fitness--exercise/warm-up-cool-down-and-be-flexible/',
      time: '2 min',
      why: 'Stretch slowly, and don’t bounce. Hold each side for 10 to 30 seconds.',
    },
    {
      evidence: 'good',
      id: 'loosen-up-hips',
      isCore: false,
      name: 'Stretch the front of your hips',
      source:
        'https://www.orthoinfo.org/staying-healthy/fitness--exercise/warm-up-cool-down-and-be-flexible/',
      time: '2 min',
      why: 'Go slowly and breathe into the stretch. Hold each side for 10 to 30 seconds.',
    },
    {
      evidence: 'good',
      id: 'loosen-up-chest',
      isCore: false,
      name: 'Open your chest',
      source:
        'https://www.orthoinfo.org/staying-healthy/fitness--exercise/warm-up-cool-down-and-be-flexible/',
      time: '1 min',
      why: 'Stretch gently, and stop before it hurts. Hold for 10 to 30 seconds.',
    },
    {
      evidence: 'comfort',
      id: 'loosen-up-turn',
      isCore: false,
      name: 'Turn gently side to side',
      time: '1 min',
      why: 'It feels good after a day in a chair.',
    },
  ],
  why: 'Warm muscles stretch best.',
};

export const pets: LibraryBlock = {
  from: 16,
  id: 'pets',
  name: 'Pets',
  need: 'friends',
  part: 'daytime',
  remindAt: { hour: 18, minute: 0 },
  startsWhen: 'At your pet’s mealtime',
  steps: [
    {
      evidence: 'comfort',
      id: 'pets-water',
      isCore: true,
      name: 'Fill up fresh water',
      time: '1 min',
      why: 'Your pet can’t do it.',
    },
    {
      evidence: 'good',
      id: 'pets-walk',
      isCore: true,
      name: 'Walk or play',
      source:
        'https://www.pdsa.org.uk/pet-help-and-advice/looking-after-your-pet/puppies-dogs/how-much-exercise-does-your-dog-need',
      time: '20 min',
      why: 'Most dogs need at least one or two walks a day.',
    },
    {
      evidence: 'good',
      id: 'pets-teeth',
      isCore: false,
      name: 'Brush its teeth',
      source:
        'https://vetmed.illinois.edu/pet-health-columns/brushing-is-best-for-pet-dental-health/',
      time: '1 min',
      why: 'Vets say brushing is best for their teeth. Use toothpaste made for pets.',
    },
  ],
  why: 'For the one who can’t do it alone.',
};
