import { useCallback } from 'react';
// The shared Modal has another look, and Back doesn't close it.
import { Modal } from 'react-native';
import {
  initialWindowMetrics,
  SafeAreaProvider,
} from 'react-native-safe-area-context';
import { useQuestions } from './confirm';
import { QuestionCard } from './QuestionCard';

/** Shows what `confirm` asks, over any screen. The app has one. */
export const ConfirmBox = () => {
  const question = useQuestions((questions) => questions.at(0));

  const handleBack = useCallback(() => {
    question?.answer(false);
  }, [question]);

  return question ? (
    <Modal
      animationType="fade"
      navigationBarTranslucent
      onRequestClose={handleBack}
      statusBarTranslucent
      transparent
    >
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <QuestionCard question={question} />
      </SafeAreaProvider>
    </Modal>
  ) : null;
};
