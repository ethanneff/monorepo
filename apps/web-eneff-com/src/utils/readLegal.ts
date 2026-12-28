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

const isPublishing = () =>
  process.env.NODE_ENV === 'production' && process.env.VERCEL_ENV !== 'preview';

/**
The same file the Stretch app shows. Publishing stops while the file has a
`[TO FILL IN]` blank. Previews may have one.
*/
export const readLegal = (name: 'privacy' | 'terms'): LegalText => {
  const file = path.join(
    process.cwd(),
    '../mobile-stretch/legal',
    `${name}.md`,
  );
  const markdown = readFileSync(file, 'utf8').trim();

  if (isPublishing() && markdown.includes('[TO FILL IN')) {
    throw new Error(
      `Fill in the [TO FILL IN] blank in apps/mobile-stretch/legal/${name}.md before publishing.`,
    );
  }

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
export const getPolicyPoints = (title: string): string[] => {
  const section = readLegal('privacy').sections.find(
    (candidate) => candidate.title === title,
  );
  const points = section?.blocks.find((block) => typeof block !== 'string');

  if (points === undefined) {
    throw new Error(`The privacy policy has no list under “${title}”.`);
  }

  return points;
};
