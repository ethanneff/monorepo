/// <reference types="node" />
// Makes terms.ts and privacy.ts from legal/*.md, which eneff.com publishes too.
// Run `node src/legal/generate.ts` after changing one. `--check` only compares.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { format, resolveConfig } from 'prettier';
// Node leaves out a whole `import type`, and can't find this file otherwise.
import type { LegalPage } from './types';

const texts = path.join(import.meta.dirname, '../../legal');

/** Paragraphs become strings, and lists become lists of strings. */
const toBlock = (part: string) =>
  part.startsWith('- ')
    ? part.split('\n').map((line) => line.replace(/^- /u, ''))
    : part;

const toPage = (markdown: string): LegalPage => {
  const [head, ...sections] = markdown.trim().split('\n\n## ');
  const [title, updated] = head.split('\n\n', 2);

  return {
    sections: sections.map((section) => {
      const [name, ...parts] = section.split('\n\n');

      return { blocks: parts.map((part) => toBlock(part)), title: name };
    }),
    title: title.replace(/^# /u, ''),
    updated: updated.replace(/^Last updated /u, ''),
  };
};

const toMarkdown = ({ sections, title, updated }: LegalPage) =>
  `${[
    `# ${title}`,
    `Last updated ${updated}`,
    ...sections.flatMap((section) => [
      `## ${section.title}`,
      ...section.blocks.map((block) =>
        typeof block === 'string'
          ? block
          : block.map((item) => `- ${item}`).join('\n'),
      ),
    ]),
  ].join('\n\n')}\n`;

const makeFile = async (name: 'privacy' | 'terms') => {
  const file = path.join(import.meta.dirname, `${name}.ts`);
  const markdown = readFileSync(path.join(texts, `${name}.md`), 'utf8');
  const page = toPage(markdown);

  if (toMarkdown(page) !== markdown) {
    throw new Error(
      `legal/${name}.md has something the app can’t show. Use only a title, "Last updated", "##" headings, paragraphs of one line, and "-" lists.`,
    );
  }

  const made = await format(
    `// Made from legal/${name}.md by generate.ts. Change that file instead.
    import { type LegalPage } from './types';

    export const ${name}: LegalPage = ${JSON.stringify(page)};`,
    { ...(await resolveConfig(file)), filepath: file },
  );

  if (!process.argv.includes('--check')) {
    writeFileSync(file, made);
  } else if (made !== readFileSync(file, 'utf8')) {
    throw new Error(
      `The app doesn’t show what legal/${name}.md says. Run \`node src/legal/generate.ts\` in apps/mobile-stretch.`,
    );
  }
};

await Promise.all([makeFile('privacy'), makeFile('terms')]);
