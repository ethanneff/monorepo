import { type Challenge } from '../types';
import { adventurous } from './adventurous';
import { creative } from './creative';
import { mindful } from './mindful';
import { reflective } from './reflective';
import { social } from './social';

export const challenges: Challenge[] = [
  ...adventurous,
  ...creative,
  ...mindful,
  ...reflective,
  ...social,
];

const byId = new Map(challenges.map((challenge) => [challenge.id, challenge]));

export const getChallenge = (id: string): Challenge | undefined => byId.get(id);
