import { readFileSync } from 'node:fs';
import path from 'node:path';

export type LegalText = {
  sections: {
    /** Paragraphs, and lists of short points. */
    blocks: (string | string[])[];
    title: string;
  }[];
  title: string;
  updated: string;
};

type Name = (typeof names)[number];

const names = ['privacy', 'terms'] as const;

const isPublishing = () =>
  process.env.NODE_ENV === 'production' && process.env.VERCEL_ENV !== 'preview';

/** The folder of Oddquest, the first app with such texts. */
const ODDQUEST = 'mobile-stretch';

const readMarkdown = (name: Name, app: string): string =>
  readFileSync(
    path.join(process.cwd(), '..', app, 'legal', `${name}.md`),
    'utf8',
  ).trim();

/**
The legal texts with a `[TO FILL IN]` blank, which must not be published. While
there is one, the site goes out without the pages of that app. A preview and
development show them, blank and all, so there this finds nothing.
*/
export const findBlanks = (app = ODDQUEST): string[] =>
  isPublishing()
    ? names
        .filter((name) => readMarkdown(name, app).includes('[TO FILL IN'))
        .map((name) => `apps/${app}/legal/${name}.md`)
    : [];

/** The same file the app shows. */
export const readLegal = (name: Name, app = ODDQUEST): LegalText => {
  const markdown = readMarkdown(name, app);

  const [head, ...sections] = markdown.split('\n\n## ');
  const [title, updated] = head.split('\n\n', 2);

  return {
    sections: sections.map((section) => {
      const [heading, ...blocks] = section.split('\n\n');

      return {
        blocks: blocks.map((block) =>
          block.startsWith('- ') ? block.slice(2).split('\n- ') : block,
        ),
        title: heading,
      };
    }),
    title: title.replace(/^# /u, ''),
    updated,
  };
};

/** A list from the policy, for pages that say the same. */
export const getPolicyPoints = (title: string, app = ODDQUEST): string[] => {
  const section = readLegal('privacy', app).sections.find(
    (candidate) => candidate.title === title,
  );
  const points = section?.blocks.find((block) => typeof block !== 'string');

  if (points === undefined) {
    throw new Error(`The privacy policy has no list under “${title}”.`);
  }

  return points;
};
