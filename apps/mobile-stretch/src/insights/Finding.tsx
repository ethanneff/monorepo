import { type Category } from '@/types';
import { GradientCard } from '@/ui/GradientCard';
import { Words } from '@/ui/Words';

type Properties = {
  readonly category?: Category;
  readonly detail: string;
  readonly title: string;
};

/** The one thing this page has to say. */
export const Finding = ({ category, detail, title }: Properties) => (
  <GradientCard colors={category}>
    <Words
      isOnGradient
      size="title"
      title={title}
    />
    <Words
      isOnGradient
      title={detail}
    />
  </GradientCard>
);
