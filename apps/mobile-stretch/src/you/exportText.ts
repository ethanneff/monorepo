import { getChallenge } from '@/challenges/library';
import { type StretchState } from '@/store/types';
import { type Category, type Rating } from '@/types';
import { categories } from '@/ui/categories';

export type ExportDay = {
  category?: Category;
  challenge: string;
  day: string;
  /** Words that were not saved as a note yet. */
  draft?: string;
  /** From 1, much shorter, to 5, much longer. */
  feltLonger?: Rating;
  finished: boolean;
  finishedAt?: string;
  note?: string;
  /** The photo's place in the folder. */
  photo?: string;
};

export const getExportDays = (
  { drafts, entries }: Pick<StretchState, 'drafts' | 'entries'>,
  hasPhoto: (name: string) => boolean,
): ExportDay[] =>
  Object.values(entries)
    .filter(
      ({ deletedAt, id, status }) =>
        deletedAt === undefined &&
        (status === 'done' || Object.hasOwn(drafts, id)),
    )
    .sort(
      (a, b) =>
        b.day.localeCompare(a.day) || (b.finishedAt ?? 0) - (a.finishedAt ?? 0),
    )
    .map(
      ({ challengeId, day, finishedAt, id, longer, note, photo, status }) => {
        const challenge = getChallenge(challengeId);

        return {
          category: challenge?.category,
          challenge: challenge?.text ?? challengeId,
          day,
          draft: Object.hasOwn(drafts, id) ? drafts[id] : undefined,
          feltLonger: longer,
          finished: status === 'done',
          finishedAt:
            finishedAt === undefined
              ? undefined
              : new Date(finishedAt).toISOString(),
          note,
          photo: photo && hasPhoto(photo) ? `photos/${photo}` : undefined,
        };
      },
    );

/** Everything as data, for another app or a careful look. */
export const makeData = (state: StretchState, days: ExportDay[]): string =>
  JSON.stringify(
    {
      choices: state.choices,
      days,
      howFastWeeksWent: state.paces.map(({ day, pace }) => ({ day, pace })),
      journey: state.journey,
      reminder: state.reminder,
      whyYouLeftStretchPlus: state.lapse,
    },
    null,
    2,
  );

/** With the year, since an export is read years later. */
const formatDay = (day: string): string =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('en-US', {
    dateStyle: 'full',
    timeZone: 'UTC',
  });

const escape = (text: string): string =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

const STYLE = `
:root { color-scheme: light dark; }
body { background: #fff6ec; color: #2e1a35; font: 17px/1.5 system-ui, sans-serif; margin: 0 auto; max-width: 40em; padding: 2em 1.5em 4em; }
article { border-top: 1px solid #ebd9ce; padding: 1.5em 0; }
h1, h2 { line-height: 1.25; }
h2 { font-size: 1.2em; margin: 0.25em 0; }
p { margin: 0.5em 0; white-space: pre-wrap; }
.quiet { color: #6e5468; font-size: 0.9em; }
img { border-radius: 16px; display: block; margin-top: 1em; max-width: 100%; }
@media (prefers-color-scheme: dark) {
  body { background: #1d1024; color: #fbefe6; }
  article { border-color: #47304f; }
  .quiet { color: #c9b0c2; }
}`;

const makeArticle = ({
  category,
  challenge,
  day,
  draft,
  feltLonger,
  note,
  photo,
}: ExportDay): string =>
  [
    '<article>',
    `<p class="quiet">${[formatDay(day), category && categories[category].title].filter(Boolean).join(' · ')}</p>`,
    `<h2>${escape(challenge)}</h2>`,
    note ? `<p>${escape(note)}</p>` : '',
    draft ? `<p>${escape(draft)}</p><p class="quiet">Not saved yet</p>` : '',
    feltLonger
      ? `<p class="quiet">How long the day felt: ${feltLonger} of 5</p>`
      : '',
    photo
      ? `<img alt="Your photo from ${formatDay(day)}" src="${escape(photo)}">`
      : '',
    '</article>',
  ]
    .filter((line) => line !== '')
    .join('\n');

/** The same as a page anyone can open and read. */
export const makePage = (
  days: ExportDay[],
  today: string,
): string => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Your days in Stretch</title>
<style>${STYLE}
</style>
</head>
<body>
<h1>Your days in Stretch</h1>
<p class="quiet">Exported on ${formatDay(today)}. ${days.length === 1 ? '1 entry' : `${days.length} entries`}, newest first.</p>
${days.map((day) => makeArticle(day)).join('\n')}
</body>
</html>
`;
