export type AgeAnswer =
  | 'adult'
  | 'minor'
  /** The law where this person is asks for no check. */
  | 'notNeeded'
  /** The person, or the store, did not say. */
  | 'unknown'
  /** Google Play has to check their age first, which only they can start. */
  | 'unverified';
