import { View } from '@shared/components';
import { use, useCallback, useRef } from 'react';
import { type HostInstance } from 'react-native';
import { ChangeAnnouncement } from './ChangeAnnouncement';
import { RevealContext } from './reveal';
import { Words } from './Words';

type Properties = {
  readonly isStrong?: boolean;
  readonly text: string;
};

/**
What the page says back to an answer, under it. It is read out and comes into
view, and the focus stays on the answer.
*/
export const Reply = ({ isStrong = false, text }: Properties) => {
  const { show } = use(RevealContext);
  const ref = useRef<HostInstance>(null);
  // An answer from before is no news when the page opens.
  const saidRef = useRef(text);

  const handleLayout = useCallback(() => {
    if (saidRef.current === text) return;

    saidRef.current = text;
    show(ref.current);
  }, [show, text]);

  return (
    <View
      collapsable={false}
      onLayout={handleLayout}
      ref={ref}
    >
      <ChangeAnnouncement text={text === '' ? undefined : text} />
      {text === '' ? null : (
        <Words
          size={isStrong ? 'strong' : 'body'}
          textAlign={isStrong ? 'center' : undefined}
          title={text}
        />
      )}
    </View>
  );
};
