import { Touchable } from '@shared/components';
import { openBrowserAsync } from 'expo-web-browser';
import { useCallback } from 'react';
import { services } from '@/services';
import { Words } from './Words';

const open = async (address: string): Promise<void> => {
  try {
    await openBrowserAsync(address);
  } catch (error) {
    services.errors.capture(error);
  }
};

/** Opens the page that a step's reason comes from. */
export const SourceLink = ({
  name,
  source,
}: {
  /** The step, for a page with several of these links. */
  readonly name?: string;
  readonly source: string;
}) => {
  const read = useCallback(() => {
    void open(source);
  }, [source]);

  return (
    <Touchable
      accessibilityLabel={
        name === undefined ? 'Read the source' : `Read the source of ${name}`
      }
      accessibilityRole="link"
      onPress={read}
      style={{ justifyContent: 'center', minHeight: 48 }}
    >
      <Words
        strong
        title="Read the source"
        variant="note"
      />
    </Touchable>
  );
};
