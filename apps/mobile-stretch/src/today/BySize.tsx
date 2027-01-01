import { type ReactNode } from 'react';
import { useTextSize } from '@/ui/useTextSize';

type Properties = {
  readonly children: ReactNode;
  readonly place: 'above' | 'below';
};

/**
News that stands above today's challenge, and below it at large text, where it
would push the challenge out of view. Put it in both places.
*/
export const BySize = ({ children, place }: Properties) => {
  const { isLarge } = useTextSize();

  return isLarge === (place === 'below') ? children : null;
};
