import { confirm } from '@/ui/confirm';

export const showProblem = (error: unknown): void => {
  void confirm({
    action: 'OK',
    detail: error instanceof Error ? error.message : undefined,
    title: 'Test menu',
  });
};
