import Link from 'next/link';
import { type PropsWithChildren } from 'react';

type TextLinkProperties = PropsWithChildren<{ readonly url: string }>;

export const TextLink = ({ children, url }: TextLinkProperties) => (
  <Link
    className="text-foreground underline underline-offset-4 decoration-muted-foreground/50 hover:decoration-foreground transition-colors duration-300"
    href={url}
  >
    {children}
  </Link>
);
