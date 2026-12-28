import { create } from 'zustand';

export type Asked = Question & { answer: (isYes: boolean) => void };

type Question = {
  /** What happens, such as "Delete". */
  action: string;
  detail?: string;
  /** For an action that loses something. */
  isDestructive?: boolean;
  /** What leaves everything as it is. Without it the box only tells something. */
  keep?: string;
  title: string;
};

/** The questions nobody has answered yet, first to last. `ConfirmBox` shows them. */
export const useQuestions = create<Asked[]>(() => []);

/** Asks in the app's own box. False when the person keeps things as they are. */
export const confirm = (question: Question): Promise<boolean> =>
  new Promise((resolve) => {
    const asked = {
      ...question,
      answer: (isYes: boolean) => {
        useQuestions.setState(
          (questions) => questions.filter((other) => other !== asked),
          true,
        );
        resolve(isYes);
      },
    };

    useQuestions.setState((questions) => [...questions, asked], true);
  });
