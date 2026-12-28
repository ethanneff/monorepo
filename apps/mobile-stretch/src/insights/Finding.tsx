import { Gradient } from '@shared/components';
import { spacing } from '@shared/utils';
import { gradients } from '@/theme';
import { type Category } from '@/types';
import { Words } from '@/ui/Words';

type Properties = {
  readonly category?: Category;
  readonly detail: string;
  readonly title: string;
};

const RADIUS = 28;

/** The one thing this page has to say. */
export const Finding = ({ category, detail, title }: Properties) => (
  <Gradient
    borderCurve="continuous"
    borderRadius={RADIUS}
    gap={spacing.$8}
    padding={spacing.$24}
    stops={gradients[category ?? 'dusk']}
  >
    <Words
      isOnGradient
      size="title"
      title={title}
    />
    <Words
      isOnGradient
      title={detail}
    />
  </Gradient>
);
