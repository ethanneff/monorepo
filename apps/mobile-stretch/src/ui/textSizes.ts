/**
Every size of the app's type. `most` is how many times larger it may get, so that
the largest text still has steps: a title is larger than a section, a section than
the text under it, and that than a detail. A word too long for its line makes its
text smaller still.
*/
export const textSizes = {
  action: { fontSize: 17, lineHeight: 24, most: 1.9, variant: 'small' },
  body: { fontSize: 16, lineHeight: 24, most: 2, variant: 'p' },
  challenge: { fontSize: 28, lineHeight: 35, most: 1.35, variant: 'h3' },
  challengeMedium: { fontSize: 30, lineHeight: 37, most: 1.25, variant: 'h3' },
  challengeShort: { fontSize: 34, lineHeight: 41, most: 1.15, variant: 'h3' },
  detail: { fontSize: 14, lineHeight: 20, most: 2, variant: 'muted' },
  meter: { fontSize: 56, lineHeight: 60, most: 1.3, variant: 'small' },
  meterSmall: { fontSize: 22, lineHeight: 26, most: 1.7, variant: 'small' },
  number: { fontSize: 34, lineHeight: 40, most: 1.6, variant: 'small' },
  section: { fontSize: 20, lineHeight: 26, most: 1.95, variant: 'h4' },
  strong: { fontSize: 16, lineHeight: 22, most: 2, variant: 'small' },
  title: { fontSize: 32, lineHeight: 38, most: 1.4, variant: 'h1' },
} as const;
