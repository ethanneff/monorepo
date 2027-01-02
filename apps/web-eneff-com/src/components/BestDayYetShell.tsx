import { type PropsWithChildren } from 'react';
import { bestDayYet } from '@/src/utils/bestdayyet';
import { AppShell } from './AppShell';

type BestDayYetShellProperties = PropsWithChildren<{
  readonly path: (typeof bestDayYet.pages)[number]['path'];
}>;

/** What every page about Best Day Yet has around it. */
export const BestDayYetShell = ({
  children,
  path,
}: BestDayYetShellProperties) => (
  <AppShell
    name={bestDayYet.name}
    pages={bestDayYet.pages}
    path={path}
  >
    {children}
  </AppShell>
);
