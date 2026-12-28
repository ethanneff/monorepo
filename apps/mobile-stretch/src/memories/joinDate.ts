/** A space that never ends a line. */
export const JOIN = String.fromCodePoint(160);

/** Keeps "December 27" on one line. It may still break after a comma. */
export const joinDate = (date: string): string =>
  date
    .split(', ')
    .map((part) => part.split(' ').join(JOIN))
    .join(', ');
