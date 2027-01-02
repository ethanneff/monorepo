import { useCallback } from 'react';
import { EMPTY_DRAFT } from '@/store/state';
import { useDay } from '@/store/store';
import { Field } from '@/ui/Field';

type Properties = {
  readonly field: 'first' | 'name' | 'second' | 'startsWhen' | 'why';
  readonly hint?: string;
  readonly label: string;
  readonly length?: number;
};

/** A line of an own block. What is typed stays when the app closes halfway. */
export const DraftField = ({ field, hint, label, length }: Properties) => {
  const text = useDay(({ draft = EMPTY_DRAFT }) => draft[field]);
  const change = useCallback(
    (typed: string) => {
      const { actions, draft = EMPTY_DRAFT } = useDay.getState();

      actions.keepDraft({ ...draft, [field]: typed });
    },
    [field],
  );

  return (
    <Field
      hint={hint}
      label={label}
      length={length}
      onChange={change}
      start={text}
    />
  );
};
