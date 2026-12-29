import { use, useCallback, useLayoutEffect, useRef, useState } from 'react';
import { type HostInstance } from 'react-native';
import { RevealContext } from './reveal';
import { useTextSize } from './useTextSize';

/**
For a part that has to show whole when its page opens, such as the plans of an
offer. It measures the part on this phone and moves on to the next version, each
smaller than the one before, until the footer cuts through nothing. Large text
always scrolls, so there the first version stays.
*/
export const useFirstFit = (versions: number) => {
  const { cuts } = use(RevealContext);
  const { fontScale, height, isLarge, width } = useTextSize();
  const ref = useRef<HostInstance>(null);
  const key = [fontScale, height, width].join('|');
  const [found, setFound] = useState({ key, version: 0 });
  const version = found.key === key ? found.version : 0;

  const check = useCallback(() => {
    if (!isLarge && version < versions - 1 && cuts(ref.current)) {
      setFound({ key, version: version + 1 });
    }
  }, [cuts, isLarge, key, version, versions]);

  // It measures before anything is drawn, so nobody sees one that doesn't fit.
  useLayoutEffect(check, [check]);

  return {
    /** What to give the part. Prices that arrive later can make it taller. */
    fit: { collapsable: false, onLayout: check, ref },
    version,
  };
};
