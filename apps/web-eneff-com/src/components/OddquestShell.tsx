import { type PropsWithChildren } from 'react';
import { oddquest, type OddquestPath } from '@/src/utils/oddquest';
import { AppShell } from './AppShell';

type OddquestShellProperties = PropsWithChildren<{
  readonly path: OddquestPath;
}>;

/** What every page about Oddquest has around it. */
export const OddquestShell = ({ children, path }: OddquestShellProperties) => (
  <AppShell
    name={oddquest.name}
    pages={oddquest.pages}
    path={path}
  >
    {children}
  </AppShell>
);
