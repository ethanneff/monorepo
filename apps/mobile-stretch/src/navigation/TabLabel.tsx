import { Text } from '@shared/components';
import { useTextSize } from '@/ui/useTextSize';

type Properties = { readonly children: string; readonly color: string };

/** A name grown more would be cut in a third of a small phone. */
const MOST = 1.5;

export const TabLabel = ({ children, color }: Properties) => {
  const { fit } = useTextSize();

  return (
    <Text
      numberOfLines={1}
      style={{ ...fit(11, 14, MOST), color }}
      title={children}
      variant="small"
    />
  );
};
