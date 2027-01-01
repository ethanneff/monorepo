import { type LegalText } from '@/src/utils/readLegal';
import { OddquestSection } from './OddquestSection';
import { PointList } from './PointList';

type LegalArticleProperties = { readonly text: LegalText };

export const LegalArticle = ({
  text: { sections, title, updated },
}: LegalArticleProperties) => (
  <article className="max-w-2xl space-y-10 sm:space-y-12">
    <header className="space-y-3">
      <h1 className="text-4xl sm:text-5xl font-light tracking-tight">
        {title}
      </h1>
      <p className="text-sm text-muted-foreground">{updated}</p>
    </header>
    {sections.map((section) => (
      <OddquestSection
        key={section.title}
        title={section.title}
      >
        {section.blocks.map((block) =>
          typeof block === 'string' ? (
            <p key={block}>{block}</p>
          ) : (
            <PointList
              key={block[0]}
              points={block}
            />
          ),
        )}
      </OddquestSection>
    ))}
  </article>
);
