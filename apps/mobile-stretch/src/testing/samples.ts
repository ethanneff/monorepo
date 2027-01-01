import { type Category } from '@/types';

/** One challenge for each category, short and long. */
export const challenges: {
  category: Category;
  minutes: number;
  text: string;
}[] = [
  {
    category: 'social',
    minutes: 10,
    text: 'Ask a friend, relative, or coworker to teach you something in ten minutes that they can do and you can’t.',
  },
  {
    category: 'creative',
    minutes: 5,
    text: 'Draw your street from memory.',
  },
  {
    category: 'mindful',
    minutes: 1,
    text: 'Step outside your door, shut your eyes, and point at three sounds.',
  },
  {
    category: 'reflective',
    minutes: 3,
    text: 'Return to a place in town you have not entered for over a year, and spot three changes.',
  },
  {
    category: 'adventurous',
    minutes: 20,
    text: 'Take the third left from your door, then the third right.',
  },
];
